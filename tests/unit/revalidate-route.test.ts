import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { revalidateTag, parseBody, env } = vi.hoisted(() => ({
  revalidateTag: vi.fn(),
  parseBody: vi.fn(),
  env: { SANITY_WEBHOOK_SECRET: 'secret' as string | undefined },
}));
vi.mock('next/cache', () => ({ revalidateTag }));
vi.mock('next-sanity/webhook', () => ({ parseBody }));
vi.mock('@/lib/env/server', () => ({ getServerEnv: () => env }));

import { POST, maxDuration } from '@/app/api/revalidate/route';

const goodBody = { _id: 'coreService-affidavit', _type: 'coreService', key: 'affidavit' };

function request(init: { type?: string | null; length?: string | null; signature?: string | null } = {}): NextRequest {
  const headers = new Headers();
  if (init.type !== null) headers.set('content-type', init.type ?? 'application/json');
  if (init.length !== null) headers.set('content-length', init.length ?? '80');
  if (init.signature !== null) headers.set('sanity-webhook-signature', init.signature ?? `t=${Date.now()},v1=abc`);
  return new NextRequest('https://example.test/api/revalidate', { method: 'POST', headers, body: '{}' });
}

beforeEach(() => {
  revalidateTag.mockReset();
  parseBody.mockReset();
  env.SANITY_WEBHOOK_SECRET = 'secret';
  parseBody.mockResolvedValue({ isValidSignature: true, body: goodBody });
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});

describe('POST /api/revalidate', () => {
  it('exports maxDuration 15', () => {
    expect(maxDuration).toBe(15);
  });

  it('expires core-services and core-service:<key> with { expire: 0 }', async () => {
    const response = await POST(request());
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ revalidated: ['core-services', 'core-service:affidavit'] });
    expect(revalidateTag.mock.calls).toEqual([
      ['core-services', { expire: 0 }],
      ['core-service:affidavit', { expire: 0 }],
    ]);
    expect(parseBody).toHaveBeenCalledWith(expect.anything(), 'secret', true);
  });

  it('returns 503 when the secret is unset', async () => {
    env.SANITY_WEBHOOK_SECRET = undefined;
    expect((await POST(request())).status).toBe(503);
    expect(parseBody).not.toHaveBeenCalled();
  });

  it('returns 415 for a non-JSON content type', async () => {
    expect((await POST(request({ type: 'text/plain' }))).status).toBe(415);
    expect((await POST(request({ type: null }))).status).toBe(415);
  });

  it('returns 413 for an oversized or unsized body, before reading it', async () => {
    expect((await POST(request({ length: String(16 * 1024 + 1) }))).status).toBe(413);
    expect((await POST(request({ length: null }))).status).toBe(413);
    expect(parseBody).not.toHaveBeenCalled();
  });

  it('accepts a body of exactly 16 KB', async () => {
    expect((await POST(request({ length: String(16 * 1024) }))).status).toBe(200);
  });

  it('returns 401 for a bad signature', async () => {
    parseBody.mockResolvedValue({ isValidSignature: false, body: goodBody });
    expect((await POST(request())).status).toBe(401);
    parseBody.mockResolvedValue({ isValidSignature: null, body: goodBody });
    expect((await POST(request())).status).toBe(401);
    expect(revalidateTag).not.toHaveBeenCalled();
  });

  it('returns 401 for a timestamp more than 300 s old, or a missing one', async () => {
    expect((await POST(request({ signature: `t=${Date.now() - 301_000},v1=abc` }))).status).toBe(401);
    expect((await POST(request({ signature: null }))).status).toBe(401);
    expect(revalidateTag).not.toHaveBeenCalled();
  });

  it('returns 400 for any other payload and expires nothing', async () => {
    parseBody.mockResolvedValue({ isValidSignature: true, body: { ...goodBody, _type: 'enquiry' } });
    expect((await POST(request())).status).toBe(400);
    parseBody.mockResolvedValue({ isValidSignature: true, body: null });
    expect((await POST(request())).status).toBe(400);
    expect(revalidateTag).not.toHaveBeenCalled();
  });

  it('never echoes the request body or secret', async () => {
    const text = JSON.stringify(await (await POST(request())).json());
    expect(text).not.toContain('secret');
    expect(text).not.toContain('coreService-affidavit');
  });
});
