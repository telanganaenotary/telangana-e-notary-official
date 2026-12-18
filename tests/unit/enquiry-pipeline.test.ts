import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MAX_BODY_BYTES, handleEnquiry, type EnquiryDeps, type EnquiryInput } from '@/lib/domain/enquiry/pipeline';
import { isEnquiryRef, type EnquiryRef } from '@/lib/domain/enquiry/reference';
import { EnquiryResponse } from '@/lib/domain/enquiry/schema';
import { canonicalJson, sha256Hex } from '@/lib/hash';
import {
  FIXED_NOW,
  FakeCaptcha,
  FakeLimiter,
  failedOutcome,
  harness,
  parseLogLines,
  type Harness,
} from './helpers/fakes';
import { IDEMPOTENCY_KEY, payload, type Json } from './helpers/enquiry-fixtures';

const ORIGIN = 'https://telanganaenotary.com';
const FIXED_REF = 'TEN-261218-7KQ2M' as EnquiryRef;

let warn: ReturnType<typeof vi.spyOn>;
let error: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
});
afterEach(() => vi.restoreAllMocks());

const logs = () => parseLogLines([...warn.mock.calls, ...error.mock.calls]);
const outcomeLog = () => logs().filter((l) => l.event === 'enquiry.outcome');

interface Rig extends Harness {
  limiter: FakeLimiter;
  captcha: FakeCaptcha;
  pipelineDeps: EnquiryDeps;
}

function rig(overrides: Partial<EnquiryDeps> = {}): Rig {
  const h = harness();
  const limiter = new FakeLimiter();
  const captcha = new FakeCaptcha();
  const pipelineDeps: EnquiryDeps = {
    ...h.deps,
    allowedOrigins: [ORIGIN, 'http://localhost:3000'],
    rateLimiter: limiter,
    captcha,
    sha256: sha256Hex,
    canonicalJson,
    noticeTextSha256: 'f'.repeat(64),
    newRef: () => FIXED_REF,
    ...overrides,
  };
  return { ...h, limiter, captcha, pipelineDeps };
}

function input(body: unknown = payload('affidavit'), patch: Partial<EnquiryInput> = {}): EnquiryInput {
  return {
    contentType: 'application/json',
    contentLength: null,
    origin: ORIGIN,
    forwardedFor: '203.0.113.7, 10.0.0.1',
    rawBody: typeof body === 'string' ? body : JSON.stringify(body),
    ...patch,
  };
}

function withMeta(patch: Json): Json {
  const body = payload('affidavit');
  body.meta = { ...(body.meta as Json), ...patch };
  return body;
}

function withContact(patch: Json): Json {
  const body = payload('affidavit');
  body.contact = { ...(body.contact as Json), ...patch };
  return body;
}

const nothingSent = (r: Rig) => {
  expect(r.email.sent).toHaveLength(0);
  expect(r.whatsapp.sent).toHaveLength(0);
  expect(r.repo.created).toHaveLength(0);
};

