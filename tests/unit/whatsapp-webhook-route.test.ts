import { createHmac } from 'node:crypto';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FakeKv, accepted, fakeEmail, parseLogLines } from './helpers/fakes';

const { env, after } = vi.hoisted(() => ({
  env: {
    WHATSAPP_APP_SECRET: 'app-secret' as string | undefined,
    WHATSAPP_VERIFY_TOKEN: 'verify-me' as string | undefined,
    LOG_HASH_SECRET: 'log-secret',
  },
  after: vi.fn(),
}));
vi.mock('next/server', async (importOriginal) => ({ ...(await importOriginal<typeof import('next/server')>()), after }));
vi.mock('@/lib/env/server', () => ({ getServerEnv: () => env }));

const kv = new FakeKv();
const email = fakeEmail();
vi.mock('@/lib/container', async () => {
  const { hmacHex } = await import('@/lib/hash');
  return { getEnquiryDeps: () => ({ kv, email, hmac: hmacHex, config: { adminEmails: ['admin@example.test'] } }) };
});

import { GET, POST, maxDuration } from '@/app/api/whatsapp/webhook/route';
import { hmacHex } from '@/lib/hash';
import { toMetaTo } from '@/lib/phone';

const URL_BASE = 'https://example.test/api/whatsapp/webhook';
const sign = (body: string, secret = 'app-secret'): string => `sha256=${createHmac('sha256', secret).update(body).digest('hex')}`;

const payload = (value: Record<string, unknown>): string =>
  JSON.stringify({ object: 'whatsapp_business_account', entry: [{ id: '1', changes: [{ field: 'messages', value }] }] });
const message = (body: string, id = 'wamid.1') => ({ id, from: '919876543210', type: 'text', text: { body } });

function post(body: string, headers: Record<string, string> = { 'x-hub-signature-256': sign(body) }): NextRequest {
  return new NextRequest(URL_BASE, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body });
}
const get = (query: string): NextRequest => new NextRequest(`${URL_BASE}?${query}`);

/** Runs every callback registered with after(), as Next does once the response is sent. */
const flushAfter = async (): Promise<void> => {
  for (const [callback] of after.mock.calls) await (callback as () => Promise<void>)();
};
const logs = () => parseLogLines(vi.mocked(console.warn).mock.calls);

