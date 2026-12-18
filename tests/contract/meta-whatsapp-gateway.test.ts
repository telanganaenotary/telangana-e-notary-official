import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MetaWhatsAppGateway } from '@/lib/adapters/meta-whatsapp/whatsapp-gateway';
import type { E164 } from '@/lib/phone';
import type { WhatsAppMessage } from '@/lib/ports/notification-gateway';
import { parseLogLines } from '../unit/helpers/fakes';
import { describeNotificationGateway } from './notification-gateway.contract';

const FIXED = new Date('2026-12-18T05:00:00.000Z');
const TOKEN = 'EAAB-secret-token';

const MESSAGE: WhatsAppMessage = {
  channel: 'whatsapp',
  toE164: '+919000000001' as E164,
  template: 'customer_enquiry_ack_v1',
  params: [
    { type: 'text', text: 'Ravi' },
    { type: 'text', text: 'TEN-261217-7KQ2M' },
    { type: 'text', text: 'Affidavit' },
  ],
  idempotencyKey: 'TEN-261217-7KQ2M:customer_enquiry_ack_v1',
};

const ok = (id = 'wamid.HBgM123') => new Response(JSON.stringify({ messaging_product: 'whatsapp', contacts: [{ wa_id: '919000000001' }], messages: [{ id }] }), { status: 200 });
const graphError = (code: unknown, status = 400) => new Response(JSON.stringify({ error: { message: 'Message with a number 919000000001', type: 'OAuthException', code, fbtrace_id: 'x' } }), { status });

function gateway(fetchImpl: typeof fetch, timeoutMs?: number) {
  return new MetaWhatsAppGateway({
    accessToken: TOKEN,
    phoneNumberId: '123456789012',
    graphVersion: 'v23.0',
    templateLang: 'en',
    templateNames: { admin_new_enquiry_v1: 'admin_new_enquiry_v1', customer_enquiry_ack_v1: 'customer_ack_live' },
    fetch: fetchImpl,
    timeoutMs,
    now: () => FIXED,
  });
}
const answering = (make: () => Response) => vi.fn<typeof fetch>(async () => make());

