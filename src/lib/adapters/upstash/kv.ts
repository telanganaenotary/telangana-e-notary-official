import "server-only";
import { runBounded } from "@/lib/adapters/shared/deadline";
import { logger } from "@/lib/logger";
import type { KeyValueStore } from "@/lib/ports/key-value-store";
import { UPSTASH_MS } from "@/lib/timeouts";

// Upstash KeyValueStore (docs/03 A4, docs/04 A4.4). Any error or timeout returns 'degraded'
// (null for `get`) and logs `kv.degraded` with the operation name only, never key or value.
//
// The Redis client MUST be created with `automaticDeserialization: false`, otherwise `get` turns
// the string "12" into the number 12. The container does this.

/** The Redis commands this adapter uses. `Redis` from @upstash/redis satisfies it; tests pass a fake. */
export interface KvClient {
  set(key: string, value: string, options: { nx: true; ex: number } | { nx: true }): Promise<unknown>;
  get(key: string): Promise<unknown>;
  incr(key: string): Promise<number>;
  expire(key: string, seconds: number): Promise<unknown>;
}

export interface UpstashKeyValueStoreOptions {
  readonly redis: KvClient;
  /** Per-operation deadline. Defaults to UPSTASH_MS. */
  readonly timeoutMs?: number;
}

const validTtl = (ttlS: number): boolean => Number.isFinite(ttlS) && ttlS > 0;

export class UpstashKeyValueStore implements KeyValueStore {
  private readonly redis: KvClient;
  private readonly timeoutMs: number;

  constructor(options: UpstashKeyValueStoreOptions) {
    this.redis = options.redis;
    this.timeoutMs = options.timeoutMs ?? UPSTASH_MS;
  }

  async setIfAbsent(key: string, value: string, ttlS?: number): Promise<boolean | "degraded"> {
    if (ttlS !== undefined && !validTtl(ttlS)) return "degraded";
    const result = await this.attempt("set", async () => {
      // No `ex` for a permanent key.
      const reply = await this.redis.set(key, value, ttlS === undefined ? { nx: true } : { nx: true, ex: Math.ceil(ttlS) });
      return reply === "OK";
    });
    return result === DEGRADED ? "degraded" : result;
  }

  async get(key: string): Promise<string | null> {
    const result = await this.attempt("get", async () => {
      const reply = await this.redis.get(key);
      return reply === null || reply === undefined ? null : String(reply);
    });
    return result === DEGRADED ? null : result;
  }

  /** INCR, then EXPIRE only when this call created the key (count 1). One deadline covers both calls. */
  async incr(key: string, ttlS: number): Promise<number | "degraded"> {
    if (!validTtl(ttlS)) return "degraded";
    const result = await this.attempt("incr", async () => {
      const count = await this.redis.incr(key);
      if (count === 1) await this.redis.expire(key, Math.ceil(ttlS));
      return count;
    });
    return result === DEGRADED ? "degraded" : result;
  }

  private async attempt<T>(operation: string, run: () => Promise<T>): Promise<T | typeof DEGRADED> {
    try {
      const result = await runBounded(this.timeoutMs, run);
      if (result.kind === "done") return result.value;
      return this.degrade(operation, "timeout");
    } catch {
      return this.degrade(operation, "error");
    }
  }

  private degrade(operation: string, reason: "timeout" | "error"): typeof DEGRADED {
    logger.event("kv.degraded", { kind: operation, reason, degraded: true });
    return DEGRADED;
  }
}

const DEGRADED = Symbol("degraded");
