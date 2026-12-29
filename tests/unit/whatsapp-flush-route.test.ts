import { createHash, createHmac } from 'node:crypto';
import { SignJWT } from 'jose';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { failedOutcome, parseLogLines } from './helpers/fakes';
import { contact, fictionalPhone, inboundHarness, textMessage, webhookBody, type InboundHarness } from './helpers/whatsapp-inbound';

const { env, after, state } = vi.hoisted(() => ({
  env: { WHATSAPP_APP_SECRET: 'app-secret', WHATSAPP_SENDER_PHONE: undefined, LOG_HASH_SECRET: 'log-secret' },
  after: vi.fn(),
  state: { harness: undefined as unknown },
}));
vi.mock('next/server', async (importOriginal) => ({ ...(await importOriginal<typeof import('next/server')>()), after }));
vi.mock('@/lib/env/server', () => ({ getServerEnv: () => env }));
vi.mock('@/lib/container', () => ({ getWhatsAppInboundDeps: () => (state.harness as InboundHarness).deps }));

import { POST as FLUSH, maxDuration } from '@/app/api/whatsapp/flush/route';
import { POST as WEBHOOK } from '@/app/api/whatsapp/webhook/route';
import { QStashFlushSignatureVerifier } from '@/lib/adapters/upstash/qstash';
import type { EmailMessage } from '@/lib/ports/notification-gateway';

const FLUSH_URL = 'https://telanganaenotary.com/api/whatsapp/flush';
let h: InboundHarness;

const sign = (body: string) => `sha256=${createHmac('sha256', 'app-secret').update(body).digest('hex')}`;
async function inbound(text: string, id: string, from: string, name = 'Asha'): Promise<void> {
  const body = webhookBody({ contacts: [contact(from, name)], messages: [textMessage(text, id, from)] });
  const response = await WEBHOOK(new NextRequest('https://example.test/api/whatsapp/webhook', { method: 'POST', headers: { 'x-hub-signature-256': sign(body) }, body }));
  expect(response.status).toBe(200);
  for (const [callback] of after.mock.calls) await (callback as () => unknown)();
  after.mockClear();
}
const flush = (body: unknown, signature: string | null = 'valid-signature') =>
  FLUSH(
    new NextRequest(FLUSH_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...(signature ? { 'upstash-signature': signature } : {}) },
      body: typeof body === 'string' ? body : JSON.stringify(body),
    }),
  );
const jobOf = (phone: string) => ({ senderId: h.deps.hmac(`wa-sender:${phone}`) });
const digests = () => h.email.sent.filter((m): m is Extract<EmailMessage, { template: 'admin-wa-digest' }> => m.template === 'admin-wa-digest');
const logs = () => [...parseLogLines(vi.mocked(console.warn).mock.calls), ...parseLogLines(vi.mocked(console.error).mock.calls)];

