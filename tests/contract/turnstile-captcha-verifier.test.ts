import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SITEVERIFY_URL, TurnstileCaptchaVerifier } from '@/lib/adapters/turnstile/captcha-verifier';
import { parseLogLines } from '../unit/helpers/fakes';
import { describeCaptchaVerifier } from './captcha-verifier.contract';

const NOW = new Date('2026-12-18T05:00:00.000Z');
const SECRET = 'real-secret-value';
const TEST_SECRET = '1x0000000000000000000000000000000AA';
const CTX = { action: 'enq_affidavit', remoteIpHash: 'h'.repeat(64) };
const HOSTS = ['telanganaenotary.com', 'localhost'];

const goodBody = (patch: Record<string, unknown> = {}) => ({
  success: true,
  action: CTX.action,
  hostname: 'telanganaenotary.com',
  challenge_ts: new Date(NOW.getTime() - 20_000).toISOString(),
  'error-codes': [],
  ...patch,
});

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

function verifier(fetchImpl: typeof fetch, options: { secret?: string; timeoutMs?: number } = {}) {
  return new TurnstileCaptchaVerifier({ secret: options.secret ?? SECRET, allowedHostnames: HOSTS, fetch: fetchImpl, now: () => NOW, timeoutMs: options.timeoutMs });
}
const answering = (body: unknown, status = 200) => vi.fn<typeof fetch>(async () => json(body, status));

