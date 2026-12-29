import { createHmac } from 'node:crypto';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { accepted, parseLogLines } from './helpers/fakes';
import {
  brokenRedis,
  contact,
  fictionalBsuid,
  fictionalPhone,
  inboundHarness,
  textMessage,
  webhookBody,
  type InboundHarness,
} from './helpers/whatsapp-inbound';

const { env, after, state } = vi.hoisted(() => ({
  env: {
    WHATSAPP_APP_SECRET: 'app-secret' as string | undefined,
    WHATSAPP_VERIFY_TOKEN: 'verify-me' as string | undefined,
    WHATSAPP_SENDER_PHONE: undefined as string | undefined,
    LOG_HASH_SECRET: 'log-secret',
  },
  after: vi.fn(),
  state: { harness: undefined as unknown },
}));
vi.mock('next/server', async (importOriginal) => ({ ...(await importOriginal<typeof import('next/server')>()), after }));
vi.mock('@/lib/env/server', () => ({ getServerEnv: () => env }));
vi.mock('@/lib/container', () => ({ getWhatsAppInboundDeps: () => (state.harness as InboundHarness).deps }));

import { GET, POST, maxDuration } from '@/app/api/whatsapp/webhook/route';
import { MENU_IDS } from '@/lib/domain/whatsapp/auto-responder';

const URL_BASE = 'https://example.test/api/whatsapp/webhook';
const PHONE = fictionalPhone(1);
const sign = (body: string, secret = 'app-secret'): string => `sha256=${createHmac('sha256', secret).update(body).digest('hex')}`;

function post(body: string, headers: Record<string, string> = { 'x-hub-signature-256': sign(body) }): NextRequest {
  return new NextRequest(URL_BASE, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body });
}
const get = (query: string): NextRequest => new NextRequest(`${URL_BASE}?${query}`);
const textBody = (text: string, id = 'wamid.1', from = PHONE) =>
  webhookBody({ contacts: [contact(from, 'Asha')], messages: [textMessage(text, id, from)] });

/** Runs every callback registered with after(), as Next does once the response is sent. */
const flushAfter = async (): Promise<void> => {
  const callbacks = after.mock.calls.map(([callback]) => callback as () => unknown);
  after.mockClear();
  for (const callback of callbacks) await callback();
};
const logs = () => [...parseLogLines(vi.mocked(console.warn).mock.calls), ...parseLogLines(vi.mocked(console.error).mock.calls)];
const allOutput = () => [...vi.mocked(console.warn).mock.calls, ...vi.mocked(console.error).mock.calls].map((c) => String(c[0])).join('\n');

let h: InboundHarness;
const bufferOf = async (senderKey = PHONE) => h.redis.lrange(`wa:buf:${h.deps.hmac(`wa-sender:${senderKey}`)}`, 0, -1);

