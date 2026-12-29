// Every timeout and duration in the enquiry path, in one place (docs/04 A9, tech.md A8).
// tests/unit/timeouts.test.ts asserts that the worst case stays below maxDuration.

/** Cloudflare Turnstile siteverify (native fetch). A network error is an outage, not a rejection. */
export const TURNSTILE_MS = 4000;
/** Each Upstash call. An error fails open (`degraded`). */
export const UPSTASH_MS = 1500;
/** Each Stage 1 provider: admin email, admin WhatsApp (both attempts), repository create. */
export const STAGE1_PROVIDER_MS = 7000;
/** Each Stage 2 email provider (inside `after()`): customer email. */
export const STAGE2_PROVIDER_MS = 7000;

/** One Graph API attempt for the visitor confirmation (Stage 2, after the response). */
export const WA_ATTEMPT_TIMEOUT_MS = 8000;
/**
 * One Graph API attempt for the admin alert. Shorter than the visitor attempt because Stage 1 holds
 * the HTTP response: two attempts plus the backoff must fit in STAGE1_PROVIDER_MS.
 */
export const WA_ADMIN_ATTEMPT_TIMEOUT_MS = 3200;
/** Wait before the single WhatsApp retry (network error, timeout, HTTP 429 or 5xx only). */
export const WA_RETRY_BACKOFF_MS = 400;
/** Worst case of one admin alert: attempt, backoff, attempt. */
export const WA_ADMIN_WORST_CASE_MS = WA_ADMIN_ATTEMPT_TIMEOUT_MS + WA_RETRY_BACKOFF_MS + WA_ADMIN_ATTEMPT_TIMEOUT_MS;
/** Worst case of one visitor confirmation: attempt, backoff, attempt. */
export const WA_VISITOR_WORST_CASE_MS = WA_ATTEMPT_TIMEOUT_MS + WA_RETRY_BACKOFF_MS + WA_ATTEMPT_TIMEOUT_MS;
/** Hard deadline the dispatch puts around the visitor confirmation (both attempts). */
export const STAGE2_WHATSAPP_MS = 17000;

/** Browser fetch timeout for the enquiry POST. */
export const CLIENT_TIMEOUT_MS = 20000;
/** `export const maxDuration` of /api/enquiry. Hobby allows up to 300 s. `after()` shares it. */
export const ENQUIRY_MAX_DURATION_S = 60;

/**
 * Worst case until the HTTP response is sent, with every step timing out in sequence:
 * idempotency lookup, Turnstile, rate limits (one parallel batch), dedup lookup, Stage 1,
 * then the idempotency and dedup writes (one parallel batch).
 */
export const WORST_CASE_RESPONSE_MS = UPSTASH_MS + TURNSTILE_MS + UPSTASH_MS + UPSTASH_MS + STAGE1_PROVIDER_MS + UPSTASH_MS;

/** Worst case of Stage 2 after the response: customer email and visitor WhatsApp run together. */
export const WORST_CASE_STAGE2_MS = Math.max(STAGE2_PROVIDER_MS, STAGE2_WHATSAPP_MS);

/** Whole function lifetime, response plus Stage 2. Must stay below ENQUIRY_MAX_DURATION_S. */
export const WORST_CASE_TOTAL_MS = WORST_CASE_RESPONSE_MS + WORST_CASE_STAGE2_MS;

// Inbound WhatsApp webhook and digest flush (docs/04 A8.5).

/** QStash publish (schedule one delayed digest flush). A failure flushes inline instead. */
export const QSTASH_MS = 3000;
/** One Graph API attempt for an automated reply inside the 24 h customer service window. */
export const WA_REPLY_ATTEMPT_TIMEOUT_MS = WA_ADMIN_ATTEMPT_TIMEOUT_MS;
/** `export const maxDuration` of /api/whatsapp/webhook. */
export const WA_WEBHOOK_MAX_DURATION_S = 15;
/** Budget for the webhook's `after()` work (inline flush fallback, admin forward, replies). */
export const WA_INBOUND_FOLLOWUP_MS = 11000;
/** `export const maxDuration` of /api/whatsapp/flush. */
export const WA_FLUSH_MAX_DURATION_S = 30;
/** Budget for one flush: drain, quota, digest email, optional cap notice. Below WA_FLUSH_MAX_DURATION_S. */
export const WA_FLUSH_BUDGET_MS = 20000;
