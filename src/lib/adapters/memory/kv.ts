import type { KeyValueStore } from "@/lib/ports/key-value-store";

// In-memory KeyValueStore with TTL (docs/03 A4). DEVELOPMENT AND TESTS ONLY: state lives in one
// process, so on serverless it does not dedupe or cap anything across instances. Production binds
// the Upstash adapter. Semantics follow Redis: counters are strings in the same keyspace, `incr`
// sets the expiry on first use only, and a non-positive TTL is an error (here: 'degraded').

interface Entry {
  value: string;
  /** Epoch milliseconds. `Infinity` for a permanent key. */
  expiresAt: number;
}

const SWEEP_EVERY_CALLS = 1000;

export interface MemoryKeyValueStoreOptions {
  /** Clock in epoch milliseconds. Injected by tests; defaults to `Date.now`. */
  readonly now?: () => number;
}

const validTtl = (ttlS: number): boolean => Number.isFinite(ttlS) && ttlS > 0;

export class MemoryKeyValueStore implements KeyValueStore {
  private readonly entries = new Map<string, Entry>();
  private readonly now: () => number;
  private calls = 0;

  constructor(options: MemoryKeyValueStoreOptions = {}) {
    this.now = options.now ?? (() => Date.now());
  }

  async setIfAbsent(key: string, value: string, ttlS?: number): Promise<boolean | "degraded"> {
    if (ttlS !== undefined && !validTtl(ttlS)) return "degraded";
    if (this.live(key)) return false;
    this.entries.set(key, { value, expiresAt: ttlS === undefined ? Number.POSITIVE_INFINITY : this.now() + ttlS * 1000 });
    return true;
  }

  async get(key: string): Promise<string | null> {
    return this.live(key)?.value ?? null;
  }

  async incr(key: string, ttlS: number): Promise<number | "degraded"> {
    if (!validTtl(ttlS)) return "degraded";
    const current = this.live(key);
    if (!current) {
      this.entries.set(key, { value: "1", expiresAt: this.now() + ttlS * 1000 });
      return 1;
    }
    // Redis refuses INCR on a value that is not an integer. The expiry is left as it was.
    if (!/^-?\d+$/.test(current.value)) return "degraded";
    const next = Number(current.value) + 1;
    current.value = String(next);
    return next;
  }

  /** The entry if it exists and has not expired. Expired entries are removed on access. */
  private live(key: string): Entry | undefined {
    const now = this.now();
    this.calls += 1;
    if (this.calls % SWEEP_EVERY_CALLS === 0) this.sweep(now);
    const entry = this.entries.get(key);
    if (!entry) return undefined;
    if (entry.expiresAt <= now) {
      this.entries.delete(key);
      return undefined;
    }
    return entry;
  }

  private sweep(now: number): void {
    for (const [key, entry] of this.entries) if (entry.expiresAt <= now) this.entries.delete(key);
  }
}
