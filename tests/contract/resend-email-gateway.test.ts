import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ResendEmailGateway, type EmailPayload, type EmailSendResult, type EmailSender } from '@/lib/adapters/resend/email-gateway';
import { buildEnquiryRecord } from '@/lib/domain/enquiry/record';
import { newEnquiryRef } from '@/lib/domain/enquiry/reference';
import type { EmailMessage } from '@/lib/ports/notification-gateway';
import { parsed } from '../unit/helpers/enquiry-fixtures';
import { parseLogLines } from '../unit/helpers/fakes';
import { describeNotificationGateway } from './notification-gateway.contract';

const FIXED = new Date('2026-12-18T05:00:00.000Z');
const FROM = 'Telangana e-Notary <noreply@mail.example.com>';
const REPLY_TO = 'support@example.com';

interface Call {
  payload: EmailPayload;
  idempotencyKey: string;
  signal: AbortSignal;
}

function fakeSender(result: EmailSendResult | (() => Promise<EmailSendResult>) = { ok: true, id: 'email-id-1' }) {
  const calls: Call[] = [];
  const sender: EmailSender = async (payload, request) => {
    calls.push({ payload, ...request });
    return typeof result === 'function' ? result() : result;
  };
  return { sender, calls };
}

const gatewayWith = (sender: EmailSender, timeoutMs?: number) => new ResendEmailGateway({ sender, from: FROM, replyTo: REPLY_TO, timeoutMs, now: () => FIXED });

const record = buildEnquiryRecord(
  parsed('affidavit', undefined, (p) => {
    (p.contact as Record<string, unknown>).email = 'customer@example.com';
  }),
  { ref: newEnquiryRef(FIXED), now: FIXED, noticeTextSha256: 'c'.repeat(64), turnstile: 'verified' },
);

const adminMessage = (overrides: Partial<Extract<EmailMessage, { template: 'admin-enquiry' }>> = {}): EmailMessage => ({
  channel: 'email',
  to: ['admin1@example.com', 'admin2@example.com'],
  bcc: ['archive@example.com'],
  idempotencyKey: `${record.ref}:admin-enquiry`,
  template: 'admin-enquiry',
  data: { record },
  ...overrides,
});
const customerMessage: EmailMessage = {
  channel: 'email',
  to: ['customer@example.com'],
  idempotencyKey: `${record.ref}:customer-ack`,
  template: 'customer-ack',
  data: { ref: record.ref, service: 'affidavit', serviceLabel: 'Affidavit', firstName: 'Asha', preferredLanguage: 'en' },
};
const waReplyMessage: EmailMessage = {
  channel: 'email',
  to: ['admin1@example.com'],
  idempotencyKey: 'wa-reply-1',
  template: 'admin-wa-reply',
  data: { from: '+919000000002', text: 'Please call me\n\nafter 5 pm' },
};