describe('200 accepted', () => {
  it('runs every check in order, dispatches and returns the reference with a Stage 2', async () => {
    const r = rig();
    const result = await handleEnquiry(input(), r.pipelineDeps);

    expect(result.status).toBe(200);
    expect(result.body).toEqual({ ok: true, state: 'accepted', ref: FIXED_REF });
    expect(result.headers['Cache-Control']).toBe('no-store');
    expect(typeof result.stage2).toBe('function');
    expect(EnquiryResponse.safeParse(result.body).success).toBe(true);

    expect(r.captcha.calls).toEqual([
      { token: 'turnstile-token-value', action: 'enq_affidavit', remoteIpHash: 'h:203.0.113.7' },
    ]);
    expect(r.limiter.calls.map((c) => c.policy.id)).toEqual(['ip-10m', 'ip-24h', 'phone-24h', 'global-1h']);
    // Keys are built from the injected HMAC of the phone, never from the raw number itself.
    expect(r.limiter.calls.find((c) => c.policy.id === 'phone-24h')?.key).toBe('rl:ph:h:+919876543210');
    expect(r.repo.created[0]?.consent.noticeTextSha256).toBe('f'.repeat(64));
    expect(r.repo.created[0]?.turnstile).toBe('verified');
    expect(r.email.sent[0]?.template).toBe('admin-enquiry');
    expect(outcomeLog()).toEqual([expect.objectContaining({ state: 'accepted', code: 200, ref: FIXED_REF, service: 'affidavit' })]);
  });

  it('stores the idempotency and dedup keys, with their TTLs', async () => {
    const r = rig();
    await handleEnquiry(input(), r.pipelineDeps);
    expect(JSON.parse(r.kv.data.get(`idem:${IDEMPOTENCY_KEY}`) ?? 'null')).toEqual({ ok: true, state: 'accepted', ref: FIXED_REF });
    expect(r.kv.ttls.get(`idem:${IDEMPOTENCY_KEY}`)).toBe(86_400);
    const dedup = [...r.kv.data.keys()].find((k) => k.startsWith('dd:'));
    expect(dedup).toBeDefined();
    expect(r.kv.data.get(dedup ?? '')).toBe(FIXED_REF);
    expect(r.kv.ttls.get(dedup ?? '')).toBe(300);
  });

  it('Stage 2 sends the customer acknowledgement', async () => {
    const r = rig();
    const result = await handleEnquiry(input(withContact({ email: 'Asha@Example.com' })), r.pipelineDeps);
    await result.stage2?.();
    expect(r.email.sent.map((m) => m.template)).toEqual(['admin-enquiry', 'customer-ack']);
    // The email limit is keyed on the lower-cased address.
    expect(r.limiter.calls.map((c) => c.key)).toContain('rl:em:h:asha@example.com');
  });

  it('uses a generated reference when none is injected', async () => {
    const r = rig({ newRef: undefined });
    const result = await handleEnquiry(input(), r.pipelineDeps);
    expect(result.body.ok && isEnquiryRef(result.body.ref)).toBe(true);
  });

  it('skips the IP limits, but still checks phone and global, when there is no client IP', async () => {
    const r = rig();
    await handleEnquiry(input(payload('affidavit'), { forwardedFor: null }), r.pipelineDeps);
    expect(r.limiter.calls.map((c) => c.policy.id)).toEqual(['phone-24h', 'global-1h']);
    expect(r.captcha.calls[0]?.remoteIpHash).toBe('h:unknown');
  });
});

describe('200 idempotent replay', () => {
  it('returns the stored response for the same idempotency key, without dispatching again', async () => {
    const r = rig();
    await handleEnquiry(input(), r.pipelineDeps);
    const sentBefore = r.email.sent.length;
    r.captcha.calls.length = 0;
    r.limiter.calls.length = 0;

    const replay = await handleEnquiry(input(), r.pipelineDeps);
    expect(replay.status).toBe(200);
    expect(replay.body).toEqual({ ok: true, state: 'accepted', ref: FIXED_REF });
    expect(replay.stage2).toBeUndefined();
    expect(r.email.sent).toHaveLength(sentBefore);
    expect(r.captcha.calls).toHaveLength(0);
    expect(r.limiter.calls).toHaveLength(0);
    expect(outcomeLog().at(-1)).toMatchObject({ state: 'replay' });
  });

  it('ignores a cached value that is not an accepted response', async () => {
    for (const cached of ['not json', JSON.stringify({ ok: true, state: 'duplicate', ref: FIXED_REF }), JSON.stringify({ nope: 1 })]) {
      const r = rig();
      r.kv.data.set(`idem:${IDEMPOTENCY_KEY}`, cached);
      const result = await handleEnquiry(input(), r.pipelineDeps);
      expect(result.status).toBe(200);
      expect(result.stage2).toBeDefined(); // dispatched afresh
    }
  });

  it('does not look up a key that is not a UUID', async () => {
    const r = rig();
    const spy = vi.spyOn(r.kv, 'get');
    const result = await handleEnquiry(input(withMeta({ idempotencyKey: 'idem:../../x' })), r.pipelineDeps);
    expect(result.status).toBe(422);
    expect(spy).not.toHaveBeenCalled();
  });
});

