import { describe, expect, it, vi } from 'vitest';
import { ENQUIRY_ENDPOINT, submitEnquiry, type EnquiryPayload } from '@/lib/forms/submit-enquiry';
import { CLIENT_TIMEOUT_MS } from '@/lib/timeouts';

const KEY = '3f2b8c1e-5d4a-4e6f-9a7b-1c2d3e4f5a6b';
const payload: EnquiryPayload = { service: 'affidavit', meta: { idempotencyKey: KEY } };
const REF = 'TEN-261218-634TW';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

const fast = { retryDelayMs: 0 } as const;

function mockFetch(...steps: (Response | Error)[]) {
  const fn = vi.fn(async (...args: Parameters<typeof fetch>) => {
    void args;
    const step = steps.shift();
    if (step === undefined) throw new Error('unexpected extra call');
    if (step instanceof Error) throw step;
    return step;
  });
  return fn;
}

describe('submitEnquiry: server answers', () => {
  it('returns accepted and duplicate (200)', async () => {
    for (const state of ['accepted', 'duplicate'] as const) {
      const fetchImpl = mockFetch(json({ ok: true, state, ref: REF }));
      await expect(submitEnquiry(payload, { fetchImpl })).resolves.toEqual({ ok: true, state, ref: REF });
      expect(fetchImpl).toHaveBeenCalledTimes(1);
    }
  });

  it('returns invalid with field errors (422) without retrying', async () => {
    const body = { ok: false, state: 'invalid', fieldErrors: { 'contact.phone.national': ['errors.phone.invalid'] } };
    const fetchImpl = mockFetch(json(body, 422));
    await expect(submitEnquiry(payload, { fetchImpl })).resolves.toEqual(body);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it('returns forbidden (403) without retrying', async () => {
    const fetchImpl = mockFetch(json({ ok: false, state: 'forbidden' }, 403));
    await expect(submitEnquiry(payload, { fetchImpl })).resolves.toEqual({ ok: false, state: 'forbidden' });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it('returns throttled (429) without retrying', async () => {
    const body = { ok: false, state: 'throttled', retryAfterS: 600, summary: 'Reference: none' };
    const fetchImpl = mockFetch(json(body, 429));
    await expect(submitEnquiry(payload, { fetchImpl })).resolves.toEqual(body);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it('returns not_delivered (503) without retrying', async () => {
    const body = { ok: false, state: 'not_delivered', ref: REF, persisted: false, summary: 'Name: A' };
    const fetchImpl = mockFetch(json(body, 503));
    await expect(submitEnquiry(payload, { fetchImpl })).resolves.toEqual(body);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });
});

describe('submitEnquiry: request', () => {
  it('POSTs JSON to /api/enquiry with an abort signal', async () => {
    const fetchImpl = mockFetch(json({ ok: true, state: 'accepted', ref: REF }));
    await submitEnquiry(payload, { fetchImpl });
    const [url, init] = fetchImpl.mock.calls[0] ?? [];
    expect(url).toBe(ENQUIRY_ENDPOINT);
    expect(init?.method).toBe('POST');
    expect(init?.body).toBe(JSON.stringify(payload));
    expect(new Headers(init?.headers).get('content-type')).toBe('application/json');
    expect(init?.signal).toBeInstanceOf(AbortSignal);
  });

  it('uses a 20 s timeout by default', () => {
    expect(CLIENT_TIMEOUT_MS).toBe(20_000);
  });
});

describe('submitEnquiry: retry', () => {
  it('retries once after a network error with the same body and idempotency key', async () => {
    const fetchImpl = mockFetch(new TypeError('Failed to fetch'), json({ ok: true, state: 'duplicate', ref: REF }));
    const result = await submitEnquiry(payload, { fetchImpl, ...fast });
    expect(result).toEqual({ ok: true, state: 'duplicate', ref: REF });
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    const [a, b] = fetchImpl.mock.calls.map((c) => String(c[1]?.body));
    expect(a).toBe(b);
    expect(JSON.parse(b ?? '{}').meta.idempotencyKey).toBe(KEY);
  });

  it('gives a typed network result after two transport failures', async () => {
    const fetchImpl = mockFetch(new TypeError('Failed to fetch'), new TypeError('Failed to fetch'));
    await expect(submitEnquiry(payload, { fetchImpl, ...fast })).resolves.toEqual({ ok: false, state: 'network' });
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it('retries after a timeout and treats a real AbortSignal timeout as transport failure', async () => {
    const fetchImpl = vi.fn((_url: Parameters<typeof fetch>[0], init?: RequestInit) =>
      new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(init.signal?.reason));
      }),
    );
    const result = await submitEnquiry(payload, { fetchImpl, timeoutMs: 10, ...fast });
    expect(result).toEqual({ ok: false, state: 'network' });
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it('retries once when the body is not JSON (a gateway error page)', async () => {
    const fetchImpl = mockFetch(new Response('<html>Bad gateway</html>', { status: 502 }), new Response('nope', { status: 502 }));
    await expect(submitEnquiry(payload, { fetchImpl, ...fast })).resolves.toEqual({ ok: false, state: 'network' });
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it('retries once when the JSON is not an EnquiryResponse', async () => {
    const fetchImpl = mockFetch(json({ hello: 'world' }), json({ ok: true, state: 'accepted', ref: 'not-a-ref' }));
    await expect(submitEnquiry(payload, { fetchImpl, ...fast })).resolves.toEqual({ ok: false, state: 'network' });
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it('succeeds on the retry after a bad first body', async () => {
    const fetchImpl = mockFetch(new Response('oops', { status: 500 }), json({ ok: true, state: 'accepted', ref: REF }));
    await expect(submitEnquiry(payload, { fetchImpl, ...fast })).resolves.toEqual({ ok: true, state: 'accepted', ref: REF });
  });
});
