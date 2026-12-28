import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MetaWhatsAppGateway } from '@/lib/adapters/meta-whatsapp/whatsapp-gateway';
import type { E164 } from '@/lib/phone';
import type { WhatsAppMessage } from '@/lib/ports/notification-gateway';
import { describeNotificationGateway } from './notification-gateway.contract';

// The gateway maps `sendWhatsAppTemplate` results onto the port. Retry, timeout and payload rules
// are covered in tests/unit/whatsapp-client.test.ts.

const FIXED = new Date('2026-12-18T05:00:00.000Z');
const TOKEN = 'EAAB-secret-token';

const MESSAGE: WhatsAppMessage = {
  channel: 'whatsapp',
  toE164: '+919000000001' as E164,
  template: 'visitor_enquiry_confirmation',
  params: [
    { type: 'text', text: 'Ravi' },
    { type: 'text', text: 'Affidavit' },
    { type: 'text', text: 'TEN-261217-7KQ2M' },
  ],
  idempotencyKey: 'TEN-261217-7KQ2M:visitor_enquiry_confirmation',
};

const ok = (id = 'wamid.HBgM123') => new Response(JSON.stringify({ messages: [{ id }] }), { status: 200 });
const graphError = (code: unknown, status = 400) =>
  new Response(JSON.stringify({ error: { message: 'Message with a number 919000000001', code, fbtrace_id: 'x' } }), { status });

function gateway(fetchImpl: typeof fetch, extra: { attemptTimeoutMs?: number } = {}) {
  return new MetaWhatsAppGateway({
    accessToken: TOKEN,
    phoneNumberId: '1454136544458830',
    apiVersion: 'v25.0',
    templateLang: 'en',
    fetch: fetchImpl,
    sleep: async () => undefined,
    now: () => FIXED,
    ...extra,
  });
}
const answering = (make: () => Response) => vi.fn<typeof fetch>(async () => make());

beforeEach(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(() => vi.restoreAllMocks());

describeNotificationGateway('MetaWhatsAppGateway (mocked fetch)', () => gateway(answering(() => ok())));
describeNotificationGateway('MetaWhatsAppGateway (mocked fetch, errors)', () => gateway(answering(() => graphError(132000))));

describe('MetaWhatsAppGateway', () => {
  it('posts the approved template with "to" as E.164 digits without "+"', async () => {
    const fetchMock = answering(() => ok());
    await gateway(fetchMock).send(MESSAGE, AbortSignal.timeout(1000));
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://graph.facebook.com/v25.0/1454136544458830/messages');
    const body = JSON.parse(init.body as string);
    expect(body.to).toBe('919000000001');
    expect(body.template.name).toBe('visitor_enquiry_confirmation');
    expect(body.template.language).toEqual({ code: 'en' });
    expect(body.template.components).toHaveLength(1);
  });

  it('accepts when messages[0].id is present', async () => {
    expect(await gateway(answering(() => ok('wamid.ABC'))).send(MESSAGE, AbortSignal.timeout(1000))).toEqual({
      state: 'accepted',
      providerMessageId: 'wamid.ABC',
      at: FIXED.toISOString(),
    });
  });

  it.each([
    [132000, 400, 'wa_132000', false],
    [132001, 400, 'wa_132001', false],
    [190, 401, 'wa_190', false],
    [4242, 400, 'wa_unknown', false],
    [130429, 429, 'wa_130429', true],
    [131000, 500, 'wa_131000', true],
  ])('Graph error %i (HTTP %i) becomes %s, retryable %s', async (code, status, errorCode, retryable) => {
    const outcome = await gateway(answering(() => graphError(code, status))).send(MESSAGE, AbortSignal.timeout(1000));
    expect(outcome).toEqual({ state: 'failed', errorCode, retryable, at: FIXED.toISOString() });
  });

  it('retries a 5xx once inside the client, then reports it', async () => {
    const fetchMock = answering(() => new Response('<html>gateway</html>', { status: 502 }));
    expect(await gateway(fetchMock).send(MESSAGE, AbortSignal.timeout(1000))).toMatchObject({ state: 'failed', errorCode: 'http_502', retryable: true });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('honours the per-message attempt timeout', async () => {
    const hanging = vi.fn<typeof fetch>((_url, init) => new Promise<Response>((_r, reject) => init?.signal?.addEventListener('abort', () => reject(new Error('aborted')))));
    const outcome = await gateway(hanging, { attemptTimeoutMs: 60_000 }).send({ ...MESSAGE, attemptTimeoutMs: 10 }, new AbortController().signal);
    expect(outcome).toMatchObject({ state: 'failed', errorCode: 'timeout', retryable: true });
    expect(hanging).toHaveBeenCalledTimes(2);
  });

  it('skips a recipient that is not an Indian mobile as phone_type, without a call', async () => {
    const fetchMock = answering(() => ok());
    const outcome = await gateway(fetchMock).send({ ...MESSAGE, toE164: '+971501234567' as E164 }, AbortSignal.timeout(1000));
    expect(outcome).toEqual({ state: 'skipped', reason: 'phone_type', at: FIXED.toISOString() });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('skips as not_configured without credentials', async () => {
    const g = new MetaWhatsAppGateway({ accessToken: '', phoneNumberId: '', apiVersion: 'v25.0', templateLang: 'en', now: () => FIXED });
    expect(await g.send(MESSAGE, AbortSignal.timeout(1000))).toEqual({ state: 'skipped', reason: 'not_configured', at: FIXED.toISOString() });
  });

  it('checks signal.aborted before any network call', async () => {
    const fetchMock = answering(() => ok());
    const controller = new AbortController();
    controller.abort();
    expect(await gateway(fetchMock).send(MESSAGE, controller.signal)).toEqual({ state: 'failed', errorCode: 'aborted', retryable: false, at: FIXED.toISOString() });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('returns failed("aborted") when the caller aborts during the request, and aborts the fetch', async () => {
    let seen: AbortSignal | undefined;
    const hanging = vi.fn<typeof fetch>((_url, init) => {
      seen = init?.signal ?? undefined;
      return new Promise<Response>(() => undefined);
    });
    const controller = new AbortController();
    const pending = gateway(hanging).send(MESSAGE, controller.signal);
    controller.abort();
    expect(await pending).toMatchObject({ state: 'failed', errorCode: 'aborted', retryable: false });
    expect(seen?.aborted).toBe(true);
  });

  it('never writes the token, number or parameters to the log', async () => {
    const warn = vi.mocked(console.warn);
    await gateway(answering(() => graphError(132018))).send(MESSAGE, AbortSignal.timeout(1000));
    await gateway(answering(() => ok())).send(MESSAGE, AbortSignal.timeout(1000));
    const output = warn.mock.calls.map((c) => String(c[0])).join('');
    for (const secret of ['919000000001', TOKEN, 'Ravi', 'wamid.HBgM123']) expect(output).not.toContain(secret);
  });
});
