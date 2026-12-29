import { logger } from "@/lib/logger";
import type { CaptchaVerifier, CaptchaResult } from "@/lib/ports/captcha-verifier";
import type { RateDecision, RateLimiter } from "@/lib/ports/rate-limiter";
import { dispatchEnquiry, type AcceptedBody, type DispatchDeps } from "./dispatch";
import { isErrorKey, type ErrorKey } from "./error-keys";
import {
  DEDUP_TTL_S,
  IDEMPOTENCY_TTL_S,
  clientIp,
  dedupKey,
  dedupKeyParts,
  idempotencyKey,
  isAllowedOrigin,
  isBot,
  isHoneypotFilled,
  rateChecks,
  turnstileAction,
} from "./guards";
import { buildEnquiryRecord } from "./record";
import { isEnquiryRef, newEnquiryRef, type EnquiryRef } from "./reference";
import { AnyEnquiryRequest, EnquiryResponse } from "./schema";
import { toSummary } from "./summary";
import { buildSummaryLines } from "./summary-lines";

// POST /api/enquiry without the framework (docs/04 A4.1, docs/01 A5). The route (T7.1) only reads
// the body with a byte limit, calls `handleEnquiry` and returns the result, running `stage2` in
// `after()`. Order of checks:
//   size / type / origin -> idempotency replay -> honeypot -> Zod + sanitise -> timing trap
//   -> Turnstile -> rate limits -> dedup -> dispatch
//
// Hashing is injected (`hmac`, `sha256`, `canonicalJson`) because src/lib/hash.ts is server-only
// and this folder is scanned by tests/unit/client-bundle-safety.test.ts.

export const MAX_BODY_BYTES = 32 * 1024;

export interface EnquiryInput {
  readonly contentType: string | null;
  /** The Content-Length header, when present. */
  readonly contentLength: number | null;
  readonly origin: string | null;
  readonly forwardedFor: string | null;
  /** The body as text. The route may pass "" together with a large `contentLength` after aborting its read. */
  readonly rawBody: string;
}

export interface EnquiryDeps extends DispatchDeps {
  /** `NEXT_PUBLIC_SITE_URL` origin, plus `http://localhost:3000` outside production. */
  readonly allowedOrigins: readonly string[];
  readonly rateLimiter: RateLimiter;
  readonly captcha: CaptchaVerifier;
  readonly sha256: (value: string) => string;
  readonly canonicalJson: (value: unknown) => string;
  /** SHA-256 of the exact short notice and consent labels rendered on the form (docs/05 A6.3). */
  readonly noticeTextSha256: string;
  /** Injectable for tests. Defaults to `newEnquiryRef`. */
  readonly newRef?: (now: Date) => EnquiryRef;
}

export type EnquiryStatus = 200 | 403 | 413 | 415 | 422 | 429 | 503;

export interface EnquiryHttpResult {
  readonly status: EnquiryStatus;
  readonly body: EnquiryResponse;
  readonly headers: Readonly<Record<string, string>>;
  /** Present only after a fresh 200. The route runs it in `after()`. It never rejects. */
  readonly stage2?: () => Promise<void>;
}

const NO_STORE = { "Cache-Control": "no-store" } as const;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const JSON_TYPE = /^application\/json\s*(?:;|$)/i;
const FORM_KEY = "_form";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function byteLength(text: string): number {
  return new TextEncoder().encode(text).length;
}

function invalidForm(key: ErrorKey): EnquiryResponse {
  return { ok: false, state: "invalid", fieldErrors: { [FORM_KEY]: [key] } };
}

/** Zod issues to `{ "contact.phone.national": ["errors.phone.invalid"] }`. Never an English sentence. */
function fieldErrorsOf(issues: readonly { path: readonly PropertyKey[]; message: string }[]): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const issue of issues) {
    const path = issue.path.map(String).join(".") || FORM_KEY;
    const message: ErrorKey = isErrorKey(issue.message) ? issue.message : "errors.field.invalid";
    const list = (out[path] ??= []);
    if (!list.includes(message)) list.push(message);
  }
  return out;
}