describe('200 duplicate', () => {
  it('returns the original reference for the same request under a new idempotency key, with no second notification', async () => {
    const r = rig();
    await handleEnquiry(input(), r.pipelineDeps);
    const sentBefore = r.email.sent.length;

    const again = await handleEnquiry(input(withMeta({ idempotencyKey: '11111111-2222-4333-8444-555555555555' })), r.pipelineDeps);
    expect(again.status).toBe(200);
    expect(again.body).toEqual({ ok: true, state: 'duplicate', ref: FIXED_REF });
    expect(again.stage2).toBeUndefined();
    expect(r.email.sent).toHaveLength(sentBefore);
    expect(outcomeLog().at(-1)).toMatchObject({ state: 'duplicate' });
  });

  it('treats a different request from the same phone as new', async () => {
    const r = rig();
    await handleEnquiry(input(), r.pipelineDeps);
    const other = payload('affidavit', { ...(payload('affidavit').details as Json), purpose: 'A different purpose for a different form' });
    (other.meta as Json).idempotencyKey = '11111111-2222-4333-8444-555555555555';
    const result = await handleEnquiry(input(other), r.pipelineDeps);
    expect(result.body).toMatchObject({ state: 'accepted' });
  });

  it('ignores a dedup value that is not a reference', async () => {
    const r = rig();
    const first = await handleEnquiry(input(), r.pipelineDeps);
    expect(first.status).toBe(200);
    const dedup = [...r.kv.data.keys()].find((k) => k.startsWith('dd:')) ?? '';
    r.kv.data.set(dedup, 'garbage');
    r.kv.data.delete(`idem:${IDEMPOTENCY_KEY}`);
    const again = await handleEnquiry(input(), r.pipelineDeps);
    expect(again.body).toMatchObject({ state: 'accepted' });
  });
});

describe('200 silent (bots)', () => {
  it('honeypot: a fake 200 that reaches no limiter, captcha, repository or gateway', async () => {
    const r = rig();
    const result = await handleEnquiry(input(withMeta({ hp: 'https://spam.example' })), r.pipelineDeps);
    expect(result.status).toBe(200);
    expect(result.body).toMatchObject({ ok: true, state: 'accepted' });
    expect(result.stage2).toBeUndefined();
    expect(r.captcha.calls).toHaveLength(0);
    expect(r.limiter.calls).toHaveLength(0);
    expect(r.kv.data.size).toBe(0);
    nothingSent(r);
    expect(outcomeLog()).toEqual([expect.objectContaining({ state: 'silent', reason: 'honeypot' })]);
  });

  it('honeypot: answers 200, not 422, even when the rest of the request is invalid', async () => {
    const r = rig();
    const bad = withMeta({ hp: 'x', turnstileToken: '' });
    (bad.contact as Json).fullName = '';
    const result = await handleEnquiry(input(bad), r.pipelineDeps);
    expect(result.status).toBe(200);
    expect(result.body.ok).toBe(true);
  });

  it('timing: a form sent in under 2,500 ms gets a fake 200', async () => {
    const r = rig();
    const result = await handleEnquiry(input(withMeta({ elapsedMs: 1200 })), r.pipelineDeps);
    expect(result.status).toBe(200);
    expect(result.body).toMatchObject({ ok: true, state: 'accepted' });
    expect(result.stage2).toBeUndefined();
    expect(r.captcha.calls).toHaveLength(0);
    nothingSent(r);
    expect(outcomeLog()).toEqual([expect.objectContaining({ state: 'silent', reason: 'timing' })]);
  });

  it('timing: exactly 2,500 ms is allowed', async () => {
    const result = await handleEnquiry(input(withMeta({ elapsedMs: 2500 })), rig().pipelineDeps);
    expect(result.body).toMatchObject({ state: 'accepted' });
    expect(result.stage2).toBeDefined();
  });

  it('a non-string honeypot is left to the schema (422)', async () => {
    const result = await handleEnquiry(input(withMeta({ hp: 5 })), rig().pipelineDeps);
    expect(result.status).toBe(422);
  });
});

