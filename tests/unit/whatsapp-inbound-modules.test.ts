import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { whatsapp } from '@/content/en/whatsapp';
import { BUSINESS_PHONE_E164 } from '@/data/site';
import { MemoryRedis } from '@/lib/adapters/memory/redis-lite';
import { MAX_BUFFERED_PER_SENDER, UpstashWhatsAppDigestStore } from '@/lib/adapters/upstash/whatsapp-digest-store';
import { formatBusinessPhone, publicSupportPhone } from '@/lib/business-phone';
import { findBannedWord } from '@/lib/domain/services/banned-words';
import {
  MENU_IDS,
  WA_LIST_LIMITS,
  buildMenu,
  buildSessionMessagePayload,
  decideAutoReply,
  menuAnswer,
  type OutboundReply,
} from '@/lib/domain/whatsapp/auto-responder';
import { parseBufferedMessage, type BufferedMessage } from '@/lib/domain/whatsapp/digest';
import { escapeHtml, renderWhatsAppDigestEmail } from '@/lib/domain/whatsapp/digest-email';
import { extractInboundMessages } from '@/lib/domain/whatsapp/inbound-messages';
import { secretsEqual, verifyMetaSignature } from '@/lib/domain/whatsapp/webhook-security';
import { TEST_CONFIG, fictionalBsuid, fictionalPhone } from './helpers/whatsapp-inbound';

const PHONE = fictionalPhone(7);
const ctx = TEST_CONFIG.responder;
const bodyOf = (reply: OutboundReply | undefined): string => (reply?.kind === 'text' ? reply.body : reply?.kind === 'list' ? reply.body : '');
const replyTo = (text: string) => decideAutoReply({ kind: 'text', text, isStop: false }, ctx);

describe('verifyMetaSignature', () => {
  const body = '{"object":"whatsapp_business_account"}';
  const valid = `sha256=${createHmac('sha256', 'secret').update(body).digest('hex')}`;

  it('accepts the HMAC-SHA256 of the exact raw body (string or bytes)', () => {
    expect(verifyMetaSignature(body, valid, 'secret')).toBe(true);
    expect(verifyMetaSignature(new TextEncoder().encode(body), valid, 'secret')).toBe(true);
  });

  it('rejects a tampered body, a wrong secret, a missing or malformed header, and an empty secret', () => {
    expect(verifyMetaSignature(`${body} `, valid, 'secret')).toBe(false);
    expect(verifyMetaSignature(body, valid, 'other')).toBe(false);
    expect(verifyMetaSignature(body, null, 'secret')).toBe(false);
    expect(verifyMetaSignature(body, valid.slice(0, -2), 'secret')).toBe(false);
    expect(verifyMetaSignature(body, valid.replace('sha256=', 'sha1='), 'secret')).toBe(false);
    expect(verifyMetaSignature(body, valid, '')).toBe(false);
  });

  it('compares verify tokens of any length safely', () => {
    expect(secretsEqual('token', 'token')).toBe(true);
    expect(secretsEqual('token-and-more', 'token')).toBe(false);
    expect(secretsEqual('', '')).toBe(false);
  });
});

