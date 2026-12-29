import type { RatePolicy } from "@/lib/ports/rate-limiter";
import type { SkipReason } from "@/lib/ports/notification-gateway";
import type { AnyEnquiryRequest } from "./schema";

// Anti-abuse predicates and policies for POST /api/enquiry (docs/04 A4, A8.4). Pure functions:
// hashing and the clock are passed in, so this file imports nothing server-only.
//
// `isAcceptedPhoneType` (libphonenumber-js/max) is deliberately NOT here: it lives in
// src/lib/phone-type.ts (server only) and reaches the pipeline as an injected dependency, so this
// module can never drag the large phone metadata into a client bundle.

export { turnstileAction } from "./turnstile-action";

// ---------------------------------------------------------------------------------------------
// Bot traps (docs/04 A4.1)
// ---------------------------------------------------------------------------------------------

/** A person needs more than this to fill any of the forms. */
export const MIN_ELAPSED_MS = 2500;

/** The hidden "website" field. Anything but an empty string means a bot filled it in. */
export function isHoneypotFilled(hp: unknown): boolean {
  return typeof hp === "string" && hp.length > 0;
}

/** Honeypot filled, or the form was submitted faster than a person can. */
export function isBot(hp: string, elapsedMs: number): boolean {
  return isHoneypotFilled(hp) || elapsedMs < MIN_ELAPSED_MS;
}

/** `Origin` must be exactly one of the allowed origins. A missing header is refused. */
export function isAllowedOrigin(origin: string | null | undefined, allowed: readonly string[]): boolean {
  return typeof origin === "string" && origin.length > 0 && allowed.includes(origin);
}

/** First value of `x-forwarded-for`, which Vercel sets. Null when absent or implausibly long. */
export function clientIp(forwardedFor: string | null | undefined): string | null {
  const first = forwardedFor?.split(",")[0]?.trim();
  return first && first.length <= 64 ? first : null;
}

// ---------------------------------------------------------------------------------------------
// Rate limits (docs/04 A4.3)
// ---------------------------------------------------------------------------------------------

const MIN = 60;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

export const RATE_POLICIES = {
  ipShort: { id: "ip-10m", limit: 5, windowS: 10 * MIN },
  ipDay: { id: "ip-24h", limit: 20, windowS: DAY },
  phone: { id: "phone-24h", limit: 3, windowS: DAY },
  email: { id: "email-24h", limit: 3, windowS: DAY },
  global: { id: "global-1h", limit: 300, windowS: HOUR },
  ipOutage: { id: "ip-outage-1h", limit: 2, windowS: HOUR },
} as const satisfies Record<string, RatePolicy>;

export interface RateCheck {
  readonly key: string;
  readonly policy: RatePolicy;
}

export interface RateCheckInput {
  /** HMAC of the client IP, or null when the request carried no IP (local development). */
  readonly ipHash: string | null;
  readonly phoneHash: string;
  readonly emailHash: string | null;
  /** The bot check could not be reached: the tighter outage policy applies as well. */
  readonly captchaOutage: boolean;
}

/** Every rate limit that applies to one request. The pipeline runs them in one parallel batch. */
export function rateChecks(input: RateCheckInput): readonly RateCheck[] {
  const checks: RateCheck[] = [];
  if (input.ipHash !== null) {
    checks.push(
      { key: `rl:ip:${input.ipHash}`, policy: RATE_POLICIES.ipShort },
      { key: `rl:ip:${input.ipHash}`, policy: RATE_POLICIES.ipDay },
    );
    if (input.captchaOutage) checks.push({ key: `rl:ip:outage:${input.ipHash}`, policy: RATE_POLICIES.ipOutage });
  }
  checks.push({ key: `rl:ph:${input.phoneHash}`, policy: RATE_POLICIES.phone });
  if (input.emailHash !== null) checks.push({ key: `rl:em:${input.emailHash}`, policy: RATE_POLICIES.email });
  checks.push({ key: "rl:global", policy: RATE_POLICIES.global });
  return checks;
}

