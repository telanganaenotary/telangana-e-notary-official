import type { RateDecision, RateLimiter, RatePolicy } from "@/lib/ports/rate-limiter";

// In-memory sliding-window limiter (docs/03 A4). DEVELOPMENT AND TESTS ONLY: state lives in one
// process, so on serverless it does not limit anything across instances. Production binds the
// Upstash adapter (tech.md A5 falls back to this one only when UPSTASH_* is unset outside production).
//
// Sliding-window log: one timestamp per allowed call, kept for `windowS` seconds. A blocked call is
// not recorded, so a client that keeps retrying does not extend its own block.

const SWEEP_EVERY_CALLS = 1000;

export interface MemoryRateLimiterOptions {
  /** Clock in epoch milliseconds. Injected by tests; defaults to `Date.now`. */
  readonly now?: () => number;
}

export class MemoryRateLimiter implements RateLimiter {
  private readonly hits = new Map<string, number[]>();
  private readonly now: () => number;
  private calls = 0;

  constructor(options: MemoryRateLimiterOptions = {}) {
    this.now = options.now ?? (() => Date.now());
  }

  async check(key: string, policy: RatePolicy): Promise<RateDecision> {
    try {
      return this.decide(key, policy);
    } catch {
      // Fail open, as the port requires of every adapter.
      return { allowed: true, retryAfterS: 0, degraded: true };
    }
  }

  private decide(key: string, policy: RatePolicy): RateDecision {
    const now = this.now();
    const windowMs = policy.windowS * 1000;
    this.calls += 1;
    if (this.calls % SWEEP_EVERY_CALLS === 0) this.sweep(now);

    if (policy.limit < 1) return { allowed: false, retryAfterS: Math.max(1, Math.ceil(policy.windowS)), degraded: false };

    const bucket = `${policy.id}:${key}`;
    const live = (this.hits.get(bucket) ?? []).filter((at) => at > now - windowMs);

    if (live.length >= policy.limit) {
      this.hits.set(bucket, live);
      const oldest = live[0] ?? now;
      return { allowed: false, retryAfterS: Math.max(1, Math.ceil((oldest + windowMs - now) / 1000)), degraded: false };
    }
    live.push(now);
    this.hits.set(bucket, live);
    return { allowed: true, retryAfterS: 0, degraded: false };
  }

  /** Drops buckets whose newest hit is older than the longest window seen, so memory stays bounded. */
  private sweep(now: number): void {
    for (const [bucket, stamps] of this.hits) {
      const newest = stamps.at(-1);
      // Windows differ per policy and are not stored, so keep one hour of slack: dev-only memory bound.
      if (newest === undefined || newest < now - 3_600_000) this.hits.delete(bucket);
    }
  }
}