beforeEach(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(() => vi.restoreAllMocks());

describeCaptchaVerifier('TurnstileCaptchaVerifier (mocked fetch)', () => verifier(answering(goodBody())));
describeCaptchaVerifier('TurnstileCaptchaVerifier (mocked fetch, outage)', () => verifier(vi.fn<typeof fetch>(async () => Promise.reject(new TypeError('fetch failed')))));

describe('TurnstileCaptchaVerifier', () => {
  it('posts a form-encoded body with secret, response and a fresh idempotency_key to siteverify', async () => {
    const fetchMock = answering(goodBody());
    await verifier(fetchMock).verify('the-token', CTX);
    await verifier(fetchMock).verify('the-token', CTX);

    expect(fetchMock).toHaveBeenCalledTimes(2);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(SITEVERIFY_URL);
    expect(init.method).toBe('POST');
    expect((init.headers as Record<string, string>)['Content-Type']).toBe('application/x-www-form-urlencoded');
    const body = init.body as URLSearchParams;
    expect(body.get('secret')).toBe(SECRET);
    expect(body.get('response')).toBe('the-token');
    const keys = fetchMock.mock.calls.map((c) => (c[1]?.body as URLSearchParams).get('idempotency_key'));
    expect(keys[0]).toMatch(/^[0-9a-f-]{36}$/);
    expect(keys[0]).not.toBe(keys[1]);
    expect(body.has('remoteip')).toBe(false); // only a hash of the IP is available, and siteverify wants the raw one
  });

  it('returns "verified" for success, matching action, allowed hostname and a fresh challenge', async () => {
    expect(await verifier(answering(goodBody())).verify('t', CTX)).toBe('verified');
    expect(await verifier(answering(goodBody({ hostname: 'localhost' }))).verify('t', CTX)).toBe('verified');
    expect(await verifier(answering(goodBody({ hostname: 'LocalHost' }))).verify('t', CTX)).toBe('verified');
  });

  it.each([
    ['success is false', { success: false, 'error-codes': ['invalid-input-response'] }],
    ['success is the string "true"', { success: 'true' }],
    ['success is missing', { success: undefined }],
    ['the action differs', { action: 'enq_notarise-now' }],
    ['the action is missing', { action: undefined }],
    ['the hostname is not allowed', { hostname: 'evil.example.com' }],
    ['the hostname is a lookalike', { hostname: 'telanganaenotary.com.evil.example.com' }],
    ['the hostname is missing', { hostname: undefined }],
    ['the challenge is exactly 300 s old', { challenge_ts: new Date(NOW.getTime() - 300_000).toISOString() }],
    ['the challenge is older than 300 s', { challenge_ts: new Date(NOW.getTime() - 301_000).toISOString() }],
    ['the challenge is far in the future', { challenge_ts: new Date(NOW.getTime() + 3_600_000).toISOString() }],
    ['challenge_ts is not a date', { challenge_ts: 'yesterday' }],
    ['challenge_ts is missing', { challenge_ts: undefined }],
  ])('returns "invalid" when %s', async (_label, patch) => {
    expect(await verifier(answering(goodBody(patch))).verify('t', CTX)).toBe('invalid');
  });

  it('accepts a challenge 299 s old and one a few seconds ahead of our clock', async () => {
    const age = (s: number) => goodBody({ challenge_ts: new Date(NOW.getTime() - s * 1000).toISOString() });
    expect(await verifier(answering(age(299))).verify('t', CTX)).toBe('verified');
    expect(await verifier(answering(age(-5))).verify('t', CTX)).toBe('verified');
  });

  it.each(['timeout-or-duplicate', 'invalid-input-response', 'missing-input-response', 'bad-request'])('returns "invalid" for error code %s', async (code) => {
    expect(await verifier(answering({ success: false, 'error-codes': [code] })).verify('t', CTX)).toBe('invalid');
  });

  it.each(['internal-error', 'invalid-input-secret', 'missing-input-secret'])('returns "unverified_outage" for error code %s (not the visitor\'s fault)', async (code) => {
    expect(await verifier(answering({ success: false, 'error-codes': [code] })).verify('t', CTX)).toBe('unverified_outage');
  });

  it('returns "invalid" without calling Cloudflare for an empty or oversized token', async () => {
    const fetchMock = answering(goodBody());
    const v = verifier(fetchMock);
    expect(await v.verify('', CTX)).toBe('invalid');
    expect(await v.verify('x'.repeat(2049), CTX)).toBe('invalid');
    expect(await v.verify(undefined as unknown as string, CTX)).toBe('invalid');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('returns "unverified_outage" on a network error, and logs the reason only', async () => {
    const v = verifier(vi.fn<typeof fetch>(async () => Promise.reject(new TypeError('fetch failed: getaddrinfo ENOTFOUND challenges.cloudflare.com'))));
    expect(await v.verify('secret-token-value', CTX)).toBe('unverified_outage');
    const warn = vi.mocked(console.warn);
    expect(parseLogLines(warn.mock.calls)[0]).toEqual({ event: 'turnstile.outage', reason: 'network', degraded: true });
    const output = String(warn.mock.calls[0]?.[0]);
    expect(output).not.toContain('secret-token-value');
    expect(output).not.toContain(SECRET);
  });

  it('returns "unverified_outage" when Cloudflare does not answer within the deadline, and aborts the request', async () => {
    let seen: AbortSignal | undefined;
    const hanging = vi.fn<typeof fetch>((_url, init) => {
      seen = init?.signal ?? undefined;
      return new Promise<Response>(() => undefined);
    });
    expect(await verifier(hanging, { timeoutMs: 20 }).verify('t', CTX)).toBe('unverified_outage');
    expect(seen?.aborted).toBe(true);
    expect(parseLogLines(vi.mocked(console.warn).mock.calls)[0]).toMatchObject({ reason: 'timeout' });
  });

  it.each([
    ['a 502 with an HTML body', new Response('<html>Bad gateway</html>', { status: 502 })],
    ['a 200 with a body that is not JSON', new Response('not json', { status: 200 })],
    ['a 200 with a JSON array', new Response('[]', { status: 200 })],
    ['a 200 with JSON null', new Response('null', { status: 200 })],
  ])('returns "unverified_outage" for %s', async (_label, response) => {
    expect(await verifier(vi.fn<typeof fetch>(async () => response)).verify('t', CTX)).toBe('unverified_outage');
  });

  describe('with a Cloudflare dummy secret', () => {
    it('returns "test" on success without checking action, hostname or age', async () => {
      const body = { success: true, hostname: 'example.com', challenge_ts: '2020-01-01T00:00:00.000Z', 'error-codes': [] };
      expect(await verifier(answering(body), { secret: TEST_SECRET }).verify('XXXX.DUMMY.TOKEN.XXXX', CTX)).toBe('test');
    });

    it('returns "invalid" when the always-fails dummy secret is rejected', async () => {
      const failing = answering({ success: false, 'error-codes': ['invalid-input-response'] });
      expect(await verifier(failing, { secret: '2x0000000000000000000000000000000AA' }).verify('t', CTX)).toBe('invalid');
    });

    it('does not treat a real secret that merely looks similar as a dummy', async () => {
      expect(await verifier(answering({ success: true }), { secret: '1x0000AA' }).verify('t', CTX)).toBe('invalid');
    });
  });
});