describe('413, 415, 403 (before any parsing)', () => {
  it('413 when Content-Length is over 32 KB', async () => {
    const r = rig();
    const result = await handleEnquiry(input(payload('affidavit'), { contentLength: MAX_BODY_BYTES + 1 }), r.pipelineDeps);
    expect(result.status).toBe(413);
    expect(result.body).toMatchObject({ ok: false, state: 'invalid' });
    expect(outcomeLog()[0]).toMatchObject({ state: 'too_large', code: 413 });
  });

  it('413 when the body itself is over 32 KB, whatever the header says', async () => {
    const big = JSON.stringify({ filler: 'x'.repeat(MAX_BODY_BYTES) });
    const result = await handleEnquiry(input(big, { contentLength: 10 }), rig().pipelineDeps);
    expect(result.status).toBe(413);
  });

  it('counts bytes, not characters', async () => {
    const telugu = JSON.stringify({ filler: '\u0C05'.repeat(Math.ceil(MAX_BODY_BYTES / 3)) }); // 3 bytes each
    expect(telugu.length).toBeLessThan(MAX_BODY_BYTES);
    expect((await handleEnquiry(input(telugu), rig().pipelineDeps)).status).toBe(413);
  });

  it('415 when the body is not JSON', async () => {
    for (const contentType of ['text/plain', 'application/x-www-form-urlencoded', null, 'application/jsonp']) {
      const result = await handleEnquiry(input(payload('affidavit'), { contentType }), rig().pipelineDeps);
      expect(result.status).toBe(415);
    }
  });

  it('accepts application/json with a charset', async () => {
    const result = await handleEnquiry(input(payload('affidavit'), { contentType: 'application/json; charset=utf-8' }), rig().pipelineDeps);
    expect(result.status).toBe(200);
  });

  it('403 for a foreign or missing Origin, before the body is read', async () => {
    for (const origin of ['https://evil.example', null, 'https://telanganaenotary.com.evil.example']) {
      const r = rig();
      const result = await handleEnquiry(input('{not json', { origin }), r.pipelineDeps);
      expect(result.status).toBe(403);
      expect(result.body).toEqual({ ok: false, state: 'forbidden' });
      expect(r.captcha.calls).toHaveLength(0);
    }
  });

  it('allows the localhost origin the deps list', async () => {
    const result = await handleEnquiry(input(payload('affidavit'), { origin: 'http://localhost:3000' }), rig().pipelineDeps);
    expect(result.status).toBe(200);
  });
});