beforeEach(() => {
  h = inboundHarness();
  state.harness = h;
  after.mockReset();
  vi.restoreAllMocks();
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

describe('POST /api/whatsapp/flush: authentication', () => {
  it('sets maxDuration 30', () => {
    expect(maxDuration).toBe(30);
  });

  it('answers 503 when the QStash signing keys are not configured', async () => {
    h.deps.verifier = null;
    expect((await flush(jobOf(fictionalPhone(1)))).status).toBe(503);
  });

  it('rejects a missing or invalid Upstash-Signature with 401 and drains nothing', async () => {
    const phone = fictionalPhone(1);
    await inbound('hello', 'wamid.a1', phone);
    expect((await flush(jobOf(phone), null)).status).toBe(401);
    expect((await flush(jobOf(phone), 'forged')).status).toBe(401);
    expect(h.email.sent).toEqual([]);
    expect(await h.redis.lrange(`wa:buf:${jobOf(phone).senderId}`, 0, -1)).toHaveLength(1);
    expect(h.verifier.calls[1]?.body).toBe(JSON.stringify(jobOf(phone))); // verified over the raw body
  });

  it('answers 400 for a signed body that is not a flush job', async () => {
    expect((await flush('not json')).status).toBe(400);
    expect((await flush({ senderId: 'x' })).status).toBe(400);
    expect((await flush({ ...jobOf(fictionalPhone(1)), phone: 'extra' })).status).toBe(400);
  });
});

describe('POST /api/whatsapp/flush: digest', () => {
  it('drains the buffer atomically and sends 1 digest containing all 10 messages in order', async () => {
    const phone = fictionalPhone(1);
    for (let i = 1; i <= 10; i++) await inbound(`message ${i}`, `wamid.d${i}`, phone);
    expect(h.scheduler.jobs).toHaveLength(1);

    const response = await flush(h.scheduler.jobs[0]?.job);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true, sent: 10 });

    expect(digests()).toHaveLength(1);
    const digest = digests()[0]!;
    expect(digest.to).toEqual(['admin@example.test']);
    expect(digest.data.contactName).toBe('Asha');
    expect(digest.data.phoneDisplay).toBe('+1 202 555 0101');
    expect(digest.data.messages.map((m) => m.text)).toEqual(Array.from({ length: 10 }, (_, i) => `message ${i + 1}`));
    expect(h.redis.keys().filter((k) => k.startsWith('wa:buf:') || k.startsWith('wa:proc:') || k.startsWith('wa:pending:'))).toEqual([]);

    // A second delivery of the same job finds nothing and sends nothing.
    expect(await (await flush(h.scheduler.jobs[0]?.job)).json()).toEqual({ ok: true, skipped: 'empty' });
    expect(digests()).toHaveLength(1);
  });

  it('keeps a message that arrives after the drain for the next window', async () => {
    const phone = fictionalPhone(2);
    await inbound('first', 'wamid.w1', phone);
    await flush(jobOf(phone));
    await inbound('second', 'wamid.w2', phone);
    expect(h.scheduler.jobs).toHaveLength(2); // a new window was opened after the drain
    await flush(jobOf(phone));
    expect(digests().map((d) => d.data.messages.map((m) => m.text))).toEqual([['first'], ['second']]);
  });

  it('enforces the per-sender daily cap (3) without failing, and sends one polite notice a day', async () => {
    const phone = fictionalPhone(3);
    const statuses: unknown[] = [];
    for (let round = 1; round <= 5; round++) {
      await inbound(`round ${round}`, `wamid.s${round}`, phone);
      statuses.push(await (await flush(jobOf(phone))).json());
    }
    expect(statuses).toEqual([
      { ok: true, sent: 1 },
      { ok: true, sent: 1 },
      { ok: true, sent: 1 },
      { ok: true, skipped: 'sender_cap' },
      { ok: true, skipped: 'sender_cap' },
    ]);
    expect(digests()).toHaveLength(3);
    const notices = h.sender.sent.filter((s) => s.reply.kind === 'text' && s.reply.body.includes('could not be forwarded'));
    expect(notices).toHaveLength(1);
    expect(logs().filter((l) => l.event === 'wa.digest.capped' && l.reason === 'sender_cap')).toHaveLength(2);
  });

  it('enforces the global daily cap (30) across senders, then resets on the next UTC day', async () => {
    for (let n = 1; n <= 31; n++) {
      const phone = fictionalPhone(n);
      await inbound(`hello ${n}`, `wamid.g${n}`, phone);
      const response = await flush(jobOf(phone));
      expect(response.status).toBe(200);
      if (n === 31) expect(await response.json()).toEqual({ ok: true, skipped: 'daily_cap' });
    }
    expect(digests()).toHaveLength(30);

    h.clock.now += 24 * 60 * 60 * 1000;
    const phone = fictionalPhone(31);
    await inbound('next day', 'wamid.g-next', phone);
    expect(await (await flush(jobOf(phone))).json()).toEqual({ ok: true, sent: 1 });
  });

  it('restores the batch and refunds the quota when the email fails, so the QStash retry sends it', async () => {
    const phone = fictionalPhone(4);
    await inbound('one', 'wamid.r1', phone);
    await inbound('two', 'wamid.r2', phone);
    h.email.script = (_m, _s, call) => (call === 1 ? failedOutcome('resend_500', true) : { state: 'accepted', providerMessageId: 'ok', at: '' });

    const failed = await flush(jobOf(phone));
    expect(failed.status).toBe(500);
    expect(await failed.json()).toEqual({ ok: false, retry: true });
    // A message that arrives before the retry is kept after the restored ones.
    await inbound('three', 'wamid.r3', phone);

    const retried = await flush(jobOf(phone));
    expect(await retried.json()).toEqual({ ok: true, sent: 3 });
    expect(digests()[1]?.data.messages.map((m) => m.text)).toEqual(['one', 'two', 'three']);
    expect(await h.redis.getdel(`wa:sender_day:${jobOf(phone).senderId}:2026-12-26`)).toBe('1');
  });

  it('answers 500 (QStash retries) when Redis is unavailable during the drain', async () => {
    const original = h.redis.rename.bind(h.redis);
    h.redis.rename = async () => Promise.reject(new Error('timeout'));
    expect((await flush(jobOf(fictionalPhone(5)))).status).toBe(500);
    h.redis.rename = original;
  });
});

describe('QStashFlushSignatureVerifier (real Receiver)', () => {
  const current = 'sig_current_key_for_tests';
  const next = 'sig_next_key_for_tests';
  const verifier = new QStashFlushSignatureVerifier({ currentSigningKey: current, nextSigningKey: next, flushUrl: FLUSH_URL });
  const bodyHash = (body: string) => createHash('sha256').update(body).digest('base64url');
  const jwt = (key: string, claims: { sub?: string; body?: string; exp?: number }) =>
    new SignJWT({ body: claims.body })
      .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
      .setIssuer('Upstash')
      .setSubject(claims.sub ?? FLUSH_URL)
      .setIssuedAt()
      .setNotBefore(Math.floor(Date.now() / 1000) - 5)
      .setExpirationTime(claims.exp ?? Math.floor(Date.now() / 1000) + 300)
      .sign(new TextEncoder().encode(key));

  it('accepts a token signed with the current or next key for this URL and body', async () => {
    const body = JSON.stringify({ senderId: 'a'.repeat(64) });
    expect(await verifier.verify(await jwt(current, { body: bodyHash(body) }), body)).toBe(true);
    expect(await verifier.verify(await jwt(next, { body: bodyHash(body) }), body)).toBe(true);
  });

  it('rejects another key, another URL, a changed body, an expired token and garbage', async () => {
    const body = JSON.stringify({ senderId: 'a'.repeat(64) });
    expect(await verifier.verify(await jwt('other-key', { body: bodyHash(body) }), body)).toBe(false);
    expect(await verifier.verify(await jwt(current, { body: bodyHash(body), sub: 'https://telanganaenotary.com/api/enquiry' }), body)).toBe(false);
    expect(await verifier.verify(await jwt(current, { body: bodyHash(body) }), `${body} `)).toBe(false);
    expect(await verifier.verify(await jwt(current, { body: bodyHash(body), exp: Math.floor(Date.now() / 1000) - 60 }), body)).toBe(false);
    expect(await verifier.verify('not-a-jwt', body)).toBe(false);
    expect(await verifier.verify(null, body)).toBe(false);
  });
});
