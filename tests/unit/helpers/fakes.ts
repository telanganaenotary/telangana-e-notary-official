import type { EnquiryRecord } from '@/lib/domain/enquiry/record';
import type { DispatchConfig, DispatchDeps } from '@/lib/domain/enquiry/dispatch';
import type { EnquiryRef } from '@/lib/domain/enquiry/reference';
import type { E164 } from '@/lib/phone';
import type { CaptchaResult, CaptchaVerifier } from '@/lib/ports/captcha-verifier';
import type { DeliveryReport, EnquiryRepository, RepoError } from '@/lib/ports/enquiry-repository';
import type { KeyValueStore } from '@/lib/ports/key-value-store';
import type { DeliveryOutcome, EmailMessage, NotificationGateway, WhatsAppMessage } from '@/lib/ports/notification-gateway';
import type { RateDecision, RateLimiter, RatePolicy } from '@/lib/ports/rate-limiter';
import type { Result } from '@/lib/result';

export const FIXED_NOW = new Date('2026-12-18T05:00:00.000Z');
const AT = FIXED_NOW.toISOString();

export const accepted = (id = 'msg-1'): DeliveryOutcome => ({ state: 'accepted', providerMessageId: id, at: AT });
export const failedOutcome = (errorCode: string, retryable = false): DeliveryOutcome => ({ state: 'failed', errorCode, retryable, at: AT });

type Script<M> = (message: M, signal: AbortSignal, call: number) => Promise<DeliveryOutcome> | DeliveryOutcome;

/** A gateway that records every message and answers from a script (default: accepted). */
export class FakeGateway<C extends 'email' | 'whatsapp', M extends EmailMessage | WhatsAppMessage> implements NotificationGateway<C> {
  readonly sent: M[] = [];
  constructor(
    readonly channel: C,
    public script: Script<M> = () => accepted(),
  ) {}
  async send(message: Extract<EmailMessage | WhatsAppMessage, { channel: C }>, signal: AbortSignal): Promise<DeliveryOutcome> {
    this.sent.push(message as unknown as M);
    return this.script(message as unknown as M, signal, this.sent.length);
  }
}

export const fakeEmail = (script?: Script<EmailMessage>) => new FakeGateway<'email', EmailMessage>('email', script);
export const fakeWhatsApp = (script?: Script<WhatsAppMessage>) => new FakeGateway<'whatsapp', WhatsAppMessage>('whatsapp', script);

export class FakeRepo implements EnquiryRepository {
  readonly created: EnquiryRecord[] = [];
  readonly updates: { ref: EnquiryRef; report: DeliveryReport }[] = [];
  createResult: () => Promise<Result<{ id: string; durable: boolean }, RepoError>> = async () => ({
    ok: true,
    value: { id: 'x', durable: false },
  });
  updateResult: () => Promise<Result<void, RepoError>> = async () => ({ ok: true, value: undefined });

  async create(record: EnquiryRecord) {
    this.created.push(record);
    return this.createResult();
  }
  async updateDelivery(ref: EnquiryRef, report: DeliveryReport) {
    this.updates.push({ ref, report });
    return this.updateResult();
  }
}

export class FakeKv implements KeyValueStore {
  readonly data = new Map<string, string>();
  readonly counters = new Map<string, number>();
  readonly ttls = new Map<string, number>();
  failGet = false;
  degradeSet = false;
  degradeIncr = false;
  /** Force `incr` to return this value (for cap tests). */
  forceIncr: number | undefined;

  async setIfAbsent(key: string, value: string, ttlS?: number): Promise<boolean | 'degraded'> {
    if (this.degradeSet) return 'degraded';
    if (this.data.has(key)) return false;
    this.data.set(key, value);
    if (ttlS !== undefined) this.ttls.set(key, ttlS);
    return true;
  }
  async get(key: string): Promise<string | null> {
    if (this.failGet) throw new Error('store down');
    return this.data.get(key) ?? null;
  }
  async incr(key: string, ttlS: number): Promise<number | 'degraded'> {
    if (this.degradeIncr) return 'degraded';
    const next = this.forceIncr ?? (this.counters.get(key) ?? 0) + 1;
    this.counters.set(key, next);
    if (ttlS !== undefined) this.ttls.set(key, ttlS);
    return next;
  }
}

export class FakeLimiter implements RateLimiter {
  readonly calls: { key: string; policy: RatePolicy }[] = [];
  /** Decide per call. Default: allowed. */
  decide: (key: string, policy: RatePolicy) => RateDecision | Promise<RateDecision> = () => ({ allowed: true, retryAfterS: 0, degraded: false });
  async check(key: string, policy: RatePolicy): Promise<RateDecision> {
    this.calls.push({ key, policy });
    return this.decide(key, policy);
  }
}

export class FakeCaptcha implements CaptchaVerifier {
  result: CaptchaResult | 'throw' = 'verified';
  readonly calls: { token: string; action: string; remoteIpHash: string }[] = [];
  async verify(token: string, ctx: { action: string; remoteIpHash: string }): Promise<CaptchaResult> {
    this.calls.push({ token, ...ctx });
    if (this.result === 'throw') throw new Error('network');
    return this.result;
  }
}

export const baseConfig = (patch: Partial<DispatchConfig> = {}): DispatchConfig => ({
  adminEmails: ['admin@example.com'],
  archiveEmail: 'archive@example.com',
  adminWhatsAppRecipient: '+919000000001' as E164,
  adminDailyCap: 300,
  customerWhatsApp: { enabled: true, countries: ['IN'], dailyCap: 100 },
  ...patch,
});

export interface Harness {
  repo: FakeRepo;
  email: ReturnType<typeof fakeEmail>;
  whatsapp: ReturnType<typeof fakeWhatsApp>;
  kv: FakeKv;
  sleeps: number[];
  deps: DispatchDeps;
}

export function harness(config: Partial<DispatchConfig> = {}, overrides: Partial<DispatchDeps> = {}): Harness {
  const repo = new FakeRepo();
  const email = fakeEmail();
  const whatsapp = fakeWhatsApp();
  const kv = new FakeKv();
  const sleeps: number[] = [];
  const deps: DispatchDeps = {
    repo,
    email,
    whatsapp,
    kv,
    hmac: (value) => `h:${value}`,
    isAcceptedPhoneType: () => true,
    now: () => FIXED_NOW,
    config: baseConfig(config),
    sleep: async (ms) => {
      sleeps.push(ms);
    },
    ...overrides,
  };
  return { repo, email, whatsapp, kv, sleeps, deps };
}

/** Lines written through console.warn / console.error by the logger, parsed. */
export function parseLogLines(calls: unknown[][]): Record<string, unknown>[] {
  return calls.map((c) => JSON.parse(String(c[0])) as Record<string, unknown>);
}