describe('422 invalid', () => {
  it('returns field errors keyed by path, each an ErrorKey and never English', async () => {
    const r = rig();
    const bad = withContact({ fullName: 'A1', phone: { country: 'IN', national: '12345' }, email: 'nope' });
    const result = await handleEnquiry(input(bad), r.pipelineDeps);
    expect(result.status).toBe(422);
    expect(result.body).toMatchObject({ ok: false, state: 'invalid' });
    if (result.body.state !== 'invalid') throw new Error('expected invalid');
    expect(result.body.fieldErrors['contact.fullName']).toEqual(['errors.name.invalid']);
    expect(result.body.fieldErrors['contact.phone.national']).toEqual(['errors.phone.invalid']);
    expect(result.body.fieldErrors['contact.email']).toEqual(['errors.email.invalid']);
    expect(r.captcha.calls).toHaveLength(0);
    nothingSent(r);
    expect(outcomeLog()[0]).toMatchObject({ state: 'invalid', code: 422 });
  });

  it('rejects an unknown key with errors.field.unknown', async () => {
    const bad = payload('affidavit');
    bad.surprise = 1;
    const result = await handleEnquiry(input(bad), rig().pipelineDeps);
    expect(result.status).toBe(422);
    expect(JSON.stringify(result.body)).toContain('errors.field.unknown');
  });

  it('reports a stale privacy-notice version so the form can ask for a reload', async () => {
    const bad = payload('affidavit');
    (bad.consent as Json).policyVersion = '2020-01-01';
    const result = await handleEnquiry(input(bad), rig().pipelineDeps);
    expect(JSON.stringify(result.body)).toContain('errors.policy.outdated');
  });

  it('422 with a form-level error for text that is not JSON', async () => {
    const result = await handleEnquiry(input('{not json'), rig().pipelineDeps);
    expect(result.status).toBe(422);
    expect(result.body).toEqual({ ok: false, state: 'invalid', fieldErrors: { _form: ['errors.submission.invalid'] } });
  });

  it.each(['[]', 'null', '"text"', '5'])('422 for JSON that is not an object: %s', async (body) => {
    expect((await handleEnquiry(input(body), rig().pipelineDeps)).status).toBe(422);
  });

  it('422 for an unknown service', async () => {
    const bad = payload('affidavit');
    bad.service = 'nope';
    expect((await handleEnquiry(input(bad), rig().pipelineDeps)).status).toBe(422);
  });

  it('422 for a missing meta block', async () => {
    const bad = payload('affidavit');
    delete bad.meta;
    expect((await handleEnquiry(input(bad), rig().pipelineDeps)).status).toBe(422);
  });
});

describe('403 forbidden (Turnstile)', () => {
  it('an invalid token is refused before any limit is spent or anything is sent', async () => {
    const r = rig();
    r.captcha.result = 'invalid';
    const result = await handleEnquiry(input(), r.pipelineDeps);
    expect(result.status).toBe(403);
    expect(result.body).toEqual({ ok: false, state: 'forbidden' });
    expect(r.limiter.calls).toHaveLength(0);
    nothingSent(r);
    expect(outcomeLog()[0]).toMatchObject({ state: 'forbidden', reason: 'turnstile' });
  });

  it('a verifier outage continues, adds the outage limit and keeps the customer WhatsApp off', async () => {
    for (const mode of ['unverified_outage', 'throw'] as const) {
      const r = rig();
      r.captcha.result = mode;
      const body = payload('affidavit');
      (body.consent as Json).whatsappUpdates = true;
      const result = await handleEnquiry(input(body), r.pipelineDeps);
      expect(result.status).toBe(200);
      expect(r.limiter.calls.map((c) => c.policy.id)).toContain('ip-outage-1h');
      expect(r.repo.created[0]?.turnstile).toBe('unverified_outage');
      await result.stage2?.();
      expect(r.repo.updates[0]?.report.customerWhatsApp).toMatchObject({ state: 'skipped', reason: 'turnstile_not_verified' });
    }
  });

  it('the test key is accepted and recorded as test', async () => {
    const r = rig();
    r.captcha.result = 'test';
    await handleEnquiry(input(), r.pipelineDeps);
    expect(r.repo.created[0]?.turnstile).toBe('test');
  });
});