beforeEach(() => {
  env.WHATSAPP_APP_SECRET = 'app-secret';
  env.WHATSAPP_VERIFY_TOKEN = 'verify-me';
  env.WHATSAPP_SENDER_PHONE = undefined;
  h = inboundHarness();
  state.harness = h;
  after.mockReset();
  vi.restoreAllMocks();
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

describe('exports', () => {
  it('sets maxDuration 15 and no banned segment exports', async () => {
    expect(maxDuration).toBe(15);
    const mod = await import('@/app/api/whatsapp/webhook/route');
    expect(mod).not.toHaveProperty('runtime');
    expect(mod).not.toHaveProperty('dynamic');
  });
});

describe('GET /api/whatsapp/webhook (hub verification)', () => {
  it('echoes hub.challenge as plain text when mode and token match', async () => {
    const response = GET(get('hub.mode=subscribe&hub.verify_token=verify-me&hub.challenge=1158201444'));
    expect(response.status).toBe(200);
    expect(await response.text()).toBe('1158201444');
    expect(response.headers.get('content-type')).toContain('text/plain');
  });

  it.each([
    ['a wrong token', 'hub.mode=subscribe&hub.verify_token=nope&hub.challenge=1'],
    ['a missing token', 'hub.mode=subscribe&hub.challenge=1'],
    ['a longer token with the same prefix', 'hub.mode=subscribe&hub.verify_token=verify-me-and-more&hub.challenge=1'],
    ['another mode', 'hub.mode=unsubscribe&hub.verify_token=verify-me&hub.challenge=1'],
    ['no mode', 'hub.verify_token=verify-me&hub.challenge=1'],
  ])('answers 403 for %s', async (_name, query) => {
    const response = GET(get(query));
    expect(response.status).toBe(403);
    expect(await response.text()).toBe('');
  });

  it('answers 400 when the challenge is missing or not a simple token (no reflection of markup)', () => {
    expect(GET(get('hub.mode=subscribe&hub.verify_token=verify-me')).status).toBe(400);
    expect(GET(get('hub.mode=subscribe&hub.verify_token=verify-me&hub.challenge=%3Cscript%3E')).status).toBe(400);
  });

  it('answers 503 when no verify token is configured', () => {
    env.WHATSAPP_VERIFY_TOKEN = undefined;
    expect(GET(get('hub.mode=subscribe&hub.verify_token=&hub.challenge=1')).status).toBe(503);
  });
});

describe('POST /api/whatsapp/webhook: authentication and limits', () => {
  it('answers 503 when WHATSAPP_APP_SECRET is not set', async () => {
    env.WHATSAPP_APP_SECRET = undefined;
    expect((await POST(post('{}'))).status).toBe(503);
  });

  it('answers 401 for a missing signature', async () => {
    expect((await POST(post(textBody('hi'), {}))).status).toBe(401);
    expect(h.redis.keys()).toEqual([]);
  });

  it.each([
    ['a wrong secret', (b: string) => sign(b, 'other-secret')],
    ['no sha256= prefix', (b: string) => sign(b).slice('sha256='.length)],
    ['a short digest', () => 'sha256=abcd'],
    ['non-hex characters', () => `sha256=${'z'.repeat(64)}`],
  ])('answers 401 for %s, with no side effects', async (_name, header) => {
    const body = textBody('STOP');
    const response = await POST(post(body, { 'x-hub-signature-256': header(body) }));
    expect(response.status).toBe(401);
    expect(h.redis.keys()).toEqual([]);
    expect(h.kv.data.size).toBe(0);
    expect(after).not.toHaveBeenCalled();
  });

  it('answers 401 when the body was changed after signing (tampered)', async () => {
    const body = textBody('hello');
    expect((await POST(post(body.replace('hello', 'hellO'), { 'x-hub-signature-256': sign(body) }))).status).toBe(401);
    expect(h.redis.keys()).toEqual([]);
  });

  it('accepts an uppercase hex digest and non-ASCII text', async () => {
    const body = textBody('నమస్తే');
    const header = `sha256=${sign(body).slice(7).toUpperCase()}`;
    expect((await POST(post(body, { 'x-hub-signature-256': header }))).status).toBe(200);
  });

  it('answers 413 for an oversized body', async () => {
    expect((await POST(post('x', { 'x-hub-signature-256': sign('x'), 'content-length': String(300 * 1024) }))).status).toBe(413);
    expect((await POST(post('x'.repeat(256 * 1024 + 1)))).status).toBe(413);
  });

  it('answers 200 and does nothing for a signed body that is not JSON', async () => {
    const response = await POST(post('not json'));
    expect(response.status).toBe(200);
    expect(h.redis.keys()).toEqual([]);
    expect(logs().some((l) => l.event === 'wa.webhook.rejected' && l.reason === 'json')).toBe(true);
  });
});

describe('POST /api/whatsapp/webhook: delivery receipts', () => {
  it('answers 200 for statuses[] only, with zero Redis writes, replies or QStash jobs', async () => {
    const body = webhookBody({
      statuses: [
        { id: 'wamid.S1', status: 'sent', recipient_id: PHONE },
        { id: 'wamid.S2', status: 'delivered', recipient_id: PHONE },
        { id: 'wamid.S3', status: 'read', recipient_id: PHONE },
        { id: 'wamid.S4', status: 'failed', recipient_id: PHONE, errors: [{ code: 131056 }] },
      ],
    });
    const response = await POST(post(body));
    await flushAfter();

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
    expect(h.redis.keys()).toEqual([]);
    expect(h.kv.data.size).toBe(0);
    expect(h.scheduler.jobs).toEqual([]);
    expect(h.sender.sent).toEqual([]);
    expect(h.email.sent).toEqual([]);
    expect(logs().filter((l) => l.event === 'wa.status').map((l) => l.state)).toEqual(['sent', 'delivered', 'read', 'failed']);
    expect(allOutput()).not.toContain(PHONE);
  });
});

describe('POST /api/whatsapp/webhook: buffering, debounce and replies', () => {
  it('buffers a burst of 10 texts in order, schedules 1 flush and sends 1 reply; a menu tap is still answered', async () => {
    for (let i = 1; i <= 10; i++) {
      const response = await POST(post(textBody(`message ${i}`, `wamid.burst.${i}`)));
      expect(response.status).toBe(200);
      await flushAfter();
    }

    const buffered = (await bufferOf()).map((raw) => JSON.parse(String(raw)) as { text: string });
    expect(buffered.map((b) => b.text)).toEqual(Array.from({ length: 10 }, (_, i) => `message ${i + 1}`));
    expect(h.scheduler.jobs).toHaveLength(1);
    expect(h.scheduler.jobs[0]).toEqual({ job: { senderId: h.deps.hmac(`wa-sender:${PHONE}`) }, delaySec: 120 });
    // The job body carries only the HMAC: no phone, BSUID or name leaves Redis.
    expect(JSON.stringify(h.scheduler.jobs)).not.toContain(PHONE);
    expect(h.sender.sent).toHaveLength(1);
    expect(h.sender.sent[0]?.reply.kind).toBe('list');
    expect(logs().filter((l) => l.event === 'wa.autoreply' && l.reason === 'cooldown')).toHaveLength(9);

    const tap = webhookBody({
      contacts: [contact(PHONE, 'Asha')],
      messages: [{ id: 'wamid.tap', from: PHONE, type: 'interactive', interactive: { type: 'list_reply', list_reply: { id: MENU_IDS.services, title: 'Our services' } } }],
    });
    await POST(post(tap));
    await flushAfter();
    expect(h.sender.sent).toHaveLength(2);
    expect(h.sender.sent[1]).toMatchObject({ recipient: { phone: PHONE, bsuid: '' }, reply: { kind: 'text' } });
    expect(h.scheduler.jobs).toHaveLength(1); // still one window
    expect(await bufferOf()).toHaveLength(11);
  });

  it('ignores a duplicate message.id retried by Meta completely', async () => {
    await POST(post(textBody('hello', 'wamid.dup')));
    await flushAfter();
    const before = { buffer: (await bufferOf()).length, jobs: h.scheduler.jobs.length, replies: h.sender.sent.length };

    const again = await POST(post(textBody('hello', 'wamid.dup')));
    await flushAfter();
    expect(again.status).toBe(200);
    expect({ buffer: (await bufferOf()).length, jobs: h.scheduler.jobs.length, replies: h.sender.sent.length }).toEqual(before);
    expect(before).toEqual({ buffer: 1, jobs: 1, replies: 1 });
    expect(logs().some((l) => l.event === 'wa.inbound.duplicate')).toBe(true);
  });

  it('works for a BSUID-only sender (empty from, populated from_user_id) and replies by recipient', async () => {
    const bsuid = fictionalBsuid(1);
    const body = webhookBody({
      contacts: [{ user_id: bsuid, profile: { name: 'Ravi' } }],
      messages: [{ id: 'wamid.b1', from: '', from_user_id: bsuid, type: 'text', text: { body: 'What are your fees?' } }],
    });
    const response = await POST(post(body));
    await flushAfter();

    expect(response.status).toBe(200);
    const [entry] = (await bufferOf(bsuid)).map((raw) => JSON.parse(String(raw)) as Record<string, unknown>);
    expect(entry).toMatchObject({ phone: '', bsuid, name: 'Ravi', text: 'What are your fees?' });
    expect(h.scheduler.jobs).toEqual([{ job: { senderId: h.deps.hmac(`wa-sender:${bsuid}`) }, delaySec: 120 }]);
    expect(h.sender.sent[0]?.recipient).toEqual({ phone: '', bsuid });
  });

  it('turns media into a safe placeholder, never fetches it, and reminds the sender not to send IDs', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const body = webhookBody({
      contacts: [contact(PHONE, 'Asha')],
      messages: [{ id: 'wamid.m1', from: PHONE, type: 'document', document: { id: 'MEDIA_ID', mime_type: 'application/pdf', filename: 'id-card.pdf', caption: 'my card' } }],
    });
    await POST(post(body));
    await flushAfter();

    const [entry] = (await bufferOf()).map((raw) => JSON.parse(String(raw)) as { text: string; kind: string });
    expect(entry?.kind).toBe('media');
    expect(entry?.text).toContain('[Media sent: document');
    expect(entry?.text).not.toContain('MEDIA_ID');
    expect(entry?.text).not.toContain('id-card.pdf');
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(h.sender.sent[0]?.reply).toMatchObject({ kind: 'text' });
    expect(h.sender.sent[0]?.reply.kind === 'text' && h.sender.sent[0].reply.body).toContain('Please do not send ID cards');
  });

  it('ignores messages from the Cloud API sender itself (self-loop guard)', async () => {
    env.WHATSAPP_SENDER_PHONE = fictionalPhone(99);
    await POST(post(textBody('loop', 'wamid.loop', fictionalPhone(99))));
    await flushAfter();
    expect(h.redis.keys()).toEqual([]);
    expect(h.sender.sent).toEqual([]);
  });

  it('stores STOP as an opt-out under hmac(digits), buffers it for the team and sends no reply', async () => {
    await POST(post(textBody('STOP', 'wamid.stop')));
    await flushAfter();
    expect([...h.kv.data.keys()]).toEqual([`wa:optout:${h.deps.hmac(PHONE)}`]);
    expect(await bufferOf()).toHaveLength(1);
    expect(h.sender.sent).toEqual([]);

    // A later message from the same sender is buffered but not answered.
    await POST(post(textBody('hi again', 'wamid.after-stop')));
    await flushAfter();
    expect(h.sender.sent).toEqual([]);
    expect(logs().some((l) => l.event === 'wa.autoreply' && l.reason === 'opted_out')).toBe(true);
  });

  it('flushes inline after the response when QStash scheduling fails, and frees the window', async () => {
    h.scheduler.result = false;
    const response = await POST(post(textBody('please call me', 'wamid.q1')));
    expect(response.status).toBe(200);
    expect(h.email.sent).toEqual([]);
    await flushAfter();

    expect(h.email.sent).toHaveLength(1);
    expect(h.email.sent[0]).toMatchObject({ template: 'admin-wa-digest', to: ['admin@example.test'] });
    expect(h.redis.keys().some((k) => k.startsWith('wa:pending:'))).toBe(false);
    expect(await bufferOf()).toEqual([]);
  });

  it('forwards each message directly when Redis is down, and still answers 200', async () => {
    h = inboundHarness({ redis: brokenRedis() });
    state.harness = h;
    const response = await POST(post(textBody('urgent', 'wamid.r1')));
    expect(response.status).toBe(200);
    await flushAfter();

    expect(h.scheduler.jobs).toEqual([]);
    expect(h.email.sent).toHaveLength(1);
    expect(h.email.sent[0]).toMatchObject({ template: 'admin-wa-reply', data: { text: 'Asha: urgent' } });
    expect(h.sender.sent).toEqual([]); // cooldown store down: fail closed, no reply
    expect(logs().some((l) => l.event === 'kv.degraded')).toBe(true);
  });

  it('answers 200 when the reply send fails, and logs the reason without PII', async () => {
    h.sender.script = () => ({ ok: false, reason: 'wa_131047' });
    h.email.script = () => accepted();
    const response = await POST(post(textBody('hello', 'wamid.f1')));
    await flushAfter();
    expect(response.status).toBe(200);
    expect(logs().find((l) => l.event === 'wa.autoreply')).toMatchObject({ outcome: 'failed', reason: 'wa_131047' });
    expect(allOutput()).not.toContain(PHONE);
    expect(allOutput()).not.toContain('Asha');
    expect(allOutput()).not.toContain('wamid.f1');
  });
});
