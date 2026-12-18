import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ConsoleEmailGateway } from '@/lib/adapters/console/email-gateway';
import { buildEnquiryRecord } from '@/lib/domain/enquiry/record';
import { newEnquiryRef } from '@/lib/domain/enquiry/reference';
import type { EmailMessage } from '@/lib/ports/notification-gateway';
import { parsed } from '../unit/helpers/enquiry-fixtures';
import { parseLogLines } from '../unit/helpers/fakes';
import { describeNotificationGateway } from './notification-gateway.contract';

// Keep the logger's JSON lines out of the test output; the dedicated tests below assert on them.
beforeEach(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(() => vi.restoreAllMocks());

describeNotificationGateway('ConsoleEmailGateway', () => new ConsoleEmailGateway());

describe('ConsoleEmailGateway', () => {
  let warn: ReturnType<typeof vi.spyOn>;
  let error: ReturnType<typeof vi.spyOn>;
  let log: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    log = vi.spyOn(console, 'log').mockImplementation(() => undefined);
  });
  afterEach(() => vi.restoreAllMocks());

  const now = new Date('2026-12-18T05:00:00.000Z');
  const record = buildEnquiryRecord(parsed('affidavit'), { ref: newEnquiryRef(now), now, noticeTextSha256: 'd'.repeat(64), turnstile: 'verified' });
  const adminMessage: EmailMessage = {
    channel: 'email',
    to: ['owner@example.com'],
    bcc: ['ledger@example.com'],
    idempotencyKey: `${record.ref}:admin-enquiry`,
    template: 'admin-enquiry',
    data: { record },
  };

  it('accepts, and logs one redacted event with the template and ref only', async () => {
    const outcome = await new ConsoleEmailGateway().send(adminMessage, AbortSignal.timeout(1000));
    expect(outcome.state).toBe('accepted');

    expect(warn).toHaveBeenCalledTimes(1);
    expect(log).not.toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
    const [line] = parseLogLines(warn.mock.calls);
    expect(line).toEqual({ event: 'email.console', channel: 'email', kind: 'admin-enquiry', ref: record.ref, state: 'accepted', reason: 'dev_console' });
  });

  it('never writes recipients, the customer name, the phone number or the email to the log', async () => {
    await new ConsoleEmailGateway().send(adminMessage, AbortSignal.timeout(1000));
    const output = String(warn.mock.calls[0]?.[0]);
    for (const secret of ['owner@example.com', 'ledger@example.com', record.customer.fullName, record.customer.phoneE164, 'Asha']) {
      expect(output).not.toContain(secret);
    }
  });

  it('logs nothing from an admin-wa-reply message (sender and text are PII)', async () => {
    const reply: EmailMessage = {
      channel: 'email',
      to: ['owner@example.com'],
      idempotencyKey: 'wa-reply-1',
      template: 'admin-wa-reply',
      data: { from: '+919000000002', text: 'please call me' },
    };
    await new ConsoleEmailGateway().send(reply, AbortSignal.timeout(1000));
    const output = String(warn.mock.calls[0]?.[0]);
    expect(output).not.toContain('9000000002');
    expect(output).not.toContain('please call me');
    expect(parseLogLines(warn.mock.calls)[0]).not.toHaveProperty('ref');
  });

  it('logs nothing and returns failed("aborted") for an aborted signal', async () => {
    const controller = new AbortController();
    controller.abort();
    const outcome = await new ConsoleEmailGateway().send(adminMessage, controller.signal);
    expect(outcome).toMatchObject({ state: 'failed', errorCode: 'aborted', retryable: false });
    expect(warn).not.toHaveBeenCalled();
  });
});