describe('429 throttled', () => {
  it('returns Retry-After and the copyable summary, and sends nothing', async () => {
    const r = rig();
    r.limiter.decide = (_key, policy) => ({ allowed: policy.id !== 'phone-24h', retryAfterS: policy.id === 'phone-24h' ? 3600 : 0, degraded: false });
    const result = await handleEnquiry(input(), r.pipelineDeps);

    expect(result.status).toBe(429);
    expect(result.headers['Retry-After']).toBe('3600');
    expect(result.body).toMatchObject({ ok: false, state: 'throttled', retryAfterS: 3600 });
    if (result.body.state !== 'throttled') throw new Error('expected throttled');
    expect(result.body.summary).toContain('Name: Asha Rao');
    expect(result.body.summary).not.toContain('Reference:'); // nothing was dispatched, so there is no reference
    expect(result.body.summary.length).toBeLessThanOrEqual(3000);
    expect(EnquiryResponse.safeParse(result.body).success).toBe(true);
    nothingSent(r);
    expect(r.kv.data.size).toBe(0);
    expect(outcomeLog()[0]).toMatchObject({ state: 'throttled', code: 429 });
  });

  it('waits for the longest blocked window, and at least one second', async () => {
    const r = rig();
    r.limiter.decide = (_k, policy) =>
      policy.id === 'ip-10m'
        ? { allowed: false, retryAfterS: 0.2, degraded: false }
        : policy.id === 'ip-24h'
          ? { allowed: false, retryAfterS: 90.4, degraded: false }
          : { allowed: true, retryAfterS: 0, degraded: false };
    const result = await handleEnquiry(input(), r.pipelineDeps);
    expect(result.headers['Retry-After']).toBe('91');

    r.limiter.decide = () => ({ allowed: false, retryAfterS: 0, degraded: false });
    expect((await handleEnquiry(input(), r.pipelineDeps)).headers['Retry-After']).toBe('1');
  });

  it('fails open and logs ratelimit.degraded when the limiter throws', async () => {
    const r = rig();
    r.limiter.decide = () => {
      throw new Error('upstash down');
    };
    const result = await handleEnquiry(input(), r.pipelineDeps);
    expect(result.status).toBe(200);
    expect(logs()).toContainEqual(expect.objectContaining({ event: 'ratelimit.degraded', degraded: true }));
    expect(outcomeLog()[0]).toMatchObject({ degraded: true });
  });

  it('fails open when the limiter reports degraded', async () => {
    const r = rig();
    r.limiter.decide = () => ({ allowed: true, retryAfterS: 0, degraded: true });
    expect((await handleEnquiry(input(), r.pipelineDeps)).status).toBe(200);
    expect(logs().some((l) => l.event === 'ratelimit.degraded')).toBe(true);
  });
});

describe('503 not delivered', () => {
  it('returns the summary and reference, and stores neither the idempotency key nor the dedup key', async () => {
    const r = rig();
    r.email.script = () => failedOutcome('resend_500');
    r.whatsapp.script = () => failedOutcome('190');
    const result = await handleEnquiry(input(), r.pipelineDeps);

    expect(result.status).toBe(503);
    expect(result.body).toMatchObject({ ok: false, state: 'not_delivered', ref: FIXED_REF, persisted: false });
    if (result.body.state !== 'not_delivered') throw new Error('expected not_delivered');
    expect(result.body.summary).toContain(`Reference: ${FIXED_REF}`);
    expect(result.stage2).toBeUndefined();
    expect(EnquiryResponse.safeParse(result.body).success).toBe(true);
    expect([...r.kv.data.keys()].filter((k) => k.startsWith('idem:') || k.startsWith('dd:'))).toEqual([]);
    expect(outcomeLog()[0]).toMatchObject({ state: 'not_delivered', code: 503, ref: FIXED_REF });
  });

  it('a retry with the same idempotency key dispatches again and can succeed', async () => {
    const r = rig();
    r.email.script = () => failedOutcome('resend_500');
    r.whatsapp.script = () => failedOutcome('190');
    expect((await handleEnquiry(input(), r.pipelineDeps)).status).toBe(503);

    r.email.script = () => ({ state: 'accepted', providerMessageId: 'ok', at: FIXED_NOW.toISOString() });
    const retry = await handleEnquiry(input(), r.pipelineDeps);
    expect(retry.status).toBe(200);
    expect(retry.body).toMatchObject({ state: 'accepted' });
  });
});

describe('a failing key-value store never stops a lead', () => {
  it('proceeds when the idempotency and dedup lookups throw', async () => {
    const r = rig();
    r.kv.failGet = true;
    const result = await handleEnquiry(input(), r.pipelineDeps);
    expect(result.status).toBe(200);
  });

  it('still answers 200 when the idempotency write throws', async () => {
    const r = rig();
    r.kv.setIfAbsent = () => Promise.reject(new Error('down'));
    const result = await handleEnquiry(input(), r.pipelineDeps);
    expect(result.status).toBe(200);
    expect(result.body).toMatchObject({ state: 'accepted' });
  });
});
