import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ConsoleWhatsAppGateway } from '@/lib/adapters/console/whatsapp-gateway';
import type { E164 } from '@/lib/phone';
import type { WhatsAppMessage } from '@/lib/ports/notification-gateway';
import { parseLogLines } from '../unit/helpers/fakes';
import { describeNotificationGateway } from './notification-gateway.contract';

// Keep the logger's JSON lines out of the test output; the dedicated tests below assert on them.
beforeEach(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(() => vi.restoreAllMocks());

describeNotificationGateway('ConsoleWhatsAppGateway', () => new ConsoleWhatsAppGateway());

describe('ConsoleWhatsAppGateway', () => {
  let warn: ReturnType<typeof vi.spyOn>;
  let log: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    log = vi.spyOn(console, 'log').mockImplementation(() => undefined);
  });
  afterEach(() => vi.restoreAllMocks());

  const message: WhatsAppMessage = {
    channel: 'whatsapp',
    toE164: '+919000000001' as E164,
    template: 'admin_new_enquiry_alert',
    params: [
      { type: 'text', text: 'Ravi Kumar' },
      { type: 'text', text: '+91 9000000001' },
      { type: 'text', text: 'Affidavit' },
      { type: 'text', text: 'Location: Adilabad' },
    ],
    idempotencyKey: 'TEN-261218-ABCDE:admin_new_enquiry_alert',
  };

  it('accepts, and logs one redacted event with the template name only', async () => {
    const outcome = await new ConsoleWhatsAppGateway().send(message, AbortSignal.timeout(1000));
    expect(outcome.state).toBe('accepted');

    expect(warn).toHaveBeenCalledTimes(1);
    expect(log).not.toHaveBeenCalled();
    expect(parseLogLines(warn.mock.calls)[0]).toEqual({
      event: 'wa.console',
      channel: 'whatsapp',
      kind: 'admin_new_enquiry_alert',
      state: 'accepted',
      reason: 'dev_console',
    });
  });

  it('never writes the recipient number or the template parameters to the log', async () => {
    await new ConsoleWhatsAppGateway().send(message, AbortSignal.timeout(1000));
    const output = String(warn.mock.calls[0]?.[0]);
    for (const secret of ['9000000001', 'Ravi Kumar', 'Adilabad']) expect(output).not.toContain(secret);
  });

  it('logs nothing and returns failed("aborted") for an aborted signal', async () => {
    const controller = new AbortController();
    controller.abort();
    const outcome = await new ConsoleWhatsAppGateway().send(message, controller.signal);
    expect(outcome).toMatchObject({ state: 'failed', errorCode: 'aborted', retryable: false });
    expect(warn).not.toHaveBeenCalled();
  });
});