describe('extractInboundMessages', () => {
  const wrap = (value: Record<string, unknown>, field = 'messages', object = 'whatsapp_business_account') => ({
    object,
    entry: [{ changes: [{ field, value }] }],
  });

  it('requires the WhatsApp object and the messages field, and skips statuses', () => {
    const value = { messages: [{ id: 'm', from: PHONE, type: 'text', text: { body: 'hi' } }] };
    expect(extractInboundMessages(wrap(value))).toHaveLength(1);
    expect(extractInboundMessages(wrap(value, 'account_update'))).toEqual([]);
    expect(extractInboundMessages(wrap(value, 'messages', 'page'))).toEqual([]);
    expect(extractInboundMessages(wrap({ statuses: [{ id: 's', status: 'read' }] }))).toEqual([]);
    expect(extractInboundMessages('garbage')).toEqual([]);
  });

  it('extracts text, menu taps, template buttons and placeholders for media, location and contacts', () => {
    const messages = extractInboundMessages(
      wrap({
        contacts: [{ wa_id: PHONE, profile: { name: '  Asha\u202E ' } }],
        messages: [
          { id: '1', from: PHONE, type: 'text', text: { body: ' Hello ' } },
          { id: '2', from: PHONE, type: 'interactive', interactive: { type: 'button_reply', button_reply: { id: 'menu_support', title: 'Contact' } } },
          { id: '3', from: PHONE, type: 'interactive', interactive: { type: 'list_reply', list_reply: { id: 'menu_meeseva', title: 'MeeSeva checklists' } } },
          { id: '4', from: PHONE, type: 'button', button: { text: 'Call Support', payload: 'x' } },
          { id: '5', from: PHONE, type: 'image', image: { id: 'MEDIA', caption: 'front side' } },
          { id: '6', from: PHONE, type: 'location', location: { latitude: 19.3, longitude: 79.4 } },
          { id: '7', from: PHONE, type: 'contacts', contacts: [{ name: { formatted_name: 'X' } }] },
          { id: '8', from: PHONE, type: 'reaction', reaction: { emoji: '\u{1F44D}' } },
          { id: '9', from: PHONE, type: 'audio', audio: { id: 'A' } },
        ],
      }),
    );
    expect(messages.map((m) => [m.kind, m.text, m.menuId])).toEqual([
      ['text', 'Hello', undefined],
      ['interactive', '[Menu tap] Contact', 'menu_support'],
      ['interactive', '[Menu tap] MeeSeva checklists', 'menu_meeseva'],
      ['button', '[Button] Call Support', undefined],
      ['media', '[Media sent: image \u2014 ask customer to share directly on support number]\nCaption: front side', undefined],
      ['location', '[Location shared \u2014 not stored]', undefined],
      ['contacts', '[Contact card shared \u2014 not stored]', undefined],
      ['media', '[Media sent: audio \u2014 ask customer to share directly on support number]', undefined],
    ]);
    expect(messages[0]).toMatchObject({ senderKey: PHONE, phone: PHONE, bsuid: '', contactName: 'Asha' });
    expect(JSON.stringify(messages)).not.toContain('19.3');
  });

  it('uses the BSUID as the sender key when present, and works without a phone number', () => {
    const bsuid = fictionalBsuid(2);
    const [withBoth] = extractInboundMessages(
      wrap({ contacts: [{ wa_id: PHONE, user_id: bsuid, profile: { name: 'R' } }], messages: [{ id: 'a', from: PHONE, type: 'text', text: { body: 'x' } }] }),
    );
    expect(withBoth).toMatchObject({ senderKey: bsuid, phone: PHONE, bsuid });

    const [onlyBsuid] = extractInboundMessages(wrap({ messages: [{ id: 'b', from: '', from_user_id: bsuid, type: 'text', text: { body: 'x' } }] }));
    expect(onlyBsuid).toMatchObject({ senderKey: bsuid, phone: '', bsuid });

    // No identity at all: skipped.
    expect(extractInboundMessages(wrap({ messages: [{ id: 'c', from: '', type: 'text', text: { body: 'x' } }] }))).toEqual([]);
  });

  it('skips the sender itself and flags STOP', () => {
    const value = { messages: [{ id: 'a', from: PHONE, type: 'text', text: { body: 'Stop' } }] };
    expect(extractInboundMessages(wrap(value), { senderPhone: PHONE })).toEqual([]);
    expect(extractInboundMessages(wrap(value))[0]?.isStop).toBe(true);
  });
});