beforeEach(() => {
  env.WHATSAPP_APP_SECRET = 'app-secret';
  env.WHATSAPP_VERIFY_TOKEN = 'verify-me';
  kv.data.clear();
  kv.ttls.clear();
  kv.degradeSet = false;
  email.sent.length = 0;
  email.script = () => accepted();
  after.mockReset();
  vi.restoreAllMocks();
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

describe('exports', () => {
  it('sets maxDuration 15', () => {
    expect(maxDuration).toBe(15);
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

  it('answers 503 when WHATSAPP_VERIFY_TOKEN is not set', () => {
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
    expect((await POST(post('{}', {}))).status).toBe(401);
  });

  it.each([
    ['a wrong secret', (b: string) => sign(b, 'other-secret')],
    ['no sha256= prefix', (b: string) => sign(b).slice('sha256='.length)],
    ['a short digest', () => 'sha256=abcd'],
    ['non-hex characters', () => `sha256=${'z'.repeat(64)}`],
  ])('answers 401 for %s', async (_name, header) => {
    const body = payload({ messages: [message('STOP')] });
    const response = await POST(post(body, { 'x-hub-signature-256': header(body) }));
    expect(response.status).toBe(401);
    expect(kv.data.size).toBe(0);
    expect(after).not.toHaveBeenCalled();
  });

  it('answers 401 when the body was changed after signing', async () => {
    const body = payload({ messages: [message('STOP')] });
    expect((await POST(post(`${body} `, { 'x-hub-signature-256': sign(body) }))).status).toBe(401);
  });

  it('accepts an uppercase hex digest', async () => {
    const body = payload({});
    const header = `sha256=${sign(body).slice(7).toUpperCase()}`;
    expect((await POST(post(body, { 'x-hub-signature-256': header }))).status).toBe(200);
  });

  it('verifies the signature over the raw bytes, including non-ASCII text', async () => {
    const body = payload({ messages: [message('నమస్తే')] });
    expect((await POST(post(body))).status).toBe(200);
  });

  it('answers 413 for an oversized body before reading it', async () => {
    const response = await POST(post('x', { 'x-hub-signature-256': sign('x'), 'content-length': String(300 * 1024) }));
    expect(response.status).toBe(413);
  });

  it('answers 413 for an oversized streamed body', async () => {
    const big = 'x'.repeat(256 * 1024 + 1);
    expect((await POST(post(big))).status).toBe(413);
  });

  it('answers 400 for a body stream that fails', async () => {
    const broken = new ReadableStream<Uint8Array>({
      pull() {
        throw new Error('closed');
      },
    });
    const req = new NextRequest(URL_BASE, { method: 'POST', body: broken, duplex: 'half' } as ConstructorParameters<typeof NextRequest>[1]);
    expect((await POST(req)).status).toBe(400);
  });

  it('answers 200 and does nothing for a signed body that is not JSON', async () => {
    const response = await POST(post('not json'));
    expect(response.status).toBe(200);
    expect(kv.data.size).toBe(0);
    expect(logs().some((l) => l.event === 'wa.webhook.rejected' && l.reason === 'json')).toBe(true);
  });
});

describe('POST /api/whatsapp/webhook: events', () => {
  it('stores STOP permanently under the digits-only HMAC that the pipeline reads, and sends no reply', async () => {
    const response = await POST(post(payload({ messages: [message('stop')] })));
    await flushAfter();

    expect(response.status).toBe(200);
    // Phase 5's pipeline reads `wa:optout:${hmac(toMetaTo(e164))}`.
    const key = `wa:optout:${hmacHex(toMetaTo('+919876543210'))}`;
    expect([...kv.data.keys()]).toEqual([key]);
    expect(kv.ttls.has(key)).toBe(false);
    expect(email.sent).toEqual([]);
    expect(logs().filter((l) => l.event === 'wa.optout')).toEqual([{ event: 'wa.optout', state: 'stored' }]);
    // Neither the number nor its hash is logged.
    const output = vi.mocked(console.warn).mock.calls.map((c) => String(c[0])).join('');
    expect(output).not.toContain('9198765');
    expect(output).not.toContain(key);
  });

  it('is idempotent for a repeated STOP', async () => {
    await POST(post(payload({ messages: [message('STOP')] })));
    await POST(post(payload({ messages: [message('Stop', 'wamid.2')] })));
    expect(kv.data.size).toBe(1);
  });

  it('stores the opt-out before responding, and still answers 200 with an error log if the store is degraded', async () => {
    kv.degradeSet = true;
    const response = await POST(post(payload({ messages: [message('STOP')] })));
    expect(response.status).toBe(200);
    expect(kv.data.size).toBe(0);
    // Error level: a lost opt-out must be visible in the logs.
    expect(parseLogLines(vi.mocked(console.error).mock.calls)).toEqual([{ event: 'wa.optout', state: 'degraded', degraded: true }]);
  });

  it('forwards other text to ADMIN_ALERT_EMAIL as admin-wa-reply with no BCC, after the response', async () => {
    const response = await POST(post(payload({ messages: [message('  Please call\u202E me\u200B back ', 'wamid.77')] })));
    expect(response.status).toBe(200);
    expect(email.sent).toEqual([]);

    await flushAfter();
    expect(email.sent).toHaveLength(1);
    const sent = email.sent[0];
    expect(sent).toMatchObject({
      channel: 'email',
      template: 'admin-wa-reply',
      to: ['admin@example.test'],
      idempotencyKey: 'wa-reply:wamid.77',
      data: { from: '+91 98765 43210', text: 'Please call me back' },
    });
    expect(sent).not.toHaveProperty('bcc');
    expect(kv.data.size).toBe(0);
    expect(logs().find((l) => l.event === 'wa.reply.forwarded')).toMatchObject({ channel: 'email', outcome: 'accepted' });
  });

  it('logs the reason when forwarding is skipped or fails, without the text or the number', async () => {
    email.script = (_m, _s, call) =>
      call === 1
        ? { state: 'skipped', reason: 'not_configured', at: '2026-12-18T05:00:00.000Z' }
        : { state: 'failed', errorCode: 'resend_429', retryable: true, at: '2026-12-18T05:00:00.000Z' };
    await POST(post(payload({ messages: [message('first', 'a'), message('second', 'b')] })));
    await flushAfter();
    const forwarded = logs().filter((l) => l.event === 'wa.reply.forwarded');
    expect(forwarded.map((l) => l.reason)).toEqual(['not_configured', 'resend_429']);
    expect(forwarded.map((l) => l.outcome)).toEqual(['skipped', 'failed']);
    const output = vi.mocked(console.warn).mock.calls.map((c) => String(c[0])).join('');
    expect(output).not.toContain('first');
    expect(output).not.toContain('9198765');
  });

  it('logs wa.status with the status and error code only', async () => {
    const body = payload({
      statuses: [
        { id: 'wamid.S1', status: 'delivered', recipient_id: '919876543210', timestamp: '1' },
        { id: 'wamid.S2', status: 'failed', recipient_id: '919876543210', errors: [{ code: 131056, title: 'x' }] },
      ],
    });
    const response = await POST(post(body));
    await flushAfter();
    expect(response.status).toBe(200);
    expect(logs().filter((l) => l.event === 'wa.status')).toEqual([
      { event: 'wa.status', state: 'delivered' },
      { event: 'wa.status', state: 'failed', code: '131056' },
    ]);
    const output = vi.mocked(console.warn).mock.calls.map((c) => String(c[0])).join('');
    expect(output).not.toContain('9198765');
    expect(email.sent).toEqual([]);
  });

  it('handles a mixed payload: STOP stored, reply forwarded, status logged', async () => {
    const body = payload({
      messages: [message('STOP', 'm1'), { ...message('hello', 'm2'), from: '14155550123' }],
      statuses: [{ id: 's', status: 'read' }],
    });
    expect((await POST(post(body))).status).toBe(200);
    await flushAfter();
    expect(kv.data.size).toBe(1);
    expect(email.sent).toHaveLength(1);
    expect(logs().some((l) => l.event === 'wa.status' && l.state === 'read')).toBe(true);
  });

  it('answers 200 and does nothing for events it does not handle', async () => {
    const response = await POST(post(payload({ messages: [{ id: 'x', from: '919876543210', type: 'image' }], unknown: 1 })));
    await flushAfter();
    expect(response.status).toBe(200);
    expect(kv.data.size).toBe(0);
    expect(email.sent).toEqual([]);
  });
});
