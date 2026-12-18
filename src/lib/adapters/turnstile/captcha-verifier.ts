import "server-only";
import { runBounded } from "@/lib/adapters/shared/deadline";
import { logger } from "@/lib/logger";
import type { CaptchaResult, CaptchaVerifier } from "@/lib/ports/captcha-verifier";
import { TURNSTILE_MS } from "@/lib/timeouts";

// Cloudflare Turnstile verifier (docs/04 A4.2). Native fetch, no SDK.
//
//   verified            success, action matches, hostname allowed, challenge_ts younger than 300 s
//   invalid             the visitor's token is bad, expired, reused, or does not match this form
//   unverified_outage   Cloudflare could not be reached or answered with a server fault, or our
//                       secret is rejected: processing continues, the paid channels are protected
//   test                a Cloudflare dummy secret (1x/2x/3x...) and a passing response
//
// `idempotency_key` is a fresh UUID per call: the port carries no request key, and the pipeline
// verifies once per request.

export const SITEVERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
export const MAX_CHALLENGE_AGE_S = 300;
/** Tolerated clock difference when `challenge_ts` is ahead of our clock. */
const CLOCK_SKEW_S = 60;
/** Cloudflare rejects tokens longer than this, so there is no point sending them. */
const MAX_TOKEN_LENGTH = 2048;
/** Cloudflare's published dummy secrets: 1x (always passes), 2x (always fails), 3x (token already spent). */
const TEST_SECRET = /^[123]x0{20,}AA$/;
/** Error codes that are our fault or Cloudflare's, not the visitor's. */
const OUTAGE_CODES = new Set(["internal-error", "invalid-input-secret", "missing-input-secret"]);

export interface TurnstileVerifierOptions {
  readonly secret: string;
  /** Hostnames a genuine challenge may report, such as the production host and `localhost`. */
  readonly allowedHostnames: readonly string[];
  readonly fetch?: typeof fetch;
  readonly now?: () => Date;
  readonly timeoutMs?: number;
}

interface SiteverifyBody {
  readonly success?: unknown;
  readonly action?: unknown;
  readonly hostname?: unknown;
  readonly challenge_ts?: unknown;
  readonly "error-codes"?: unknown;
}

export class TurnstileCaptchaVerifier implements CaptchaVerifier {
  private readonly secret: string;
  private readonly allowedHostnames: ReadonlySet<string>;
  private readonly fetchImpl: typeof fetch;
  private readonly now: () => Date;
  private readonly timeoutMs: number;
  private readonly testMode: boolean;

  constructor(options: TurnstileVerifierOptions) {
    this.secret = options.secret;
    this.allowedHostnames = new Set(options.allowedHostnames.map((host) => host.toLowerCase()));
    this.fetchImpl = options.fetch ?? ((input, init) => globalThis.fetch(input, init));
    this.now = options.now ?? (() => new Date());
    this.timeoutMs = options.timeoutMs ?? TURNSTILE_MS;
    this.testMode = TEST_SECRET.test(options.secret);
  }

  async verify(token: string, ctx: { action: string; remoteIpHash: string }): Promise<CaptchaResult> {
    try {
      if (typeof token !== "string" || token.length === 0 || token.length > MAX_TOKEN_LENGTH) return "invalid";

      const body = new URLSearchParams({
        secret: this.secret,
        response: token,
        idempotency_key: globalThis.crypto.randomUUID(),
      });

      const result = await runBounded(this.timeoutMs, async (signal) => {
        const response = await this.fetchImpl(SITEVERIFY_URL, {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body,
          signal,
        });
        if (!response.ok) return { status: response.status, json: null as unknown };
        return { status: response.status, json: (await response.json()) as unknown };
      });

      if (result.kind !== "done") return this.outage("timeout");
      const { status, json } = result.value;
      if (json === null || typeof json !== "object" || Array.isArray(json)) {
        return this.outage(status >= 500 ? "http_5xx" : "bad_response");
      }
      return this.decide(json as SiteverifyBody, ctx);
    } catch {
      return this.outage("network");
    }
  }

  private decide(body: SiteverifyBody, ctx: { action: string }): CaptchaResult {
    if (body.success !== true) {
      const codes = Array.isArray(body["error-codes"]) ? (body["error-codes"] as unknown[]) : [];
      if (codes.some((code) => typeof code === "string" && OUTAGE_CODES.has(code))) return this.outage("rejected_by_provider");
      return "invalid";
    }

    // Cloudflare's dummy keys answer with a fixed hostname and no action: only `success` counts.
    if (this.testMode) return "test";

    if (typeof body.action !== "string" || body.action !== ctx.action) return "invalid";
    if (typeof body.hostname !== "string" || !this.allowedHostnames.has(body.hostname.toLowerCase())) return "invalid";
    if (!this.isFresh(body.challenge_ts)) return "invalid";
    return "verified";
  }

  private isFresh(challengeTs: unknown): boolean {
    if (typeof challengeTs !== "string") return false;
    const issued = Date.parse(challengeTs);
    if (Number.isNaN(issued)) return false;
    const ageS = (this.now().getTime() - issued) / 1000;
    return ageS < MAX_CHALLENGE_AGE_S && ageS > -CLOCK_SKEW_S;
  }

  private outage(reason: string): "unverified_outage" {
    logger.event("turnstile.outage", { reason, degraded: true });
    return "unverified_outage";
  }
}
