import { describe, expect, it } from 'vitest';
import type { KeyValueStore } from '@/lib/ports/key-value-store';

type MakeStore = () => KeyValueStore | Promise<KeyValueStore>;

export interface KeyValueStoreContractOptions {
  /**
   * Moves the store's clock forward by `seconds`. In-memory adapters pass a fake-timer advance, so the
   * TTL tests run instantly. Without it the suite waits in real time with 1 second TTLs (real Redis).
   */
  readonly advanceTime?: (seconds: number) => void | Promise<void>;
}

let counter = 0;
const uniqueKey = (): string => `kv-${Date.now().toString(36)}-${(counter += 1)}-${Math.random().toString(36).slice(2, 8)}`;

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Port contract for KeyValueStore (docs/03 A4, docs/04 A4.4). Run it against every adapter. */
export function describeKeyValueStore(name: string, makeStore: MakeStore, options: KeyValueStoreContractOptions = {}): void {
  const advance = options.advanceTime ?? (async (seconds: number) => sleep(seconds * 1000 + 150));

  describe(`KeyValueStore contract: ${name}`, () => {
    it('get returns null for a missing key', async () => {
      expect(await (await makeStore()).get(uniqueKey())).toBeNull();
    });

    it('setIfAbsent succeeds once only and keeps the first value', async () => {
      const store = await makeStore();
      const key = uniqueKey();
      expect(await store.setIfAbsent(key, 'first', 60)).toBe(true);
      expect(await store.setIfAbsent(key, 'second', 60)).toBe(false);
      expect(await store.get(key)).toBe('first');
    });

    it('setIfAbsent lets exactly one of several concurrent callers win', async () => {
      const store = await makeStore();
      const key = uniqueKey();
      const results = await Promise.all(Array.from({ length: 5 }, (_, i) => store.setIfAbsent(key, `v${i}`, 60)));
      expect(results.filter((r) => r === true)).toHaveLength(1);
      expect(results.filter((r) => r === false)).toHaveLength(4);
    });

    it('a key expires after its TTL and can then be set again', async () => {
      const store = await makeStore();
      const key = uniqueKey();
      expect(await store.setIfAbsent(key, 'v', 1)).toBe(true);
      expect(await store.get(key)).toBe('v');
      await advance(1);
      expect(await store.get(key)).toBeNull();
      expect(await store.setIfAbsent(key, 'again', 60)).toBe(true);
      expect(await store.get(key)).toBe('again');
    });

    it('setIfAbsent without a TTL creates a permanent key that is still there after time passes', async () => {
      const store = await makeStore();
      const key = uniqueKey();
      expect(await store.setIfAbsent(key, 'forever')).toBe(true);
      expect(await store.setIfAbsent(key, 'other')).toBe(false);
      await advance(2);
      expect(await store.get(key)).toBe('forever');
    });

    it('incr counts 1, 2, 3 and counts keys independently', async () => {
      const store = await makeStore();
      const a = uniqueKey();
      const b = uniqueKey();
      expect(await store.incr(a, 60)).toBe(1);
      expect(await store.incr(a, 60)).toBe(2);
      expect(await store.incr(a, 60)).toBe(3);
      expect(await store.incr(b, 60)).toBe(1);
    });

    it('incr counters are readable through get', async () => {
      const store = await makeStore();
      const key = uniqueKey();
      await store.incr(key, 60);
      await store.incr(key, 60);
      expect(await store.get(key)).toBe('2');
    });

    it('incr sets the expiry on first use only, then restarts from 1 after it', async () => {
      const store = await makeStore();
      const key = uniqueKey();
      expect(await store.incr(key, 2)).toBe(1);
      await advance(1);
      // A later call with a long TTL must not extend the window set by the first call.
      expect(await store.incr(key, 3600)).toBe(2);
      await advance(1);
      expect(await store.get(key)).toBeNull();
      expect(await store.incr(key, 60)).toBe(1);
    });

    it('never throws', async () => {
      const store = await makeStore();
      const key = uniqueKey();
      await expect(store.setIfAbsent(key, 'v', 60)).resolves.toBeDefined();
      await expect(store.get(key)).resolves.toBeDefined();
      await expect(store.incr(uniqueKey(), 60)).resolves.toBeDefined();
    });
  });
}
