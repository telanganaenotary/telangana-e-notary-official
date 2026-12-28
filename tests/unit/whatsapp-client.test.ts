import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { sendWhatsAppTemplate, type WhatsAppClientConfig } from '@/lib/adapters/meta-whatsapp/client';
import { WA_TEMPLATES } from '@/lib/domain/whatsapp/templates';
import { parseLogLines } from './helpers/fakes';

const TOKEN = 'EAAB-secret-token';
const CONFIG: WhatsAppClientConfig = { accessToken: TOKEN, phoneNumberId: '1454136544458830', apiVersion: 'v25.0', templateLang: 'en' };
const VISITOR = { to: '+91 98765 43210', template: WA_TEMPLATES.visitorConfirmation, params: ['Ravi', 'Affidavit', 'TEN-261231-7KQ2M'] } as const;
const WAMID = 'wamid.HBgMOTE5ODc2NTQzMjEwFQIAERgSQ0E3';

const ok = (id = WAMID) => new Response(JSON.stringify({ messaging_product: 'whatsapp', messages: [{ id }] }), { status: 200 });
const graphError = (code: number, status = 400, trace = 'AbC123xyz_-') =>
  new Response(JSON.stringify({ error: { message: 'Message to 919876543210 failed', type: 'OAuthException', code, fbtrace_id: trace } }), { status });

/** A fetch mock answering from a list, one response (or thrown error) per call. */
function scripted(...answers: (Response | Error | 'hang')[]) {
  let call = 0;
  return vi.fn<typeof fetch>(async (_url, init) => {
    const answer = answers[Math.min(call++, answers.length - 1)];
    if (answer === 'hang') {
      return new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')));
      });
    }
    if (answer instanceof Error) throw answer;
    return answer as Response;
  });
}

const sleeps: number[] = [];
const sleep = async (ms: number) => {
  sleeps.push(ms);
};

let warn: ReturnType<typeof vi.spyOn>;
let error: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  sleeps.length = 0;
  warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
});
afterEach(() => vi.restoreAllMocks());
const logs = () => parseLogLines([...warn.mock.calls, ...error.mock.calls]);
const output = () => [...warn.mock.calls, ...error.mock.calls].map((c) => String(c[0])).join('\n');

