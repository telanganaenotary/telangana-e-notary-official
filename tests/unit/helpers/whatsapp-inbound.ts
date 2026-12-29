import { MemoryRedis } from '@/lib/adapters/memory/redis-lite';
import { UpstashWhatsAppDigestStore, type DigestRedisClient } from '@/lib/adapters/upstash/whatsapp-digest-store';
import type { OutboundReply, SessionRecipient } from '@/lib/domain/whatsapp/auto-responder';
import type { InboundConfig, InboundDeps } from '@/lib/domain/whatsapp/inbound-pipeline';
import type { DigestFlushJob, DigestScheduler, FlushSignatureVerifier, SessionSendResult, WhatsAppSessionSender } from '@/lib/ports/whatsapp-inbound';
import { FakeKv, fakeEmail } from './fakes';

// Test doubles for the inbound WhatsApp pipeline. No mobile number is written in these tests: senders
// use the fictional North American 555-01xx range, built at runtime.

/** A fictional +1 (202) 555-01xx number as Meta digits (11 digits, no "+"). */
export const fictionalPhone = (n: number): string => ['1', '202', '555', '01', String(n).padStart(2, '0')].join('');
/** A BSUID in Meta's documented shape. */
export const fictionalBsuid = (n: number): string => `US.${'7'.repeat(12)}${String(n).padStart(4, '0')}`;

export class FakeScheduler implements DigestScheduler {
  readonly jobs: { job: DigestFlushJob; delaySec: number }[] = [];
  result = true;
  async schedule(job: DigestFlushJob, delaySec: number): Promise<boolean> {
    this.jobs.push({ job, delaySec });
    return this.result;
  }
}

export class FakeSender implements WhatsAppSessionSender {
  readonly sent: { recipient: SessionRecipient; reply: OutboundReply }[] = [];
  script: (call: number) => SessionSendResult | Promise<SessionSendResult> = () => ({ ok: true });
  async send(recipient: SessionRecipient, reply: OutboundReply): Promise<SessionSendResult> {
    this.sent.push({ recipient, reply });
    return this.script(this.sent.length);
  }
}

export class FakeVerifier implements FlushSignatureVerifier {
  readonly calls: { signature: string | null; body: string }[] = [];
  valid = true;
  async verify(signature: string | null, body: string): Promise<boolean> {
    this.calls.push({ signature, body });
    return this.valid && signature === 'valid-signature';
  }
}

/** A Redis whose every command rejects (store outage). */
export const brokenRedis = (): DigestRedisClient =>
  new Proxy({} as DigestRedisClient, { get: () => async () => Promise.reject(new Error('connection refused')) });

export const TEST_CONFIG: InboundConfig = {
  adminEmails: ['admin@example.test'],
  digestDelaySec: 120,
  digestDailyCap: 30,
  digestSenderDailyCap: 3,
  replyCooldownSec: 300,
  responder: {
    siteOrigin: 'https://telanganaenotary.com',
    supportPhoneDisplay: undefined,
    supportEmail: 'support@telanganaenotary.com',
    office: 'Khagaznagar, Asifabad District, Telangana',
    hours: 'Monday to Saturday, 10:00 AM to 9:00 PM IST',
  },
};

export interface InboundHarness {
  redis: MemoryRedis;
  kv: FakeKv;
  email: ReturnType<typeof fakeEmail>;
  scheduler: FakeScheduler;
  sender: FakeSender;
  verifier: FakeVerifier;
  clock: { now: number };
  deps: InboundDeps & { verifier: FakeVerifier | null; senderPhone: string | undefined };
}

export function inboundHarness(options: { redis?: DigestRedisClient; config?: Partial<InboundConfig>; scheduler?: FakeScheduler | null; hmac?: (v: string) => string } = {}): InboundHarness {
  const clock = { now: Date.parse('2026-12-26T03:50:00.000Z') };
  const redis = new MemoryRedis(() => clock.now);
  const kv = new FakeKv();
  const email = fakeEmail();
  const scheduler = options.scheduler === undefined ? new FakeScheduler() : options.scheduler;
  const sender = new FakeSender();
  const verifier = new FakeVerifier();
  let batch = 0;
  const deps = {
    store: new UpstashWhatsAppDigestStore({ redis: options.redis ?? redis, batchSuffix: () => `b${++batch}` }),
    scheduler,
    sender,
    email,
    kv,
    hmac: options.hmac ?? ((value: string) => hex64(value)),
    now: () => new Date(clock.now),
    config: { ...TEST_CONFIG, ...options.config },
    verifier,
    senderPhone: undefined,
  };
  return { redis, kv, email, scheduler: scheduler ?? new FakeScheduler(), sender, verifier, clock, deps };
}

/** Deterministic 64-hex stand-in for the HMAC (tests only). */
export function hex64(value: string): string {
  let h1 = 0x811c9dc5;
  let out = '';
  for (let round = 0; round < 8; round++) {
    for (let i = 0; i < value.length; i++) h1 = Math.imul(h1 ^ value.charCodeAt(i), 0x01000193) >>> 0;
    h1 = Math.imul(h1 ^ round, 0x01000193) >>> 0;
    out += h1.toString(16).padStart(8, '0');
  }
  return out;
}

/** One Meta webhook body with the given messages and contacts. */
export function webhookBody(value: Record<string, unknown>): string {
  return JSON.stringify({ object: 'whatsapp_business_account', entry: [{ id: 'WABA', changes: [{ field: 'messages', value }] }] });
}

export const textMessage = (body: string, id: string, from: string, extra: Record<string, unknown> = {}) => ({
  id,
  from,
  timestamp: '1798256400',
  type: 'text',
  text: { body },
  ...extra,
});

export const contact = (waId: string, name: string, userId?: string) => ({ wa_id: waId, profile: { name }, ...(userId ? { user_id: userId } : {}) });