describe('decideAutoReply', () => {
  it('answers each menu id immediately, bypassing the cooldown', () => {
    for (const [topic, id] of Object.entries(MENU_IDS)) {
      const decision = decideAutoReply({ kind: 'interactive', text: '[Menu tap]', menuId: id, isStop: false }, ctx);
      expect(decision).toMatchObject({ bypassCooldown: true, topic: `menu:${topic}`, reply: { kind: 'text' } });
    }
  });

  it.each([
    ['Can I get my affidavit notarised online?', 'in_person_only'],
    ['Is video notarization possible?', 'in_person_only'],
    ['e-sign please', 'in_person_only'],
    ['Can I upload my documents here?', 'media'],
    ['What are the FEES for a rental agreement?', 'fees'],
    ['how much does it cost', 'fees'],
    ['MeeSeva income certificate', 'meeseva'],
    ['which documents are required', 'meeseva'],
    ['I need a Power of Attorney', 'document_type'],
    ['rental agreement please', 'document_type'],
    ['attestation of certificates', 'document_type'],
    ['Where is your office in Hyderabad?', 'location'],
    ['what are your timings', 'location'],
    ['hi', 'fallback_menu'],
    ['Hello', 'fallback_menu'],
    ['asdf', 'fallback_menu'],
  ])('%s -> %s', (text, topic) => {
    expect(replyTo(text)?.topic).toBe(topic);
    expect(replyTo(text)?.bypassCooldown).toBe(false);
  });

  it('names the document type it recognised', () => {
    expect(bodyOf(replyTo('need an affidavit')?.reply)).toContain('about an affidavit');
    expect(bodyOf(replyTo('GPA for land')?.reply)).toContain('about a power of attorney');
  });

  it('sends nothing for STOP, and the list menu for unknown taps and unsupported types', () => {
    expect(decideAutoReply({ kind: 'text', text: 'STOP', isStop: true }, ctx)).toBeNull();
    expect(decideAutoReply({ kind: 'interactive', text: '', menuId: 'other', isStop: false }, ctx)?.reply.kind).toBe('list');
    expect(decideAutoReply({ kind: 'unsupported', text: '', isStop: false }, ctx)?.reply.kind).toBe('list');
  });

  it('is deterministic', () => {
    expect(replyTo('fees?')).toEqual(replyTo('fees?'));
  });
});

