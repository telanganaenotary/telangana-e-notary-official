import { describe, expect, it } from 'vitest';
import type { RateLimiter, RatePolicy } from '@/lib/ports/rate-limiter';

type MakeLimiter = () => RateLimiter | Promise<RateLimiter>;

const POLICY: RatePolicy = { id: 'contract-test', limit: 3, windowS: 60 };

let counter = 0;
/** A key no earlier test used, so shared stores (Redis) do not leak state between tests. */
const uniqueKey = (): string => `k-${Date.now().toString(36)}-${(counter += 1)}-${Math.random().toString(36).slice(2, 8)}`;

/**
 * Port contract for RateLimiter (docs/03 A4, docs/04 A4.3). Run it against every adapter.
 * `makeFailing` is optional: pass a limiter whose backing store is unreachable to check the
 * fail-open rule. In-memory adapters have no store to lose and omit it.
 */
export function describeRateLimiter(name: string, makeLimiter: MakeLimiter, makeFailing?: MakeLimiter): void {
  describe(`RateLimiter contract: ${name}`, () => {
    it('allows calls up to the policy limit', async () => {
      const limiter = await makeLimiter();
      const key = uniqueKey();
      for (let i = 0; i < POLICY.limit; i += 1) {
        const decision = await limiter.check(key, POLICY);
        expect(decision).toEqual({ allowed: true, retryAfterS: 0, degraded: false });
      }
    });

    it('blocks after the limit with retryAfterS > 0, within the window', async () => {
      const limiter = await makeLimiter();
      const key = uniqueKey();
      for (let i = 0; i < POLICY.limit; i += 1) await limiter.check(key, POLICY);
      const blocked = await limiter.check(key, POLICY);
      expect(blocked.allowed).toBe(false);
      expect(blocked.degraded).toBe(false);
      expect(blocked.retryAfterS).toBeGreaterThan(0);
      expect(blocked.retryAfterS).toBeLessThanOrEqual(POLICY.windowS);
      // Still blocked on the next call.
      expect((await limiter.check(key, POLICY)).allowed).toBe(false);
    });

    it('counts keys independently', async () => {
      const limiter = await makeLimiter();
      const a = uniqueKey();
      const b = uniqueKey();
      for (let i = 0; i < POLICY.limit; i += 1) await limiter.check(a, POLICY);
      expect((await limiter.check(a, POLICY)).allowed).toBe(false);
      expect((await limiter.check(b, POLICY)).allowed).toBe(true);
    });

    it('applies the limit of the policy it is given', async () => {
      const limiter = await makeLimiter();
      const key = uniqueKey();
      const strict: RatePolicy = { id: 'contract-strict', limit: 1, windowS: 60 };
      expect((await limiter.check(key, strict)).allowed).toBe(true);
      expect((await limiter.check(key, strict)).allowed).toBe(false);
    });

    it('never throws', async () => {
      const limiter = await makeLimiter();
      await expect(limiter.check(uniqueKey(), POLICY)).resolves.toBeDefined();
    });

    if (makeFailing) {
      it('fails open with degraded: true when the store is unreachable', async () => {
        const limiter = await makeFailing();
        const decision = await limiter.check(uniqueKey(), POLICY);
        expect(decision).toEqual({ allowed: true, retryAfterS: 0, degraded: true });
      });
    }
  });
}
