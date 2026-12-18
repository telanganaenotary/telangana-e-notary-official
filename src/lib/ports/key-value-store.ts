// Small key-value port for idempotency, dedup and WhatsApp cost caps (docs/03 A4, docs/04 A4.4).
// An adapter that cannot reach its store returns 'degraded' (or null for `get`) instead of throwing.

export interface KeyValueStore {
  /**
   * `SET key value NX EX ttlS`. True if this call created the key, false if it already existed.
   * Omit `ttlS` for a permanent key (`SET key value NX`), e.g. a WhatsApp opt-out. An explicit TTL that is
   * not a positive finite number is 'degraded'.
   */
  setIfAbsent(key: string, value: string, ttlS?: number): Promise<boolean | "degraded">;
  get(key: string): Promise<string | null>;
  /** `INCR` plus `EXPIRE` on first use. Returns the new count. */
  incr(key: string, ttlS: number): Promise<number | "degraded">;
}