describe('reply copy', () => {
  const all = (): string[] => {
    const replies = Object.values(MENU_IDS).map((id) => decideAutoReply({ kind: 'interactive', text: '', menuId: id, isStop: false }, ctx)!.reply);
    const keyword = ['online notary', 'upload', 'fees', 'meeseva', 'affidavit', 'address', 'hi'].map((t) => replyTo(t)!.reply);
    return [...replies, ...keyword].map((r) => (r.kind === 'text' ? r.body : `${r.header} ${r.body} ${r.footer} ${r.rows.map((x) => `${x.title} ${x.description}`).join(' ')}`));
  };

  it('fits Meta list limits (max 10 rows, button 20, row title 24, description 72)', () => {
    const menu = buildMenu();
    if (menu.kind !== 'list') throw new Error('expected a list');
    expect(menu.rows.length).toBeLessThanOrEqual(WA_LIST_LIMITS.rows);
    expect(menu.button.length).toBeLessThanOrEqual(20);
    expect(menu.header.length).toBeLessThanOrEqual(60);
    expect(menu.footer.length).toBeLessThanOrEqual(60);
    expect(menu.body.length).toBeLessThanOrEqual(1024);
    for (const row of menu.rows) {
      expect(Array.from(row.title).length).toBeLessThanOrEqual(24);
      expect(Array.from(row.description).length).toBeLessThanOrEqual(72);
    }
    expect(menu.rows.map((r) => r.id)).toEqual(Object.values(MENU_IDS));
    expect(menu.body).toContain('automated WhatsApp line of Telangana e-Notary');
    expect(menu.body).toContain('forwarded to our team');
  });

  it('never offers online notarisation, never quotes a price, and has no banned words', () => {
    for (const text of all()) {
      expect(text).not.toMatch(/notari[sz]ed? online|online notari/i.source ? /we (?:can |will )?notari[sz]e (?:it )?online/i : /$^/);
      expect(text).not.toMatch(/(?:₹|rs\.?|inr)\s?\d/i);
      expect(findBannedWord(text)).toBeNull();
      expect(text).not.toMatch(/\bgovt\b|authorised by government/i);
    }
    expect(bodyOf(menuAnswer('services', ctx))).toContain('in person before a Notary appointed under the Notaries Act, 1952');
    expect(bodyOf(replyTo('video notary')?.reply)).toContain('We do not notarise online');
    expect(bodyOf(menuAnswer('meeseva', ctx))).toContain('https://telanganaenotary.com/meeseva-checklist');
  });

  it('uses the real office (not Hyderabad) and points to a person', () => {
    expect(bodyOf(menuAnswer('process', ctx))).toContain('Office: Khagaznagar, Asifabad District, Telangana');
    expect(bodyOf(replyTo('hyderabad office address')?.reply)).not.toMatch(/office:.*hyderabad/i);
    expect(bodyOf(menuAnswer('support', ctx))).toContain('automated replies only');
    expect(bodyOf(menuAnswer('support', ctx))).toContain('support@telanganaenotary.com');
  });

  it('shows the support line only when configured, otherwise the contact page', () => {
    expect(bodyOf(menuAnswer('support', ctx))).toContain('https://telanganaenotary.com/contact');
    expect(bodyOf(menuAnswer('support', ctx))).not.toContain('Call or WhatsApp');
    const display = formatBusinessPhone(BUSINESS_PHONE_E164);
    expect(bodyOf(menuAnswer('support', { ...ctx, supportPhoneDisplay: display }))).toContain(`Call or WhatsApp our support line: ${display}`);
  });

  it('has no click-to-chat links', () => {
    for (const text of [...all(), JSON.stringify(whatsapp)]) expect(text).not.toMatch(/wa\.me\b|api\.whatsapp\.com\/send|whatsapp:\/\//i);
  });
});

describe('publicSupportPhone', () => {
  const national = BUSINESS_PHONE_E164.slice(3);

  it('returns the business line only when WHATSAPP_ADMIN_PHONE is that line', () => {
    expect(publicSupportPhone(`91${national}`, BUSINESS_PHONE_E164)).toBe(BUSINESS_PHONE_E164);
    const other = `91${national.slice(0, -1)}${(Number(national.slice(-1)) + 1) % 10}`;
    expect(publicSupportPhone(other, BUSINESS_PHONE_E164)).toBeUndefined();
    expect(publicSupportPhone(undefined, BUSINESS_PHONE_E164)).toBeUndefined();
    expect(publicSupportPhone(`91${national}`, undefined)).toBeUndefined();
  });
});

describe('buildSessionMessagePayload', () => {
  it('uses `to` for a phone and `recipient` for a BSUID-only user', () => {
    const reply: OutboundReply = { kind: 'text', body: 'hello' };
    expect(buildSessionMessagePayload({ phone: PHONE, bsuid: fictionalBsuid(1) }, reply)).toMatchObject({ to: PHONE, type: 'text', text: { body: 'hello', preview_url: false } });
    const bsuidOnly = buildSessionMessagePayload({ phone: '', bsuid: fictionalBsuid(1) }, reply);
    expect(bsuidOnly).toMatchObject({ recipient: fictionalBsuid(1) });
    expect(bsuidOnly).not.toHaveProperty('to');
    expect(buildSessionMessagePayload({ phone: '', bsuid: '' }, reply)).toBeNull();
  });

  it('builds an interactive list within Meta limits', () => {
    const payload = buildSessionMessagePayload({ phone: PHONE, bsuid: '' }, buildMenu()) as { interactive: { type: string; action: { button: string; sections: { rows: unknown[] }[] } } };
    expect(payload.interactive.type).toBe('list');
    expect(payload.interactive.action.sections[0]?.rows).toHaveLength(4);
  });
});

describe('UpstashWhatsAppDigestStore', () => {
  const entry = (text: string): BufferedMessage => ({ v: 1, at: 1, kind: 'text', text, phone: PHONE, bsuid: '', name: '' });

  it('caps one sender at 30 entries, keeping the first 5 and the latest 25, and counts the rest', async () => {
    const redis = new MemoryRedis();
    const store = new UpstashWhatsAppDigestStore({ redis });
    for (let i = 1; i <= 40; i++) await store.bufferIncomingMessage('s', entry(`m${i}`), 120);
    const drain = await store.drainBufferedMessages('s');
    if (!drain.ok) throw new Error('drain failed');
    expect(drain.messages).toHaveLength(MAX_BUFFERED_PER_SENDER);
    expect(drain.messages.map((m) => m.text)).toEqual([...['m1', 'm2', 'm3', 'm4', 'm5'], ...Array.from({ length: 25 }, (_, i) => `m${i + 16}`)]);
    expect(drain.dropped).toBe(10);
  });

  it('sets a TTL on every key it writes', async () => {
    const redis = new MemoryRedis();
    const store = new UpstashWhatsAppDigestStore({ redis });
    const now = new Date('2026-12-26T00:00:00Z');
    await store.markMessageSeen('m');
    await store.shouldSendTextAutoReply('s', 300);
    for (let i = 0; i < 31; i++) await store.bufferIncomingMessage('s', entry('x'), 120);
    await store.consumeDigestEmailQuota('s', 30, 3, now);
    await store.markOncePerDay('capnote', 's', now);
    for (const key of redis.keys()) expect(redis.ttl(key), key).toBeGreaterThan(0);
    expect(redis.ttl('wa:pending:s')).toBe(150);
    expect(redis.ttl('wa:reply_cd:s')).toBe(300);
  });

  it('returns an empty drain for a missing buffer (no such key)', async () => {
    const store = new UpstashWhatsAppDigestStore({ redis: new MemoryRedis() });
    expect(await store.drainBufferedMessages('nobody')).toEqual({ ok: true, messages: [], dropped: 0, batchKey: null });
  });

  it('drops entries that do not parse', () => {
    expect(parseBufferedMessage('{"v":2}')).toBeNull();
    expect(parseBufferedMessage('not json')).toBeNull();
    expect(parseBufferedMessage(42)).toBeNull();
  });
});

describe('renderWhatsAppDigestEmail', () => {
  it('escapes HTML, shows IST times, and keeps a plain-text version', () => {
    const email = renderWhatsAppDigestEmail({
      contactName: '<b>Asha</b>',
      phoneDisplay: '+1 202 555 0101',
      messages: [
        { at: Date.parse('2026-12-26T03:50:00Z'), text: 'Hi <script>alert(1)</script>' },
        { at: Date.parse('2026-12-26T03:51:00Z'), text: 'line 1\nline 2' },
      ],
      dropped: 0,
    });
    expect(email.subject).toBe('[WhatsApp] 2 message(s) from <b>Asha</b>');
    expect(email.html).not.toContain('<script>');
    expect(email.html).toContain('&lt;script&gt;');
    expect(email.html).not.toMatch(/<img|https?:\/\//);
    expect(email.text).toContain('26 Dec 2026, 9:20 am IST');
    expect(email.text).toContain('   line 2');
    expect(email.text).toContain('Never reply from the automated WhatsApp API line');
    expect(email.text).toContain('Not a Government of Telangana website');
  });

  it('falls back to the phone, then "WhatsApp User", and explains a hidden number', () => {
    const base = { messages: [{ at: 0, text: 'x' }], dropped: 2 };
    expect(renderWhatsAppDigestEmail({ ...base, contactName: '', phoneDisplay: '+1 202 555 0101' }).subject).toBe('[WhatsApp] 3 message(s) from +1 202 555 0101');
    const hidden = renderWhatsAppDigestEmail({ ...base, contactName: '' });
    expect(hidden.subject).toBe('[WhatsApp] 3 message(s) from WhatsApp User');
    expect(hidden.text).toContain('Hidden by the customer');
    expect(hidden.text).toContain('2 more message(s)');
    expect(escapeHtml(`"'&`)).toBe('&quot;&#39;&amp;');
  });
});
