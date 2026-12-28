import { describe, expect, it } from 'vitest';
import { buildEnquiryRecord } from '@/lib/domain/enquiry/record';
import { newEnquiryRef } from '@/lib/domain/enquiry/reference';
import type { E164 } from '@/lib/phone';
import type { Channel, DeliveryOutcome, EmailMessage, NotificationGateway, OutboundMessage, WhatsAppMessage } from '@/lib/ports/notification-gateway';
import { parsed } from '../unit/helpers/enquiry-fixtures';

type MakeGateway = () => NotificationGateway | Promise<NotificationGateway>;

const NOW = new Date('2026-12-18T05:00:00.000Z');
const STATES = ['accepted', 'failed', 'skipped'] as const;

function emailMessages(): EmailMessage[] {
  const ref = newEnquiryRef(NOW);
  const record = buildEnquiryRecord(parsed('affidavit'), { ref, now: NOW, noticeTextSha256: 'b'.repeat(64), turnstile: 'verified' });
  return [
    { channel: 'email', to: ['admin@example.com'], bcc: ['archive@example.com'], idempotencyKey: `${ref}:admin-enquiry`, template: 'admin-enquiry', data: { record } },
    {
      channel: 'email',
      to: ['customer@example.com'],
      idempotencyKey: `${ref}:customer-ack`,
      template: 'customer-ack',
      data: { ref, service: 'affidavit', serviceLabel: 'Affidavit', firstName: 'Asha', preferredLanguage: 'en' },
    },
  ];
}

function whatsAppMessages(): WhatsAppMessage[] {
  const ref = newEnquiryRef(NOW);
  return [
    {
      channel: 'whatsapp',
      toE164: '+919000000001' as E164,
      template: 'visitor_enquiry_confirmation',
      params: [
        { type: 'text', text: 'Asha' },
        { type: 'text', text: 'Affidavit' },
        { type: 'text', text: ref },
      ],
      idempotencyKey: `${ref}:visitor_enquiry_confirmation`,
    },
  ];
}

function messagesFor(channel: Channel): OutboundMessage[] {
  return channel === 'email' ? emailMessages() : whatsAppMessages();
}

/** Calls `send` with the right message type for the gateway's channel. */
function send(gateway: NotificationGateway, message: OutboundMessage, signal: AbortSignal): Promise<DeliveryOutcome> {
  // The port types `send` per channel; the suite picks messages by `gateway.channel`, so the pairing is sound.
  return (gateway as NotificationGateway<Channel>).send(message as never, signal);
}

function expectValidAt(outcome: DeliveryOutcome): void {
  expect(typeof outcome.at).toBe('string');
  const ms = Date.parse(outcome.at);
  expect(Number.isNaN(ms)).toBe(false);
  expect(new Date(ms).toISOString()).toBe(outcome.at);
}

/**
 * Port contract for NotificationGateway (docs/03 A4). Run it against every email and WhatsApp
 * adapter. The suite builds the messages for `gateway.channel` itself.
 */
export function describeNotificationGateway(name: string, makeGateway: MakeGateway): void {
  describe(`NotificationGateway contract: ${name}`, () => {
    it('exposes a channel of email or whatsapp', async () => {
      expect(['email', 'whatsapp']).toContain((await makeGateway()).channel);
    });

    it('send never throws and resolves to a DeliveryOutcome', async () => {
      const gateway = await makeGateway();
      for (const message of messagesFor(gateway.channel)) {
        const outcome = await send(gateway, message, AbortSignal.timeout(5000));
        expect(STATES).toContain(outcome.state);
      }
    });

    it('an already-aborted signal yields a failed outcome with an error code', async () => {
      const gateway = await makeGateway();
      const controller = new AbortController();
      controller.abort();
      for (const message of messagesFor(gateway.channel)) {
        const outcome = await send(gateway, message, controller.signal);
        expect(outcome.state).toBe('failed');
        if (outcome.state === 'failed') {
          expect(outcome.errorCode.length).toBeGreaterThan(0);
          expect(typeof outcome.retryable).toBe('boolean');
        }
      }
    });

    it('every outcome carries a valid ISO timestamp in `at`', async () => {
      const gateway = await makeGateway();
      const controller = new AbortController();
      controller.abort();
      for (const message of messagesFor(gateway.channel)) {
        expectValidAt(await send(gateway, message, AbortSignal.timeout(5000)));
        expectValidAt(await send(gateway, message, controller.signal));
      }
    });

    it('an accepted outcome has a provider message id, a skipped outcome has a reason', async () => {
      const gateway = await makeGateway();
      for (const message of messagesFor(gateway.channel)) {
        const outcome = await send(gateway, message, AbortSignal.timeout(5000));
        if (outcome.state === 'accepted') expect(outcome.providerMessageId.length).toBeGreaterThan(0);
        if (outcome.state === 'skipped') expect(outcome.reason.length).toBeGreaterThan(0);
      }
    });
  });
}