beforeEach(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(() => vi.restoreAllMocks());

describeNotificationGateway('ResendEmailGateway (fake sender)', () => gatewayWith(fakeSender().sender));

describe('ResendEmailGateway', () => {
  it('sends the admin alert to every admin address with the archive BCC and the customer as Reply-To', async () => {
    const { sender, calls } = fakeSender();
    const outcome = await gatewayWith(sender).send(adminMessage(), AbortSignal.timeout(5000));

    expect(outcome).toEqual({ state: 'accepted', providerMessageId: 'email-id-1', at: FIXED.toISOString() });
    expect(calls).toHaveLength(1);
    const { payload, idempotencyKey } = calls[0] as Call;
    expect(payload.from).toBe(FROM);
    expect(payload.to).toEqual(['admin1@example.com', 'admin2@example.com']);
    expect(payload.bcc).toEqual(['archive@example.com']);
    expect(payload.replyTo).toBe('customer@example.com');
    expect(payload.subject).toBe(`[${record.ref}] New Affidavit request \u00B7 Adilabad`);
    expect(payload.subject).not.toContain('Asha'); // no customer name in the subject
    expect(payload.html).toContain(record.ref);
    expect(payload.text).toContain(record.ref);
    expect(idempotencyKey).toBe(`${record.ref}:admin-enquiry`);
  });

  it('omits bcc when none is configured, and omits Reply-To when the customer gave no email', async () => {
    const { sender, calls } = fakeSender();
    const noEmail = buildEnquiryRecord(parsed('affidavit'), { ref: newEnquiryRef(FIXED), now: FIXED, noticeTextSha256: 'c'.repeat(64), turnstile: 'verified' });
    await gatewayWith(sender).send(adminMessage({ bcc: undefined, data: { record: noEmail } }), AbortSignal.timeout(5000));
    await gatewayWith(sender).send(adminMessage({ bcc: [] }), AbortSignal.timeout(5000));
    expect(calls[0]?.payload).not.toHaveProperty('bcc');
    expect(calls[0]?.payload).not.toHaveProperty('replyTo');
    expect(calls[1]?.payload).not.toHaveProperty('bcc');
  });

  it('sends the customer ack to the customer only, with EMAIL_REPLY_TO, even if a bcc is smuggled in', async () => {
    const { sender, calls } = fakeSender();
    const smuggled = { ...customerMessage, bcc: ['archive@example.com'] } as EmailMessage;
    await gatewayWith(sender).send(smuggled, AbortSignal.timeout(5000));
    const { payload, idempotencyKey } = calls[0] as Call;
    expect(payload.to).toEqual(['customer@example.com']);
    expect(payload).not.toHaveProperty('bcc');
    expect(payload.replyTo).toBe(REPLY_TO);
    expect(payload.subject).toBe(`We received your request ${record.ref} \u00B7 Telangana e-Notary`);
    expect(payload.text).toContain('Asha');
    expect(idempotencyKey).toBe(`${record.ref}:customer-ack`);
  });

  it('sends admin-wa-reply as plain text only, with no html, no bcc and no number in the subject', async () => {
    const { sender, calls } = fakeSender();
    const outcome = await gatewayWith(sender).send({ ...waReplyMessage, bcc: ['archive@example.com'] } as EmailMessage, AbortSignal.timeout(5000));
    expect(outcome.state).toBe('accepted');
    const { payload, idempotencyKey } = calls[0] as Call;
    expect(payload).not.toHaveProperty('html');
    expect(payload).not.toHaveProperty('bcc');
    expect(payload.subject).toBe('WhatsApp reply received');
    expect(payload.text).toBe('From: +91 90000 00002\n\nPlease call me\n\nafter 5 pm\n');
    expect(idempotencyKey).toBe('wa-reply-1');
  });

  it('strips control and bidi characters from a forwarded reply and caps its length', async () => {
    const { sender, calls } = fakeSender();
    const message: EmailMessage = { ...waReplyMessage, data: { from: '+919000000002', text: `hi\u0000\u202Etxt\u200B${'x'.repeat(5000)}` } };
    await gatewayWith(sender).send(message, AbortSignal.timeout(5000));
    const text = calls[0]?.payload.text ?? '';
    expect(text).not.toMatch(/[\u0000\u202E\u200B]/);
    expect(text.length).toBeLessThan(2100);
  });

  it('does not load the React Email templates for admin-wa-reply', async () => {
    vi.resetModules();
    const loaded: string[] = [];
    vi.doMock('@/emails/admin-enquiry', () => {
      loaded.push('admin-enquiry');
      return {};
    });
    vi.doMock('@/emails/customer-ack', () => {
      loaded.push('customer-ack');
      return {};
    });
    try {
      const { ResendEmailGateway: Fresh } = await import('@/lib/adapters/resend/email-gateway');
      const { sender } = fakeSender();
      const outcome = await new Fresh({ sender, from: FROM, replyTo: REPLY_TO }).send(waReplyMessage, AbortSignal.timeout(5000));
      expect(outcome.state).toBe('accepted');
      expect(loaded).toEqual([]);
    } finally {
      vi.doUnmock('@/emails/admin-enquiry');
      vi.doUnmock('@/emails/customer-ack');
      vi.resetModules();
    }
  });

  describe('abort and timeout', () => {
    it('checks signal.aborted before rendering or sending', async () => {
      const { sender, calls } = fakeSender();
      const controller = new AbortController();
      controller.abort();
      for (const message of [adminMessage(), customerMessage, waReplyMessage]) {
        expect(await gatewayWith(sender).send(message, controller.signal)).toEqual({ state: 'failed', errorCode: 'aborted', retryable: false, at: FIXED.toISOString() });
      }
      expect(calls).toHaveLength(0);
    });

    it('returns failed("aborted") when the caller aborts during the send, and aborts the sender', async () => {
      let seen: AbortSignal | undefined;
      const sender: EmailSender = (_payload, { signal }) => {
        seen = signal;
        return new Promise<EmailSendResult>(() => undefined);
      };
      const controller = new AbortController();
      const pending = gatewayWith(sender).send(waReplyMessage, controller.signal);
      await vi.waitFor(() => expect(seen).toBeDefined());
      controller.abort();
      expect(await pending).toMatchObject({ state: 'failed', errorCode: 'aborted', retryable: false });
      expect(seen?.aborted).toBe(true);
    });

    it('times out a sender that never answers, even if it ignores its signal', async () => {
      const sender: EmailSender = () => new Promise<EmailSendResult>(() => undefined);
      const outcome = await gatewayWith(sender, 25).send(waReplyMessage, new AbortController().signal);
      expect(outcome).toEqual({ state: 'failed', errorCode: 'timeout', retryable: true, at: FIXED.toISOString() });
    });

    it('uses the 7 s deadline by default', async () => {
      vi.useFakeTimers();
      try {
        const sender: EmailSender = () => new Promise<EmailSendResult>(() => undefined);
        const pending = gatewayWith(sender).send(waReplyMessage, new AbortController().signal);
        let settled = false;
        void pending.then(() => (settled = true));
        await vi.advanceTimersByTimeAsync(6999);
        expect(settled).toBe(false);
        await vi.advanceTimersByTimeAsync(1);
        expect(await pending).toMatchObject({ errorCode: 'timeout' });
      } finally {
        vi.useRealTimers();
      }
    });
  });

  describe('error mapping', () => {
    const failWith = (name: string, statusCode: number | null) => gatewayWith(fakeSender({ ok: false, name, statusCode }).sender).send(waReplyMessage, AbortSignal.timeout(5000));

    it.each([
      ['validation_error', 422, false],
      ['invalid_api_key', 403, false],
      ['restricted_api_key', 401, false],
      ['invalid_idempotent_request', 400, false],
      ['daily_quota_exceeded', 429, false],
      ['monthly_quota_exceeded', 429, false],
      ['rate_limit_exceeded', 429, true],
      ['concurrent_idempotent_requests', 409, true],
      ['internal_server_error', 500, true],
      ['application_error', null, true],
      ['api_error', 503, true],
    ])('%s (HTTP %s) is retryable: %s', async (name, status, retryable) => {
      expect(await failWith(name, status)).toEqual({ state: 'failed', errorCode: `resend_${name}`, retryable, at: FIXED.toISOString() });
    });

    it('sanitises an unexpected error name', async () => {
      expect(await failWith('Bad Name!<script>', 500)).toMatchObject({ errorCode: 'resend_badnamescript' });
      expect(await failWith('!!!', 500)).toMatchObject({ errorCode: 'resend_error' });
    });

    it('converts a throwing sender into failed("exception") without leaking its message', async () => {
      const sender: EmailSender = async () => {
        throw new Error('socket hang up for customer@example.com');
      };
      const outcome = await gatewayWith(sender).send(customerMessage, AbortSignal.timeout(5000));
      expect(outcome).toEqual({ state: 'failed', errorCode: 'exception', retryable: false, at: FIXED.toISOString() });
      expect(vi.mocked(console.warn).mock.calls.map((c) => String(c[0])).join('')).not.toContain('customer@example.com');
    });

    it('converts a template that fails to render into failed("render_error")', async () => {
      // A record that cannot be rendered (a malformed message that got past the types).
      const bad = { ...adminMessage(), data: { record: null } } as unknown as EmailMessage;
      const outcome = await gatewayWith(fakeSender().sender).send(bad, AbortSignal.timeout(5000));
      expect(outcome).toMatchObject({ state: 'failed', errorCode: 'render_error', retryable: false });
    });
    it('logs the template, code and reason only on failure', async () => {
      await failWith('rate_limit_exceeded', 429);
      expect(parseLogLines(vi.mocked(console.warn).mock.calls)[0]).toEqual({
        event: 'email.failed',
        channel: 'email',
        kind: 'admin-wa-reply',
        reason: 'resend_rate_limit_exceeded',
        code: 429,
      });
    });
  });
});