beforeEach(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(() => vi.restoreAllMocks());

describeNotificationGateway('MetaWhatsAppGateway (mocked fetch)', () => gateway(answering(() => ok())));
describeNotificationGateway('MetaWhatsAppGateway (mocked fetch, errors)', () => gateway(answering(() => graphError(131056))));

describe('MetaWhatsAppGateway', () => {
  it('posts the template payload of docs/04 A8.3 to the Graph API', async () => {
    const fetchMock = answering(() => ok());
    await gateway(fetchMock).send(MESSAGE, AbortSignal.timeout(1000));

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://graph.facebook.com/v23.0/123456789012/messages');
    expect(init.method).toBe('POST');
    expect(init.headers).toEqual({ Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' });
    expect(JSON.parse(init.body as string)).toEqual({
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to: '919000000001', // E.164 without "+"
      type: 'template',
      template: {
        name: 'customer_ack_live', // the approved name from env, not the logical name
        language: { code: 'en' },
        components: [
          {
            type: 'body',
            parameters: [
              { type: 'text', text: 'Ravi' },
              { type: 'text', text: 'TEN-261217-7KQ2M' },
              { type: 'text', text: 'Affidavit' },
            ],
          },
        ],
      },
    });
  });

  it('passes every parameter through toWaParam (no newline, tab or braces; empty becomes an em dash)', async () => {
    const fetchMock = answering(() => ok());
    const message: WhatsAppMessage = { ...MESSAGE, params: [{ type: 'text', text: 'Line one\nLine two\t{{x}}' }, { type: 'text', text: '   ' }, { type: 'text', text: 'a'.repeat(300) }] };
    await gateway(fetchMock).send(message, AbortSignal.timeout(1000));
    const params = JSON.parse((fetchMock.mock.calls[0]?.[1] as RequestInit).body as string).template.components[0].parameters as { text: string }[];
    expect(params[0]?.text).toBe('Line one \u00B7 Line two \u00B7 x');
    expect(params[1]?.text).toBe('\u2014');
    expect(params[2]?.text.length).toBeLessThanOrEqual(120);
    for (const p of params) expect(p.text).not.toMatch(/[\n\t]|\{\{|\}\}/);
  });

  it('url-encodes the version and phone number id', async () => {
    const fetchMock = answering(() => ok());
    const g = new MetaWhatsAppGateway({ accessToken: TOKEN, phoneNumberId: '1/../2', graphVersion: 'v1?x', templateLang: 'en', templateNames: { admin_new_enquiry_v1: 'a', customer_enquiry_ack_v1: 'c' }, fetch: fetchMock });
    await g.send(MESSAGE, AbortSignal.timeout(1000));
    expect(fetchMock.mock.calls[0]?.[0]).toBe('https://graph.facebook.com/v1%3Fx/1%2F..%2F2/messages');
  });

  it('accepts when messages[0].id is present, and stamps a valid ISO time', async () => {
    expect(await gateway(answering(() => ok('wamid.ABC'))).send(MESSAGE, AbortSignal.timeout(1000))).toEqual({
      state: 'accepted',
      providerMessageId: 'wamid.ABC',
      at: FIXED.toISOString(),
    });
  });

  it.each([
    ['an empty messages array', { messages: [] }],
    ['an empty id', { messages: [{ id: '' }] }],
    ['a numeric id', { messages: [{ id: 5 }] }],
    ['no messages key', { contacts: [] }],
  ])('is not accepted for a 200 with %s (and is not retried: it may have been sent)', async (_label, body) => {
    const outcome = await gateway(answering(() => new Response(JSON.stringify(body), { status: 200 }))).send(MESSAGE, AbortSignal.timeout(1000));
    expect(outcome).toEqual({ state: 'failed', errorCode: 'no_message_id', retryable: false, at: FIXED.toISOString() });
  });

  it('does not accept messages[0].id on a non-2xx status', async () => {
    const outcome = await gateway(answering(() => new Response(JSON.stringify({ messages: [{ id: 'wamid.X' }] }), { status: 500 }))).send(MESSAGE, AbortSignal.timeout(1000));
    expect(outcome).toMatchObject({ state: 'failed', errorCode: 'http_500', retryable: true });
  });

  describe('error mapping', () => {
    it.each([
      [131056, 'wa_131056', true],
      [130429, 'wa_130429', true],
      [131048, 'wa_131048', true],
      [131000, 'wa_131000', true],
      [132018, 'wa_132018', false],
      [132001, 'wa_132001', false],
      [132015, 'wa_132015', false],
      [131026, 'wa_131026', false],
      [190, 'wa_190', false],
      [4242, 'wa_unknown', false],
    ])('Graph error code %i becomes %s (retryable: %s)', async (code, errorCode, retryable) => {
      const outcome = await gateway(answering(() => graphError(code))).send(MESSAGE, AbortSignal.timeout(1000));
      expect(outcome).toEqual({ state: 'failed', errorCode, retryable, at: FIXED.toISOString() });
    });

    it('maps the error code whatever the HTTP status, and a string code too', async () => {
      expect(await gateway(answering(() => graphError('131056', 429))).send(MESSAGE, AbortSignal.timeout(1000))).toMatchObject({ errorCode: 'wa_131056', retryable: true });
    });

    it('treats an error object without a code as unknown and permanent', async () => {
      const outcome = await gateway(answering(() => new Response(JSON.stringify({ error: {} }), { status: 400 }))).send(MESSAGE, AbortSignal.timeout(1000));
      expect(outcome).toMatchObject({ errorCode: 'wa_unknown', retryable: false });
    });

    it.each([
      [502, true],
      [503, true],
      [400, false],
      [401, false],
      [404, false],
    ])('maps an HTTP %i with no Graph error body to http_%i (retryable: %s)', async (status, retryable) => {
      const outcome = await gateway(answering(() => new Response('<html>gateway</html>', { status }))).send(MESSAGE, AbortSignal.timeout(1000));
      expect(outcome).toMatchObject({ state: 'failed', errorCode: `http_${status}`, retryable });
    });

    it('logs wa.param_format for 132018 and wa.failed otherwise, never the number, token or Meta text', async () => {
      const warn = vi.mocked(console.warn);
      await gateway(answering(() => graphError(132018))).send(MESSAGE, AbortSignal.timeout(1000));
      await gateway(answering(() => graphError(131056, 429))).send(MESSAGE, AbortSignal.timeout(1000));
      const lines = parseLogLines(warn.mock.calls);
      expect(lines[0]).toMatchObject({ event: 'wa.param_format', kind: 'customer_enquiry_ack_v1', reason: 'wa_132018', code: 400 });
      expect(lines[1]).toMatchObject({ event: 'wa.failed', reason: 'wa_131056', code: 429 });
      const output = warn.mock.calls.map((c) => String(c[0])).join('');
      for (const secret of ['919000000001', TOKEN, 'Ravi', 'OAuthException']) expect(output).not.toContain(secret);
    });
  });

  describe('abort, timeout and network failure', () => {
    it('checks signal.aborted before any network call', async () => {
      const fetchMock = answering(() => ok());
      const controller = new AbortController();
      controller.abort();
      const outcome = await gateway(fetchMock).send(MESSAGE, controller.signal);
      expect(outcome).toEqual({ state: 'failed', errorCode: 'aborted', retryable: false, at: FIXED.toISOString() });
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

    it('times out, aborts the fetch and does not retry (the message may already be sent)', async () => {
      let seen: AbortSignal | undefined;
      const hanging = vi.fn<typeof fetch>((_url, init) => {
        seen = init?.signal ?? undefined;
        return new Promise<Response>(() => undefined);
      });
      const outcome = await gateway(hanging, 20).send(MESSAGE, new AbortController().signal);
      expect(outcome).toEqual({ state: 'failed', errorCode: 'timeout', retryable: false, at: FIXED.toISOString() });
      expect(seen?.aborted).toBe(true);
    });

    it('uses the 7 s Stage 1 deadline by default', async () => {
      vi.useFakeTimers();
      try {
        const hanging = vi.fn<typeof fetch>(() => new Promise<Response>(() => undefined));
        const pending = gateway(hanging).send(MESSAGE, new AbortController().signal);
        await vi.advanceTimersByTimeAsync(6999);
        let settled = false;
        void pending.then(() => (settled = true));
        await vi.advanceTimersByTimeAsync(0);
        expect(settled).toBe(false);
        await vi.advanceTimersByTimeAsync(1);
        expect(await pending).toMatchObject({ errorCode: 'timeout' });
      } finally {
        vi.useRealTimers();
      }
    });

    it('maps a network error to failed("network"), not retryable, and never throws', async () => {
      const outcome = await gateway(vi.fn<typeof fetch>(async () => Promise.reject(new TypeError('fetch failed')))).send(MESSAGE, AbortSignal.timeout(1000));
      expect(outcome).toEqual({ state: 'failed', errorCode: 'network', retryable: false, at: FIXED.toISOString() });
    });

    it('survives a fetch that throws synchronously', async () => {
      const throwing = vi.fn<typeof fetch>(() => {
        throw new Error('boom');
      });
      expect(await gateway(throwing).send(MESSAGE, AbortSignal.timeout(1000))).toMatchObject({ state: 'failed', errorCode: 'network' });
    });
  });
});