export async function handleEnquiry(input: EnquiryInput, deps: EnquiryDeps): Promise<EnquiryHttpResult> {
  const startedAt = deps.now().getTime();
  let service: string | undefined;

  /** One `enquiry.outcome` event per terminal state (docs/01 A6 rule 6), then the result. */
  const finish = (
    status: EnquiryStatus,
    body: EnquiryResponse,
    outcome: string,
    extra: { ref?: string; reason?: string; degraded?: boolean; headers?: Record<string, string>; stage2?: () => Promise<void> } = {},
  ): EnquiryHttpResult => {
    logger.event("enquiry.outcome", {
      ref: extra.ref,
      service,
      state: outcome,
      code: status,
      reason: extra.reason,
      degraded: extra.degraded,
      ms: deps.now().getTime() - startedAt,
    });
    return {
      status,
      body,
      headers: { ...NO_STORE, ...extra.headers },
      ...(extra.stage2 ? { stage2: extra.stage2 } : {}),
    };
  };

  // A. size, content type, origin
  if ((input.contentLength !== null && input.contentLength > MAX_BODY_BYTES) || byteLength(input.rawBody) > MAX_BODY_BYTES) {
    return finish(413, invalidForm("errors.submission.invalid"), "too_large");
  }
  if (!JSON_TYPE.test(input.contentType ?? "")) {
    return finish(415, invalidForm("errors.submission.invalid"), "unsupported_type");
  }
  if (!isAllowedOrigin(input.origin, deps.allowedOrigins)) {
    return finish(403, { ok: false, state: "forbidden" }, "forbidden", { reason: "origin" });
  }

  let raw: unknown;
  try {
    raw = JSON.parse(input.rawBody);
  } catch {
    return finish(422, invalidForm("errors.submission.invalid"), "invalid", { reason: "json" });
  }
  if (!isRecord(raw)) return finish(422, invalidForm("errors.submission.invalid"), "invalid", { reason: "shape" });
  const rawMeta = isRecord(raw.meta) ? raw.meta : undefined;
  if (typeof raw.service === "string") service = raw.service.slice(0, 40);

  // B. idempotency replay. The key is checked for UUID shape before it is used in a store key.
  const rawKey = rawMeta?.idempotencyKey;
  if (typeof rawKey === "string" && UUID.test(rawKey)) {
    const cached = await deps.kv.get(idempotencyKey(rawKey)).catch(() => null);
    if (cached !== null) {
      const replay = parseCachedAccepted(cached);
      if (replay) return finish(200, replay, "replay", { ref: replay.ref });
    }
  }

  // D (first half). Honeypot, read from the raw JSON so a bot never sees a 422 and never reaches
  // Turnstile, the rate limiter or a gateway.
  if (isHoneypotFilled(rawMeta?.hp)) {
    return finish(200, fakeAccepted(deps), "silent", { reason: "honeypot" });
  }

  // C. Zod parse + sanitise
  const parsed = AnyEnquiryRequest.safeParse(raw);
  if (!parsed.success) {
    return finish(422, { ok: false, state: "invalid", fieldErrors: fieldErrorsOf(parsed.error.issues) }, "invalid");
  }
  const request = parsed.data;
  service = request.service;

  // D (second half). Timing trap
  if (isBot(request.meta.hp, request.meta.elapsedMs)) {
    return finish(200, fakeAccepted(deps), "silent", { reason: "timing" });
  }

  // E. Turnstile
  const ipHash = clientIp(input.forwardedFor);
  const remoteIpHash = deps.hmac(ipHash ?? "unknown");
  const captcha: CaptchaResult = await deps.captcha
    .verify(request.meta.turnstileToken, { action: turnstileAction(request.service), remoteIpHash })
    .catch((): CaptchaResult => "unverified_outage");
  if (captcha === "invalid") return finish(403, { ok: false, state: "forbidden" }, "forbidden", { reason: "turnstile" });
  const turnstile = captcha; // "verified" | "unverified_outage" | "test"

  // F. rate limits, one parallel batch. A limiter error fails open.
  const email = request.contact.email?.toLowerCase();
  const checks = rateChecks({
    ipHash: ipHash === null ? null : remoteIpHash,
    phoneHash: deps.hmac(request.contact.phone.e164),
    emailHash: email ? deps.hmac(email) : null,
    captchaOutage: turnstile === "unverified_outage",
  });
  const decisions = await Promise.all(
    checks.map((check): Promise<RateDecision> =>
      deps.rateLimiter
        .check(check.key, check.policy)
        .catch((): RateDecision => ({ allowed: true, retryAfterS: 0, degraded: true })),
    ),
  );
  const degraded = decisions.some((d) => d.degraded);
  if (degraded) logger.event("ratelimit.degraded", { service, degraded: true });
  const blocked = decisions.filter((d) => !d.allowed);
  if (blocked.length > 0) {
    const retryAfterS = Math.max(1, ...blocked.map((d) => Math.ceil(d.retryAfterS)));
    return finish(
      429,
      { ok: false, state: "throttled", retryAfterS, summary: toSummary({ summary: buildSummaryLines(request) }) },
      "throttled",
      { degraded, headers: { "Retry-After": String(retryAfterS) } },
    );
  }

  // G. dedup
  const dedup = dedupKey(deps.hmac(dedupKeyParts(request, deps)));
  const existing = await deps.kv.get(dedup).catch(() => null);
  if (existing !== null && isEnquiryRef(existing)) {
    return finish(200, { ok: true, state: "duplicate", ref: existing }, "duplicate", { ref: existing, degraded });
  }

  // H. reference and record
  const now = deps.now();
  const ref = (deps.newRef ?? newEnquiryRef)(now);
  const record = buildEnquiryRecord(request, { ref, now, noticeTextSha256: deps.noticeTextSha256, turnstile });

  // I, J. Stage 1 and the decision
  const result = await dispatchEnquiry(record, deps);
  if (result.status === 503) {
    // Not stored under the idempotency or dedup key, so a retry dispatches again (docs/01 A6 rule 5).
    return finish(503, result.body, "not_delivered", { ref, degraded });
  }

  // K. remember the 200
  await Promise.all([
    deps.kv.setIfAbsent(idempotencyKey(request.meta.idempotencyKey), JSON.stringify(result.body), IDEMPOTENCY_TTL_S),
    deps.kv.setIfAbsent(dedup, ref, DEDUP_TTL_S),
  ]).catch(() => undefined);

  // L. respond. M. the route runs `stage2` in after().
  return finish(200, result.body, "accepted", { ref, degraded, stage2: result.stage2 });
}

/** A cached 200 for an idempotent replay. Anything that is not an `accepted` response is ignored. */
function parseCachedAccepted(cached: string): AcceptedBody | null {
  try {
    const parsed = EnquiryResponse.safeParse(JSON.parse(cached));
    return parsed.success && parsed.data.ok && parsed.data.state === "accepted"
      ? { ok: true, state: "accepted", ref: parsed.data.ref }
      : null;
  } catch {
    return null;
  }
}

/** The "everything is fine" answer for a bot: a well-formed reference that nothing ever sent. */
function fakeAccepted(deps: EnquiryDeps): EnquiryResponse {
  return { ok: true, state: "accepted", ref: (deps.newRef ?? newEnquiryRef)(deps.now()) };
}
