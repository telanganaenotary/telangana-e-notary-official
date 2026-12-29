import "server-only";
import type { DigestRedisClient } from "@/lib/adapters/upstash/whatsapp-digest-store";

// Development fallback for UPSTASH_REDIS_REST_* (tech.md A5): the subset of Redis that the WhatsApp
// digest store uses, in one process's memory, with TTLs. Not shared between serverless instances, so
// never used in production (the env parser requires Upstash there). Tests use it as the fake Redis.

type Value = { kind: "string"; value: string } | { kind: "list"; value: string[] };

export class MemoryRedis implements DigestRedisClient {
  private readonly data = new Map<string, Value>();
  private readonly expiresAt = new Map<string, number>();

  constructor(private readonly clock: () => number = () => Date.now()) {}

  /** Test helper: live keys. */
  keys(): string[] {
    for (const key of [...this.data.keys()]) this.live(key);
    return [...this.data.keys()];
  }

  /** Test helper: remaining TTL in seconds, or undefined when the key has none. */
  ttl(key: string): number | undefined {
    const at = this.expiresAt.get(key);
    return at === undefined ? undefined : Math.ceil((at - this.clock()) / 1000);
  }

  async set(key: string, value: string, options: { nx: true; ex: number }): Promise<unknown> {
    if (options.nx && this.live(key)) return null;
    this.data.set(key, { kind: "string", value });
    this.expiresAt.set(key, this.clock() + options.ex * 1000);
    return "OK";
  }

  async rpush(key: string, ...values: string[]): Promise<number> {
    const list = this.list(key, true);
    list.push(...values);
    return list.length;
  }

  async lpush(key: string, ...values: string[]): Promise<number> {
    const list = this.list(key, true);
    for (const value of values) list.unshift(value);
    return list.length;
  }

  async expire(key: string, seconds: number): Promise<unknown> {
    if (!this.live(key)) return 0;
    this.expiresAt.set(key, this.clock() + seconds * 1000);
    return 1;
  }

  async lset(key: string, index: number, value: string): Promise<unknown> {
    const list = this.list(key, false);
    if (!list || index < 0 || index >= list.length) throw new Error("ERR index out of range");
    list[index] = value;
    return "OK";
  }

  async lrem(key: string, count: number, value: string): Promise<unknown> {
    const list = this.list(key, false);
    if (!list) return 0;
    let removed = 0;
    for (let i = 0; i < list.length && (count === 0 || removed < count); ) {
      if (list[i] === value) {
        list.splice(i, 1);
        removed++;
      } else i++;
    }
    return removed;
  }

  async rename(source: string, destination: string): Promise<unknown> {
    const value = this.live(source);
    if (!value) throw new Error("ERR no such key");
    this.data.set(destination, value);
    const at = this.expiresAt.get(source);
    if (at === undefined) this.expiresAt.delete(destination);
    else this.expiresAt.set(destination, at);
    this.data.delete(source);
    this.expiresAt.delete(source);
    return "OK";
  }

  async del(...keys: string[]): Promise<unknown> {
    let removed = 0;
    for (const key of keys) {
      if (this.live(key)) removed++;
      this.data.delete(key);
      this.expiresAt.delete(key);
    }
    return removed;
  }

  async lrange(key: string, start: number, end: number): Promise<unknown[]> {
    const list = this.list(key, false) ?? [];
    const to = end < 0 ? list.length + end + 1 : end + 1;
    return list.slice(start, to);
  }

  async incr(key: string): Promise<number> {
    return this.add(key, 1);
  }

  async decr(key: string): Promise<number> {
    return this.add(key, -1);
  }

  async getdel(key: string): Promise<unknown> {
    const value = this.live(key);
    this.data.delete(key);
    this.expiresAt.delete(key);
    return value?.kind === "string" ? value.value : null;
  }

  private add(key: string, delta: number): number {
    const current = this.live(key);
    if (current && current.kind !== "string") throw new Error("WRONGTYPE");
    const next = Number(current?.value ?? 0) + delta;
    this.data.set(key, { kind: "string", value: String(next) });
    return next;
  }

  private list(key: string, create: true): string[];
  private list(key: string, create: false): string[] | undefined;
  private list(key: string, create: boolean): string[] | undefined {
    const current = this.live(key);
    if (current?.kind === "list") return current.value;
    if (current) throw new Error("WRONGTYPE");
    if (!create) return undefined;
    const value: string[] = [];
    this.data.set(key, { kind: "list", value });
    return value;
  }

  private live(key: string): Value | undefined {
    const at = this.expiresAt.get(key);
    if (at !== undefined && at <= this.clock()) {
      this.data.delete(key);
      this.expiresAt.delete(key);
      return undefined;
    }
    return this.data.get(key);
  }
}
