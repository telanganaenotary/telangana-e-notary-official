// Every timeout and duration in the enquiry path, in one place (docs/04 A9, tech.md A8).
// tests/unit/timeouts.test.ts asserts that the worst case stays below maxDuration.

/** Cloudflare Turnstile siteverify (native fetch). A network error is an outage, not a rejection. */
export const TURNSTILE_MS = 4000;
/** Each Upstash call. An error fails open (`degraded`). */
export const UPSTASH_MS = 1500;
/** Each Stage 1 provider: admin email, admin WhatsApp, repository create. */
export const STAGE1_PROVIDER_MS = 7000;
/** Each Stage 2 provider (inside `after()`): customer email, customer WhatsApp. */
export const STAGE2_PROVIDER_MS = 7000;
/** Wait before the single WhatsApp retry (error 131056 pair rate limit). */
export const WA_RETRY_WAIT_MS = 7000;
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

/**
 * Worst case of Stage 2 after the response: customer email and WhatsApp run together (one
 * provider timeout), then the WhatsApp retry waits and calls once more.
 */
export const WORST_CASE_STAGE2_MS = STAGE2_PROVIDER_MS + WA_RETRY_WAIT_MS + STAGE2_PROVIDER_MS;

/** Whole function lifetime, response plus Stage 2. Must stay below ENQUIRY_MAX_DURATION_S. */
export const WORST_CASE_TOTAL_MS = WORST_CASE_RESPONSE_MS + WORST_CASE_STAGE2_MS;
