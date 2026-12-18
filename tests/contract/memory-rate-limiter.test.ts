import { describe, expect, it } from 'vitest';
import { MemoryRateLimiter } from '@/lib/adapters/memory/rate-limiter';
import { describeRateLimiter } from './rate-limiter.contract';

const failingClock = (): number => {
  throw new Error('clock failure');
};

// The failing variant forces an internal error, the closest an in-memory store gets to "store down".
describeRateLimiter(
  'MemoryRateLimiter',
  () => new MemoryRateLimiter(),
  () => new MemoryRateLimiter({ now: failingClock }),
);

describe('MemoryRateLimiter sliding window', () => {
  const policy = { id: 'p', limit: 2, windowS: 10 };

  it('reports the time until the oldest hit leaves the window, and recovers after it', async () => {
    let t = 1_000_000;
    const limiter = new MemoryRateLimiter({ now: () => t });
    expect((await limiter.check('k', policy)).allowed).toBe(true); // t0
    t += 4000;
    expect((await limiter.check('k', policy)).allowed).toBe(true); // t0 + 4 s
    t += 1000;
    expect(await limiter.check('k', policy)).toEqual({ allowed: false, retryAfterS: 5, degraded: false });
    t += 5000; // t0 + 10 s: the first hit has left the window, the second has not
    expect((await limiter.check('k', policy)).allowed).toBe(true);
    expect((await limiter.check('k', policy)).allowed).toBe(false);
  });

  it('does not extend the block when a blocked client keeps retrying', async () => {
    let t = 0;
    const limiter = new MemoryRateLimiter({ now: () => t });
    await limiter.check('k', { ...policy, limit: 1 });
    for (let i = 0; i < 5; i += 1) {
      t += 1000;
      await limiter.check('k', { ...policy, limit: 1 });
    }
    t += 5000; // 10 s after the only recorded hit
    expect((await limiter.check('k', { ...policy, limit: 1 })).allowed).toBe(true);
  });

  it('keeps policies with different ids apart for the same key', async () => {
    const limiter = new MemoryRateLimiter();
    await limiter.check('k', { id: 'a', limit: 1, windowS: 60 });
    expect((await limiter.check('k', { id: 'b', limit: 1, windowS: 60 })).allowed).toBe(true);
  });

  it('blocks every call when the limit is below 1', async () => {
    const decision = await new MemoryRateLimiter().check('k', { id: 'z', limit: 0, windowS: 30 });
    expect(decision).toEqual({ allowed: false, retryAfterS: 30, degraded: false });
  });

  it('sweeps stale buckets without changing decisions', async () => {
    let t = 0;
    const limiter = new MemoryRateLimiter({ now: () => t });
    for (let i = 0; i < 1000; i += 1) await limiter.check(`k${i}`, policy);
    t += 2 * 3_600_000;
    expect((await limiter.check('k0', policy)).allowed).toBe(true);
  });
});
