// Sliding-window rate limiter port (docs/03 A4, docs/04 A4.3). An adapter that cannot reach its
// store fails open: `{ allowed: true, retryAfterS: 0, degraded: true }`.

export interface RatePolicy {
  /** Stable name, such as "ip-10m". An adapter may use it as the key prefix. */
  readonly id: string;
  readonly limit: number;
  readonly windowS: number;
}

export interface RateDecision {
  readonly allowed: boolean;
  /** Seconds until a retry can succeed. 0 when allowed. */
  readonly retryAfterS: number;
  readonly degraded: boolean;
}

export interface RateLimiter {
  check(key: string, policy: RatePolicy): Promise<RateDecision>;
}
