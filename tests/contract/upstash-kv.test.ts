import { Redis } from '@upstash/redis';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { UpstashKeyValueStore, type KvClient } from '@/lib/adapters/upstash/kv';
import { parseLogLines } from '../unit/helpers/fakes';
import { describeKeyValueStore } from './key-value-store.contract';

beforeEach(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(() => vi.restoreAllMocks());

/** A fake Redis with real semantics for the four commands, driven by a mutable clock. */
class FakeRedis implements KvClient {
  readonly data = new Map<string, { value: string; expiresAt: number | null }>();
  readonly calls: string[] = [];
  now = 0;

  private live(key: string) {
    const entry = this.data.get(key);
    if (entry && entry.expiresAt !== null && entry.expiresAt <= this.now) {
      this.data.delete(key);
      return undefined;
    }
    return entry;
  }
  async set(key: string, value: string, options: { nx: true; ex: number } | { nx: true }) {
    this.calls.push(`set ${key} nx ex=${'ex' in options ? options.ex : 'none'}`);
    if (this.live(key)) return null;
    this.data.set(key, { value, expiresAt: 'ex' in options ? this.now + options.ex * 1000 : null });
    return 'OK';
  }
  async get(key: string): Promise<unknown> {
    this.calls.push(`get ${key}`);
    return this.live(key)?.value ?? null;
  }
  async incr(key: string) {
    this.calls.push(`incr ${key}`);
    const entry = this.live(key);
    if (!entry) {
      this.data.set(key, { value: '1', expiresAt: null });
      return 1;
    }
    entry.value = String(Number(entry.value) + 1);
    return Number(entry.value);
  }
  async expire(key: string, seconds: number): Promise<unknown> {
    this.calls.push(`expire ${key} ${seconds}`);
    const entry = this.live(key);
    if (!entry) return 0;
    entry.expiresAt = this.now + seconds * 1000;
    return 1;
  }
}

const fake = new FakeRedis();
describeKeyValueStore('UpstashKeyValueStore (fake Redis)', () => new UpstashKeyValueStore({ redis: fake }), {
  advanceTime: (seconds) => {
    fake.now += seconds * 1000;
  },
});

const HAS_UPSTASH = Boolean(process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN);

describe.skipIf(!HAS_UPSTASH)('UpstashKeyValueStore against a real Upstash database', () => {
  describeKeyValueStore(
    'UpstashKeyValueStore (Upstash)',
    () =>
      new UpstashKeyValueStore({
        redis: new Redis({
          url: process.env.UPSTASH_REDIS_REST_URL as string,
          token: process.env.UPSTASH_REDIS_REST_TOKEN as string,
          retry: false,
          automaticDeserialization: false,
        }),
      }),
  );
});

/** A client whose every call rejects, or never settles. */
const brokenClient = (mode: 'reject' | 'hang'): KvClient => {
  const fail = () => (mode === 'reject' ? Promise.reject(new Error('ECONNRESET to redis.example.test')) : new Promise<never>(() => undefined));
  return { set: fail, get: fail, incr: fail, expire: fail };
};

describe('UpstashKeyValueStore', () => {
  it('sends SET NX without EX when no TTL is given (permanent key)', async () => {
    const redis = new FakeRedis();
    const store = new UpstashKeyValueStore({ redis });
    expect(await store.setIfAbsent('wa:optout:x', '1')).toBe(true);
    expect(redis.calls).toEqual(['set wa:optout:x nx ex=none']);
  });

  it('maps a rejecting client to "degraded" (null for get) and logs the operation only', async () => {
    const store = new UpstashKeyValueStore({ redis: brokenClient('reject') });
    expect(await store.setIfAbsent('wa:cust:ph:abc', 'v', 60)).toBe('degraded');
    expect(await store.get('wa:cust:ph:abc')).toBeNull();
    expect(await store.incr('wa:cust:day:2026-12-18', 60)).toBe('degraded');

    const warn = vi.mocked(console.warn);
    const lines = parseLogLines(warn.mock.calls);
    expect(lines.map((l) => l.kind)).toEqual(['set', 'get', 'incr']);
    expect(lines.every((l) => l.event === 'kv.degraded' && l.reason === 'error' && l.degraded === true)).toBe(true);
    const output = warn.mock.calls.map((c) => String(c[0])).join('');
    expect(output).not.toContain('wa:cust');
    expect(output).not.toContain('ECONNRESET');
  });

  it('maps a client that never answers to "degraded" after the deadline', async () => {
    const store = new UpstashKeyValueStore({ redis: brokenClient('hang'), timeoutMs: 20 });
    expect(await store.setIfAbsent('k', 'v', 60)).toBe('degraded');
    expect(await store.get('k')).toBeNull();
    expect(await store.incr('k', 60)).toBe('degraded');
    expect(parseLogLines(vi.mocked(console.warn).mock.calls).every((l) => l.reason === 'timeout')).toBe(true);
  });

  it('returns "degraded" for a non-positive or non-finite TTL without calling Redis', async () => {
    const redis = new FakeRedis();
    const store = new UpstashKeyValueStore({ redis });
    expect(await store.setIfAbsent('a', 'v', 0)).toBe('degraded');
    expect(await store.incr('b', -1)).toBe('degraded');
    expect(await store.incr('c', Number.NaN)).toBe('degraded');
    expect(redis.calls).toEqual([]);
  });

  it('sends SET NX EX, and sets the expiry only on the first increment', async () => {
    const redis = new FakeRedis();
    const store = new UpstashKeyValueStore({ redis });
    expect(await store.setIfAbsent('k', 'v', 90)).toBe(true);
    expect(await store.incr('n', 120)).toBe(1);
    expect(await store.incr('n', 120)).toBe(2);
    expect(await store.incr('n', 120)).toBe(3);
    expect(redis.calls.filter((c) => c.startsWith('expire'))).toEqual(['expire n 120']);
    expect(redis.calls[0]).toBe('set k nx ex=90');
  });

  it('returns "degraded" when EXPIRE fails after the first INCR', async () => {
    const redis = new FakeRedis();
    redis.expire = () => Promise.reject(new Error('boom'));
    expect(await new UpstashKeyValueStore({ redis }).incr('n', 60)).toBe('degraded');
  });

  it('returns "degraded" for an INCR on a value that is not an integer (Redis error)', async () => {
    const redis = new FakeRedis();
    redis.incr = () => Promise.reject(new Error('ERR value is not an integer or out of range'));
    expect(await new UpstashKeyValueStore({ redis }).incr('k', 60)).toBe('degraded');
  });

  it('returns the value as a string even when the client answers with a number', async () => {
    const redis = new FakeRedis();
    redis.get = async () => 12;
    expect(await new UpstashKeyValueStore({ redis }).get('k')).toBe('12');
  });

  it('rounds a fractional TTL up to a whole number of seconds', async () => {
    const redis = new FakeRedis();
    await new UpstashKeyValueStore({ redis }).setIfAbsent('k', 'v', 1.2);
    expect(redis.calls[0]).toBe('set k nx ex=2');
  });
});