// ---------------------------------------------------------------------------------------------
// Dedup and idempotency (docs/04 A4.4)
// ---------------------------------------------------------------------------------------------

export const IDEMPOTENCY_TTL_S = 24 * HOUR;
export const DEDUP_TTL_S = 5 * MIN;

export const idempotencyKey = (uuid: string): string => `idem:${uuid}`;
export const dedupKey = (hmacOfParts: string): string => `dd:${hmacOfParts}`;

export interface DedupHashers {
  readonly sha256: (value: string) => string;
  readonly canonicalJson: (value: unknown) => string;
}

/**
 * The text that is HMACed into the dedup key: phone, service and a digest of the canonical details.
 * The same person sending the same request twice produces the same text. The submission metadata
 * (idempotency key, timing, token) is not part of it.
 */
export function dedupKeyParts(request: AnyEnquiryRequest, hashers: DedupHashers): string {
  return [request.contact.phone.e164, request.service, hashers.sha256(hashers.canonicalJson(request.details))].join("|");
}

// ---------------------------------------------------------------------------------------------
// Customer WhatsApp cost protection (docs/04 A8.4)
// ---------------------------------------------------------------------------------------------

export interface CustomerWhatsAppFacts {
  /** WHATSAPP_CUSTOMER_ENABLED. */
  readonly enabled: boolean;
  /** The HTTP status the enquiry is answered with. Only 200 qualifies. */
  readonly httpStatus: number;
  /** `consent.whatsappUpdates`. */
  readonly whatsappOptIn: boolean;
  readonly turnstile: "verified" | "unverified_outage" | "test";
  readonly duplicate: boolean;
  /** Result of `isAcceptedPhoneType` (MOBILE, or FIXED_LINE_OR_MOBILE outside India). */
  readonly phoneTypeAccepted: boolean;
  readonly country: string;
  /** WHATSAPP_CUSTOMER_COUNTRIES. */
  readonly allowedCountries: readonly string[];
  /** `wa:optout:{hmac}` exists. */
  readonly optedOut: boolean;
  /** `SET NX wa:cust:ph:{hmac} EX 86400` succeeded: no message to this number in the last 24 h. */
  readonly firstInWindow: boolean;
  /** `INCR wa:cust:day:{IST date}` result. */
  readonly dailyCount: number;
  /** WHATSAPP_DAILY_CAP_CUSTOMER. */
  readonly dailyCap: number;
}

/**
 * The first reason a customer WhatsApp must NOT be sent, or null when every condition holds. The
 * order is cheapest first, so the dispatcher can call this with the store-derived facts still at
 * their neutral values (`optedOut: false`, `firstInWindow: true`, `dailyCount: 0`) and only touch
 * the store when nothing else already rules the message out.
 */
export function customerWhatsAppSkipReason(facts: CustomerWhatsAppFacts): SkipReason | null {
  if (!facts.enabled) return "disabled";
  if (facts.httpStatus !== 200 || facts.duplicate) return "request_not_accepted";
  if (!facts.whatsappOptIn) return "no_opt_in";
  if (facts.turnstile !== "verified") return "turnstile_not_verified";
  if (!facts.allowedCountries.includes(facts.country)) return "country_not_allowed";
  if (!facts.phoneTypeAccepted) return "phone_type";
  if (facts.optedOut) return "opted_out";
  if (!facts.firstInWindow) return "recently_messaged";
  if (facts.dailyCount > facts.dailyCap) return "daily_cap";
  return null;
}

/** docs/04 A8.4 as a yes/no. */
export const isCustomerWhatsAppEligible = (facts: CustomerWhatsAppFacts): boolean =>
  customerWhatsAppSkipReason(facts) === null;

/** `YYYY-MM-DD` on the Asia/Kolkata calendar, for the daily WhatsApp counters. */
export function istDay(now: Date): string {
  return new Date(now.getTime() + 330 * 60_000).toISOString().slice(0, 10);
}
