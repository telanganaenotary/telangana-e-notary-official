import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryKeyValueStore } from '@/lib/adapters/memory/kv';
import { describeKeyValueStore } from './key-value-store.contract';

// Fake timers also mock Date.now, which the store reads by default, so TTL tests run instantly.
beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

describeKeyValueStore('MemoryKeyValueStore', () => new MemoryKeyValueStore(), {
  advanceTime: (seconds) => {
    vi.advanceTimersByTime(seconds * 1000);
  },
});

describe('MemoryKeyValueStore', () => {
  it('returns "degraded" for a non-positive or non-finite TTL, as Redis rejects it', async () => {
    const store = new MemoryKeyValueStore();
    expect(await store.setIfAbsent('a', 'v', 0)).toBe('degraded');
    expect(await store.incr('b', -1)).toBe('degraded');
    expect(await store.incr('c', Number.NaN)).toBe('degraded');
    expect(await store.get('a')).toBeNull();
  });

  it('returns "degraded" when incr meets a non-integer value, and leaves it unchanged', async () => {
    const store = new MemoryKeyValueStore();
    await store.setIfAbsent('k', 'not-a-number', 60);
    expect(await store.incr('k', 60)).toBe('degraded');
    expect(await store.get('k')).toBe('not-a-number');
  });

  it('treats an expired key as absent on the exact expiry instant', async () => {
    let t = 5000;
    const store = new MemoryKeyValueStore({ now: () => t });
    await store.setIfAbsent('k', 'v', 2);
    t += 1999;
    expect(await store.get('k')).toBe('v');
    t += 1;
    expect(await store.get('k')).toBeNull();
  });

  it('sweeps expired entries without changing results', async () => {
    let t = 0;
    const store = new MemoryKeyValueStore({ now: () => t });
    for (let i = 0; i < 500; i += 1) await store.setIfAbsent(`k${i}`, 'v', 1);
    t += 2000;
    for (let i = 0; i < 600; i += 1) await store.get('missing');
    expect(await store.get('k0')).toBeNull();
    expect(await store.setIfAbsent('k0', 'new', 60)).toBe(true);
  });
});
