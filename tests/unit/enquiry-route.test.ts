import { readFileSync } from 'node:fs';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { EnquiryRequest } from '@/lib/domain/enquiry/schema';

const { handleEnquiry, after } = vi.hoisted(() => ({ handleEnquiry: vi.fn(), after: vi.fn() }));
vi.mock('next/server', async (importOriginal) => ({ ...(await importOriginal<typeof import('next/server')>()), after }));
vi.mock('@/lib/container', () => ({ getEnquiryDeps: () => ({ marker: 'deps' }) }));
vi.mock('@/lib/domain/enquiry/pipeline', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/domain/enquiry/pipeline')>()),
  handleEnquiry,
}));

import { POST, maxDuration } from '@/app/api/enquiry/route';
import { MAX_BODY_BYTES } from '@/lib/domain/enquiry/pipeline';

const OK_BODY = { ok: true, state: 'accepted', ref: 'TEN-20261218-ABCDE' };

function request(body: BodyInit | null, headers: Record<string, string> = {}): NextRequest {
  return new NextRequest('https://example.test/api/enquiry', {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: 'https://example.test', ...headers },
    body,
    // Node's fetch requires `duplex` for a stream body.
    duplex: 'half',
  } as ConstructorParameters<typeof NextRequest>[1]);
}

const streamOf = (chunks: Uint8Array[]): ReadableStream<Uint8Array> =>
  new ReadableStream({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(chunk);
      controller.close();
    },
  });

beforeEach(() => {
  handleEnquiry.mockReset();
  after.mockReset();
  handleEnquiry.mockResolvedValue({ status: 200, body: OK_BODY, headers: { 'Cache-Control': 'no-store' } });
});

describe('POST /api/enquiry', () => {
  it('exports maxDuration 60', () => {
    expect(maxDuration).toBe(60);
  });

  it('passes the raw body and request headers to handleEnquiry with the container deps', async () => {
    const response = await POST(request('{"a":1}', { 'x-forwarded-for': '203.0.113.9, 10.0.0.1', 'content-length': '7' }));

    expect(handleEnquiry).toHaveBeenCalledTimes(1);
    expect(handleEnquiry).toHaveBeenCalledWith(
      {
        contentType: 'application/json',
        contentLength: 7,
        origin: 'https://example.test',
        forwardedFor: '203.0.113.9, 10.0.0.1',
        rawBody: '{"a":1}',
      },
      { marker: 'deps' },
    );
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(OK_BODY);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(after).not.toHaveBeenCalled();
  });

  it('passes null for absent headers and a missing or malformed Content-Length', async () => {
    await POST(new NextRequest('https://example.test/api/enquiry', { method: 'POST', body: 'x', headers: { 'content-length': 'abc' } }));
    const input = handleEnquiry.mock.calls[0]?.[0];
    expect(input).toMatchObject({ origin: null, forwardedFor: null, contentLength: null, rawBody: 'x' });
  });

  it('returns the pipeline status and headers, e.g. 429 with Retry-After', async () => {
    handleEnquiry.mockResolvedValue({
      status: 429,
      body: { ok: false, state: 'throttled', retryAfterS: 30, summary: 's' },
      headers: { 'Cache-Control': 'no-store', 'Retry-After': '30' },
    });
    const response = await POST(request('{}'));
    expect(response.status).toBe(429);
    expect(response.headers.get('retry-after')).toBe('30');
    expect(await response.json()).toMatchObject({ state: 'throttled' });
  });

  it('schedules stage2 in after() only when the pipeline returned one', async () => {
    const stage2 = vi.fn(async () => undefined);
    handleEnquiry.mockResolvedValue({ status: 200, body: OK_BODY, headers: {}, stage2 });
    await POST(request('{}'));
    expect(after).toHaveBeenCalledTimes(1);
    expect(after).toHaveBeenCalledWith(stage2);
    expect(stage2).not.toHaveBeenCalled();
  });

  it('refuses a body over 32 KB by its Content-Length without reading it', async () => {
    await POST(request('x', { 'content-length': String(MAX_BODY_BYTES + 1) }));
    expect(handleEnquiry.mock.calls[0]?.[0]).toMatchObject({ rawBody: '', contentLength: MAX_BODY_BYTES + 1 });
  });

  it('refuses a streamed body over 32 KB with no Content-Length, counting bytes not characters', async () => {
    // 'é' is 2 bytes in UTF-8, so 16385 of them are 32770 bytes but only 16385 characters.
    const bytes = new TextEncoder().encode('é'.repeat(MAX_BODY_BYTES / 2 + 1));
    const half = Math.floor(bytes.length / 2);
    await POST(request(streamOf([bytes.slice(0, half), bytes.slice(half)])));
    expect(handleEnquiry.mock.calls[0]?.[0]).toMatchObject({ rawBody: '', contentLength: MAX_BODY_BYTES + 1 });
  });

  it('accepts a streamed body of exactly 32 KB', async () => {
    const bytes = new Uint8Array(MAX_BODY_BYTES).fill(0x20);
    await POST(request(streamOf([bytes])));
    const input = handleEnquiry.mock.calls[0]?.[0];
    expect(input.rawBody.length).toBe(MAX_BODY_BYTES);
  });

  it('answers 413 end to end through the real pipeline limits', async () => {
    const { handleEnquiry: real } = await vi.importActual<typeof import('@/lib/domain/enquiry/pipeline')>('@/lib/domain/enquiry/pipeline');
    handleEnquiry.mockImplementation((input, deps) => real(input, { ...deps, now: () => new Date(0) }));
    const response = await POST(request(streamOf([new Uint8Array(MAX_BODY_BYTES + 1).fill(0x7b)])));
    expect(response.status).toBe(413);
    expect(await response.json()).toMatchObject({ ok: false, state: 'invalid' });
  });

  it('treats an unreadable stream as an oversized body rather than crashing', async () => {
    const broken = new ReadableStream<Uint8Array>({
      pull() {
        throw new Error('socket closed');
      },
    });
    const response = await POST(request(broken));
    expect(response.status).toBe(200);
    expect(handleEnquiry.mock.calls[0]?.[0]).toMatchObject({ rawBody: '', contentLength: MAX_BODY_BYTES + 1 });
  });

  it('does not decode a split multi-byte character wrongly across chunks', async () => {
    const bytes = new TextEncoder().encode('{"n":"అ"}');
    await POST(request(streamOf([bytes.slice(0, 7), bytes.slice(7)])));
    expect(handleEnquiry.mock.calls[0]?.[0].rawBody).toBe('{"n":"అ"}');
  });
});

describe('tests/fixtures/enquiry-affidavit.json', () => {
  const fixture = JSON.parse(readFileSync('tests/fixtures/enquiry-affidavit.json', 'utf8')) as unknown;

  it('is a valid EnquiryRequest', () => {
    const parsed = EnquiryRequest.safeParse(fixture);
    expect(parsed.error?.issues).toBeUndefined();
    expect(parsed.success && parsed.data.service).toBe('affidavit');
  });

  it('carries the fixed idempotency key, dummy Turnstile token and 5 s elapsed time', () => {
    expect(fixture).toMatchObject({
      meta: { idempotencyKey: '3f1c2d4e-5a6b-4c7d-8e9f-0a1b2c3d4e5f', turnstileToken: 'XXXX.DUMMY.TOKEN.XXXX', elapsedMs: 5000, hp: '' },
    });
  });
});
