import { beforeEach, describe, expect, it, vi } from 'vitest';
import { sendWhatsAppSessionMessage } from '@/lib/adapters/meta-whatsapp/client';
import { MetaWhatsAppSessionSender } from '@/lib/adapters/meta-whatsapp/session-sender';
import { buildMenu } from '@/lib/domain/whatsapp/auto-responder';
import { fictionalBsuid, fictionalPhone } from './helpers/whatsapp-inbound';

const CONFIG = { accessToken: 'token-xyz', phoneNumberId: '123456789012', apiVersion: 'v25.0' };
const PHONE = fictionalPhone(3);
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const noSleep = async () => undefined;

beforeEach(() => {
  vi.restoreAllMocks();
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

describe('sendWhatsAppSessionMessage', () => {
  it('POSTs a free-form text to the Graph API messages endpoint', async () => {
    const fetch = vi.fn(async () => json(200, { messages: [{ id: 'wamid.OK' }] }));
    const result = await sendWhatsAppSessionMessage(CONFIG, { phone: PHONE, bsuid: '' }, { kind: 'text', body: 'hello' }, { fetch });
    expect(result).toEqual({ ok: true, messageId: 'wamid.OK' });
    const [url, init] = fetch.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://graph.facebook.com/v25.0/123456789012/messages');
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer token-xyz');
    expect(JSON.parse(String(init.body))).toEqual({ messaging_product: 'whatsapp', recipient_type: 'individual', to: PHONE, type: 'text', text: { preview_url: false, body: 'hello' } });
  });

  it('addresses a BSUID-only user with `recipient` and sends the list menu', async () => {
    const fetch = vi.fn(async () => json(200, { messages: [{ id: 'wamid.L' }] }));
    await sendWhatsAppSessionMessage(CONFIG, { phone: '', bsuid: fictionalBsuid(1) }, buildMenu(), { fetch });
    const body = JSON.parse(String((fetch.mock.calls[0] as unknown as [string, RequestInit])[1].body));
    expect(body.recipient).toBe(fictionalBsuid(1));
    expect(body).not.toHaveProperty('to');
    expect(body.interactive.type).toBe('list');
  });

  it('retries once on 5xx, never on another 4xx, and never throws', async () => {
    const flaky = vi.fn().mockResolvedValueOnce(json(503, {})).mockResolvedValueOnce(json(200, { messages: [{ id: 'x' }] }));
    expect((await sendWhatsAppSessionMessage(CONFIG, { phone: PHONE, bsuid: '' }, { kind: 'text', body: 'a' }, { fetch: flaky, sleep: noSleep })).ok).toBe(true);
    expect(flaky).toHaveBeenCalledTimes(2);

    const outsideWindow = vi.fn(async () => json(400, { error: { code: 131047 } }));
    const result = await sendWhatsAppSessionMessage(CONFIG, { phone: PHONE, bsuid: '' }, { kind: 'text', body: 'a' }, { fetch: outsideWindow, sleep: noSleep });
    expect(result).toMatchObject({ ok: false, errorCode: 131047 });
    expect(outsideWindow).toHaveBeenCalledTimes(1);

    const throwing = vi.fn(async () => Promise.reject(new Error('socket hang up')));
    expect(await sendWhatsAppSessionMessage(CONFIG, { phone: PHONE, bsuid: '' }, { kind: 'text', body: 'a' }, { fetch: throwing, sleep: noSleep })).toMatchObject({ ok: false, reason: 'network' });
  });

  it('skips without credentials or a recipient, and never logs the token or the number', async () => {
    const fetch = vi.fn();
    expect(await sendWhatsAppSessionMessage({ ...CONFIG, accessToken: undefined }, { phone: PHONE, bsuid: '' }, { kind: 'text', body: 'a' }, { fetch })).toMatchObject({ skipped: true, reason: 'not_configured' });
    expect(await sendWhatsAppSessionMessage(CONFIG, { phone: '', bsuid: '' }, { kind: 'text', body: 'a' }, { fetch })).toMatchObject({ skipped: true, reason: 'invalid_recipient' });
    expect(fetch).not.toHaveBeenCalled();
    const output = vi.mocked(console.warn).mock.calls.map((c) => String(c[0])).join('');
    expect(output).not.toContain('token-xyz');
    expect(output).not.toContain(PHONE);
  });
});

describe('MetaWhatsAppSessionSender', () => {
  it('maps the client result to the port result', async () => {
    const sender = new MetaWhatsAppSessionSender({ ...CONFIG, fetch: vi.fn(async () => json(400, { error: { code: 131047 } })) });
    expect(await sender.send({ phone: PHONE, bsuid: '' }, { kind: 'text', body: 'a' })).toEqual({ ok: false, reason: 'wa_131047' });
  });
});
