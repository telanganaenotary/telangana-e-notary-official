import "server-only";
import { Ratelimit } from "@upstash/ratelimit";
import type { Redis } from "@upstash/redis";
import { runBounded } from "@/lib/adapters/shared/deadline";
import { logger } from "@/lib/logger";
import type { RateDecision, RateLimiter, RatePolicy } from "@/lib/ports/rate-limiter";
import { UPSTASH_MS } from "@/lib/timeouts";

// Upstash sliding-window RateLimiter (docs/03 A4, docs/04 A4.3). One `Ratelimit` per policy, cached.
// `analytics: false`: no extra Redis writes. Any failure or timeout fails open with
// `degraded: true` and one `ratelimit.degraded` log line (no key, no error text).

/** The part of `Ratelimit` this adapter uses. Tests pass a fake. */
export interface SlidingWindowLimiter {
  limit(identifier: string): Promise<{ success: boolean; /** Epoch ms when the window frees up. */ reset: number; reason?: string }>;
}

export type LimiterFactory = (policy: RatePolicy) => SlidingWindowLimiter;

export interface UpstashRateLimiterOptions {
  /** Used by the default factory. Required unless `factory` is given. */
  readonly redis?: Redis;
  readonly factory?: LimiterFactory;
  /** Per-call deadline. Defaults to UPSTASH_MS. */
  readonly timeoutMs?: number;
  /** Epoch milliseconds. Injected by tests. */
  readonly now?: () => number;
}

const OPEN: RateDecision = { allowed: true, retryAfterS: 0, degraded: true };

export class UpstashRateLimiter implements RateLimiter {
  private readonly limiters = new Map<string, SlidingWindowLimiter>();
  private readonly factory: LimiterFactory;
  private readonly timeoutMs: number;
  private readonly now: () => number;

  constructor(options: UpstashRateLimiterOptions) {
    const { redis } = options;
    const timeoutMs = options.timeoutMs ?? UPSTASH_MS;
    this.timeoutMs = timeoutMs;
    this.now = options.now ?? (() => Date.now());
    this.factory =
      options.factory ??
      ((policy) => {
        if (!redis) throw new Error("UpstashRateLimiter needs `redis` or `factory`");
        return new Ratelimit({
          redis,
          limiter: Ratelimit.slidingWindow(policy.limit, `${windowSeconds(policy)} s`),
          prefix: `rl:${policy.id}`,
          analytics: false,
          timeout: timeoutMs,
        });
      });
  }

  async check(key: string, policy: RatePolicy): Promise<RateDecision> {
    try {
      if (policy.limit < 1) return { allowed: false, retryAfterS: windowSeconds(policy), degraded: false };

      const limiter = this.limiterFor(policy);
      const result = await runBounded(this.timeoutMs, () => limiter.limit(key));
      if (result.kind !== "done") return this.degrade(policy, "timeout");

      const { success, reset, reason } = result.value;
      // The library's own timeout answers success with reason "timeout": that is a failure to check.
      if (reason === "timeout") return this.degrade(policy, "timeout");
      if (success) return { allowed: true, retryAfterS: 0, degraded: false };

      const seconds = Math.ceil((reset - this.now()) / 1000);
      return { allowed: false, retryAfterS: Math.min(windowSeconds(policy), Math.max(1, seconds)), degraded: false };
    } catch {
      return this.degrade(policy, "error");
    }
  }

  private limiterFor(policy: RatePolicy): SlidingWindowLimiter {
    const cacheKey = `${policy.id}|${policy.limit}|${windowSeconds(policy)}`;
    let limiter = this.limiters.get(cacheKey);
    if (!limiter) {
      limiter = this.factory(policy);
      this.limiters.set(cacheKey, limiter);
    }
    return limiter;
  }

  private degrade(policy: RatePolicy, reason: "timeout" | "error"): RateDecision {
    logger.event("ratelimit.degraded", { kind: policy.id, reason, degraded: true });
    return OPEN;
  }
}

function windowSeconds(policy: RatePolicy): number {
  return Math.max(1, Math.ceil(policy.windowS));
}