describe('sendWhatsAppTemplate: request', () => {
  it('POSTs the exact endpoint, headers and payload, with the normalised recipient', async () => {
    const fetchMock = scripted(ok());
    const result = await sendWhatsAppTemplate(CONFIG, VISITOR, { fetch: fetchMock, sleep });

    expect(result).toEqual({ ok: true, messageId: WAMID });
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://graph.facebook.com/v25.0/1454136544458830/messages');
    expect(init.method).toBe('POST');
    expect(init.headers).toEqual({ Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' });
    expect(JSON.parse(init.body as string)).toEqual({
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to: '919876543210',
      type: 'template',
      template: {
        name: 'visitor_enquiry_confirmation',
        language: { code: 'en' },
        components: [{ type: 'body', parameters: [{ type: 'text', text: 'Ravi' }, { type: 'text', text: 'Affidavit' }, { type: 'text', text: 'TEN-261231-7KQ2M' }] }],
      },
    });
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });

  it('url-encodes the version and phone number id', async () => {
    const fetchMock = scripted(ok());
    await sendWhatsAppTemplate({ ...CONFIG, apiVersion: 'v1?x', phoneNumberId: '1/../2' }, VISITOR, { fetch: fetchMock });
    expect(fetchMock.mock.calls[0]?.[0]).toBe('https://graph.facebook.com/v1%3Fx/1%2F..%2F2/messages');
  });
});

describe('sendWhatsAppTemplate: skips without a network call', () => {
  it.each([
    ['no token', { ...CONFIG, accessToken: undefined }],
    ['no phone number id', { ...CONFIG, phoneNumberId: '' }],
  ])('%s: skipped not_configured', async (_label, config) => {
    const fetchMock = scripted(ok());
    expect(await sendWhatsAppTemplate(config, VISITOR, { fetch: fetchMock })).toEqual({ ok: false, skipped: true, reason: 'not_configured' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([['040 2345 6789'], ['+971 50 123 4567'], ['12345']])('invalid recipient %s: skipped invalid_recipient', async (to) => {
    const fetchMock = scripted(ok());
    expect(await sendWhatsAppTemplate(CONFIG, { ...VISITOR, to }, { fetch: fetchMock })).toEqual({ ok: false, skipped: true, reason: 'invalid_recipient' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('an already-aborted signal: aborted, no call', async () => {
    const fetchMock = scripted(ok());
    const controller = new AbortController();
    controller.abort();
    expect(await sendWhatsAppTemplate(CONFIG, VISITOR, { fetch: fetchMock, signal: controller.signal })).toEqual({ ok: false, reason: 'aborted' });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('sendWhatsAppTemplate: retry once, only for transient failures', () => {
  it.each([
    ['HTTP 429', () => graphError(130429, 429)],
    ['HTTP 500', () => new Response('<html>oops</html>', { status: 500 })],
    ['HTTP 503 with a Graph error', () => graphError(131000, 503)],
    ['a network error', () => new TypeError('fetch failed')],
  ])('retries %s once after a 400 ms backoff, then succeeds', async (_label, first) => {
    const fetchMock = scripted(first(), ok());
    const result = await sendWhatsAppTemplate(CONFIG, VISITOR, { fetch: fetchMock, sleep });
    expect(result).toEqual({ ok: true, messageId: WAMID });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(sleeps).toEqual([400]);
    expect(logs()).toContainEqual(expect.objectContaining({ event: 'wa.retry', attempt: 2 }));
    expect(logs()).toContainEqual(expect.objectContaining({ event: 'wa.sent', attempt: 2 }));
  });

  it('retries a timeout once', async () => {
    const fetchMock = scripted('hang', ok());
    const result = await sendWhatsAppTemplate(CONFIG, VISITOR, { fetch: fetchMock, sleep, attemptTimeoutMs: 20 });
    expect(result).toEqual({ ok: true, messageId: WAMID });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect((fetchMock.mock.calls[0]?.[1] as RequestInit).signal?.aborted).toBe(true);
  });

  it('gives up after the second transient failure', async () => {
    const fetchMock = scripted(graphError(131000, 503), graphError(131000, 503, 'TraceTwo'));
    const result = await sendWhatsAppTemplate(CONFIG, VISITOR, { fetch: fetchMock, sleep });
    expect(result).toEqual({ ok: false, reason: 'wa_131000', errorCode: 131000, httpStatus: 503, fbTraceId: 'TraceTwo' });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('a timeout twice gives timeout', async () => {
    const result = await sendWhatsAppTemplate(CONFIG, VISITOR, { fetch: scripted('hang'), sleep, attemptTimeoutMs: 10 });
    expect(result).toEqual({ ok: false, reason: 'timeout' });
  });

  it.each([
    [132000, 'parameter count mismatch'],
    [132001, 'template missing in this language'],
    [131047, '24-hour window'],
    [131056, 'pair rate limit (HTTP 400)'],
    [190, 'token expired'],
  ])('never retries a 4xx (%i, %s)', async (code) => {
    const fetchMock = scripted(graphError(code), ok());
    const result = await sendWhatsAppTemplate(CONFIG, VISITOR, { fetch: fetchMock, sleep });
    expect(result).toEqual({ ok: false, reason: `wa_${code}`, errorCode: code, httpStatus: 400, fbTraceId: 'AbC123xyz_-' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(sleeps).toEqual([]);
  });

  it('never retries a 2xx without a message id (it may have been sent)', async () => {
    const fetchMock = scripted(new Response(JSON.stringify({ messages: [] }), { status: 200 }), ok());
    expect(await sendWhatsAppTemplate(CONFIG, VISITOR, { fetch: fetchMock, sleep })).toEqual({ ok: false, reason: 'no_message_id', httpStatus: 200 });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('uses the real 400 ms backoff by default', async () => {
    vi.useFakeTimers();
    try {
      const fetchMock = scripted(new Response('', { status: 502 }), ok());
      const pending = sendWhatsAppTemplate(CONFIG, VISITOR, { fetch: fetchMock });
      await vi.advanceTimersByTimeAsync(399);
      expect(fetchMock).toHaveBeenCalledTimes(1);
      await vi.advanceTimersByTimeAsync(1);
      expect(await pending).toEqual({ ok: true, messageId: WAMID });
    } finally {
      vi.useRealTimers();
    }
  });

  it('uses the 8 s attempt deadline by default', async () => {
    vi.useFakeTimers();
    try {
      const fetchMock = scripted('hang', ok());
      const pending = sendWhatsAppTemplate(CONFIG, VISITOR, { fetch: fetchMock, sleep });
      await vi.advanceTimersByTimeAsync(7999);
      expect(fetchMock).toHaveBeenCalledTimes(1);
      await vi.advanceTimersByTimeAsync(1);
      expect(await pending).toEqual({ ok: true, messageId: WAMID });
    } finally {
      vi.useRealTimers();
    }
  });

  it('stops when the caller aborts during the backoff', async () => {
    const controller = new AbortController();
    const fetchMock = scripted(new Response('', { status: 503 }), ok());
    const result = await sendWhatsAppTemplate(CONFIG, VISITOR, {
      fetch: fetchMock,
      signal: controller.signal,
      sleep: async () => controller.abort(),
    });
    expect(result).toEqual({ ok: false, reason: 'aborted' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe('sendWhatsAppTemplate: never throws', () => {
  it('survives a fetch that throws synchronously', async () => {
    const throwing = vi.fn<typeof fetch>(() => {
      throw new Error('boom');
    });
    expect(await sendWhatsAppTemplate(CONFIG, VISITOR, { fetch: throwing, sleep })).toEqual({ ok: false, reason: 'network' });
  });

  it('survives a non-JSON error body', async () => {
    expect(await sendWhatsAppTemplate(CONFIG, VISITOR, { fetch: scripted(new Response('nope', { status: 404 })), sleep })).toEqual({
      ok: false,
      reason: 'http_404',
      httpStatus: 404,
    });
  });

  it('survives a hash function that throws', async () => {
    const result = await sendWhatsAppTemplate(CONFIG, VISITOR, {
      fetch: scripted(ok()),
      hashMessageId: () => {
        throw new Error('boom');
      },
    });
    expect(result).toEqual({ ok: true, messageId: WAMID });
  });
});

describe('sendWhatsAppTemplate: PII-free logging', () => {
  it('logs the template, attempt and a hashed wamid on success, never the raw wamid', async () => {
    await sendWhatsAppTemplate(CONFIG, VISITOR, { fetch: scripted(ok()), hashMessageId: () => 'Qm9vX2hhc2gtdmFsdWU' });
    expect(logs()).toEqual([
      { event: 'wa.sent', channel: 'whatsapp', kind: 'visitor_enquiry_confirmation', state: 'accepted', attempt: 1, msgHash: 'Qm9vX2hhc2gtdmFs' },
    ]);
    expect(output()).not.toContain(WAMID);
  });

  it('logs the HTTP status, Meta code and fbtrace_id on failure, never the token, number, params or Meta text', async () => {
    await sendWhatsAppTemplate(CONFIG, VISITOR, { fetch: scripted(graphError(132001)) });
    expect(logs()).toEqual([
      {
        event: 'wa.failed',
        channel: 'whatsapp',
        kind: 'visitor_enquiry_confirmation',
        state: 'failed',
        reason: 'wa_132001',
        code: 400,
        tag: 'check_template',
        traceId: 'AbC123xyz_-',
        attempt: 1,
      },
    ]);
    for (const secret of [TOKEN, '9876543210', 'Ravi', 'OAuthException', 'Message to']) expect(output()).not.toContain(secret);
  });

  it('logs wa.param_format for 132018', async () => {
    await sendWhatsAppTemplate(CONFIG, VISITOR, { fetch: scripted(graphError(132018)) });
    expect(logs()[0]).toMatchObject({ event: 'wa.param_format', reason: 'wa_132018' });
  });

  it('drops an fbtrace_id that does not look like one', async () => {
    const result = await sendWhatsAppTemplate(CONFIG, VISITOR, { fetch: scripted(graphError(132000, 400, 'has spaces and 919876543210')) });
    expect(result).not.toHaveProperty('fbTraceId');
  });
});
