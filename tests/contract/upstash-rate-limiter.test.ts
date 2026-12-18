import { Redis } from '@upstash/redis';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { UpstashRateLimiter, type LimiterFactory, type SlidingWindowLimiter } from '@/lib/adapters/upstash/rate-limiter';
import type { RatePolicy } from '@/lib/ports/rate-limiter';
import { parseLogLines } from '../unit/helpers/fakes';
import { describeRateLimiter } from './rate-limiter.contract';

const POLICY: RatePolicy = { id: 'ip-10m', limit: 2, windowS: 600 };

beforeEach(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(() => vi.restoreAllMocks());

/** A faithful sliding-window log, so the contract suite exercises the adapter's mapping without Redis. */
function fakeFactory(): LimiterFactory {
  const hits = new Map<string, number[]>();
  return (policy) => ({
    async limit(identifier) {
      const now = Date.now();
      const window = policy.windowS * 1000;
      const live = (hits.get(identifier) ?? []).filter((at) => at > now - window);
      if (live.length >= policy.limit) {
        hits.set(identifier, live);
        return { success: false, reset: (live[0] ?? now) + window };
      }
      live.push(now);
      hits.set(identifier, live);
      return { success: true, reset: now + window };
    },
  });
}

const failingFactory: LimiterFactory = () => ({
  async limit() {
    throw new Error('connect ECONNREFUSED redis.example.test');
  },
});

describeRateLimiter(
  'UpstashRateLimiter (fake sliding window)',
  () => new UpstashRateLimiter({ factory: fakeFactory() }),
  () => new UpstashRateLimiter({ factory: failingFactory }),
);

const HAS_UPSTASH = Boolean(process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN);

describe.skipIf(!HAS_UPSTASH)('UpstashRateLimiter against a real Upstash database', () => {
  const redis = () => new Redis({ url: process.env.UPSTASH_REDIS_REST_URL as string, token: process.env.UPSTASH_REDIS_REST_TOKEN as string, retry: false });
  describeRateLimiter(
    'UpstashRateLimiter (Upstash)',
    () => new UpstashRateLimiter({ redis: redis() }),
    () => new UpstashRateLimiter({ redis: new Redis({ url: 'https://unreachable.invalid', token: 'x', retry: false }), timeoutMs: 800 }),
  );
});

describe('UpstashRateLimiter', () => {
  it('fails open and logs ratelimit.degraded (without the key or the error text) when the client throws', async () => {
    const warn = vi.mocked(console.warn);
    const limiter = new UpstashRateLimiter({ factory: failingFactory });
    expect(await limiter.check('rl:ip:secret-hash', POLICY)).toEqual({ allowed: true, retryAfterS: 0, degraded: true });

    const [line] = parseLogLines(warn.mock.calls);
    expect(line).toEqual({ event: 'ratelimit.degraded', kind: 'ip-10m', reason: 'error', degraded: true });
    const output = String(warn.mock.calls[0]?.[0]);
    expect(output).not.toContain('secret-hash');
    expect(output).not.toContain('ECONNREFUSED');
  });

  it('fails open with reason "timeout" when the client never answers', async () => {
    const hanging: LimiterFactory = () => ({ limit: () => new Promise(() => undefined) });
    const limiter = new UpstashRateLimiter({ factory: hanging, timeoutMs: 20 });
    expect(await limiter.check('k', POLICY)).toEqual({ allowed: true, retryAfterS: 0, degraded: true });
    expect(parseLogLines(vi.mocked(console.warn).mock.calls)[0]).toMatchObject({ event: 'ratelimit.degraded', reason: 'timeout' });
  });

  it('treats the library\'s own timeout answer (success with reason "timeout") as degraded', async () => {
    const libraryTimeout: LimiterFactory = () => ({ limit: async () => ({ success: true, reset: 0, reason: 'timeout' }) });
    const decision = await new UpstashRateLimiter({ factory: libraryTimeout }).check('k', POLICY);
    expect(decision).toEqual({ allowed: true, retryAfterS: 0, degraded: true });
  });

  it('does not log when the check succeeds', async () => {
    await new UpstashRateLimiter({ factory: fakeFactory() }).check('k', POLICY);
    expect(vi.mocked(console.warn)).not.toHaveBeenCalled();
  });

  it('clamps retryAfterS to between 1 and the window', async () => {
    const at = (reset: number): LimiterFactory => () => ({ limit: async () => ({ success: false, reset }) });
    const now = () => 1_000_000;
    expect((await new UpstashRateLimiter({ factory: at(1_000_000 - 5000), now }).check('k', POLICY)).retryAfterS).toBe(1);
    expect((await new UpstashRateLimiter({ factory: at(1_000_000 + 90_000_000), now }).check('k', POLICY)).retryAfterS).toBe(600);
    expect((await new UpstashRateLimiter({ factory: at(1_000_000 + 1500), now }).check('k', POLICY)).retryAfterS).toBe(2);
  });

  it('blocks a policy with a limit below 1 without calling the client', async () => {
    const factory = vi.fn<LimiterFactory>();
    const decision = await new UpstashRateLimiter({ factory }).check('k', { id: 'zero', limit: 0, windowS: 60 });
    expect(decision).toEqual({ allowed: false, retryAfterS: 60, degraded: false });
    expect(factory).not.toHaveBeenCalled();
  });

  it('builds one limiter per policy and keeps policies with the same key apart', async () => {
    const created: string[] = [];
    const limiter: SlidingWindowLimiter = { limit: async () => ({ success: true, reset: 0 }) };
    const adapter = new UpstashRateLimiter({
      factory: (policy) => {
        created.push(policy.id);
        return limiter;
      },
    });
    const short: RatePolicy = { id: 'ip-10m', limit: 5, windowS: 600 };
    const day: RatePolicy = { id: 'ip-24h', limit: 20, windowS: 86_400 };
    await adapter.check('rl:ip:x', short);
    await adapter.check('rl:ip:x', day);
    await adapter.check('rl:ip:y', short);
    expect(created).toEqual(['ip-10m', 'ip-24h']);
  });

  it('fails open when no client and no factory were given', async () => {
    const decision = await new UpstashRateLimiter({}).check('k', POLICY);
    expect(decision.degraded).toBe(true);
  });
});
