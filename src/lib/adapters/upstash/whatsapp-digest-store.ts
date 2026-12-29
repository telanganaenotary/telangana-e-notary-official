import "server-only";
import { runBounded } from "@/lib/adapters/shared/deadline";
import { parseBufferedMessage, serializeBufferedMessage, type BufferedMessage } from "@/lib/domain/whatsapp/digest";
import { logger } from "@/lib/logger";
import type { BufferResult, DrainResult, QuotaDecision, WhatsAppDigestStore } from "@/lib/ports/whatsapp-inbound";
import { UPSTASH_MS } from "@/lib/timeouts";

// Redis buffer, dedup, cooldown and quota guard for the inbound WhatsApp digest (docs/04 A8.5).
// Every key has a TTL. Each method is one bounded unit (UPSTASH_MS) and never throws: a failure is
// logged as `kv.degraded` with the operation name only, then fails open or closed as documented on
// the port. The Redis client must be created with `automaticDeserialization: false`.
//
//   wa:seen:{msg}                 1, EX 86400 NX            duplicate Meta deliveries
//   wa:reply_cd:{sender}          1, EX cooldown NX         one free-text auto-reply per window
//   wa:buf:{sender}               list, EX 86400            buffered entries (JSON), max 30
//   wa:buf_dropped:{sender}       counter, EX 86400         entries trimmed by the cap
//   wa:pending:{sender}           1, EX delay+30 NX         a flush is scheduled
//   wa:proc:{sender}:{ts}:{rand}  list (renamed buffer)     a batch being emailed
//   wa:email_day:{YYYY-MM-DD}     counter, EX 90000         digest emails today, all senders (UTC)
//   wa:sender_day:{sender}:{date} counter, EX 90000         digest emails today, this sender
//   wa:{marker}:{sender}:{date}   1, EX 90000 NX            once-a-day markers (cap notice)

/** The Redis commands used here. `Redis` from @upstash/redis satisfies it; dev and tests use MemoryRedis. */
export interface DigestRedisClient {
  set(key: string, value: string, options: { nx: true; ex: number }): Promise<unknown>;
  rpush(key: string, ...values: string[]): Promise<number>;
  lpush(key: string, ...values: string[]): Promise<number>;
  expire(key: string, seconds: number): Promise<unknown>;
  lset(key: string, index: number, value: string): Promise<unknown>;
  lrem(key: string, count: number, value: string): Promise<unknown>;
  rename(source: string, destination: string): Promise<unknown>;
  del(...keys: string[]): Promise<unknown>;
  lrange(key: string, start: number, end: number): Promise<unknown[]>;
  incr(key: string): Promise<number>;
  decr(key: string): Promise<number>;
  getdel(key: string): Promise<unknown>;
}

export const DIGEST_KEY_TTL_S = 86_400;
const QUOTA_TTL_S = 90_000;
/** Most entries kept per sender: the first 5 and the latest 25. */
export const MAX_BUFFERED_PER_SENDER = 30;
const KEEP_HEAD = 5;
const TRIMMED = "__wa_trimmed__";

export interface UpstashWhatsAppDigestStoreOptions {
  readonly redis: DigestRedisClient;
  readonly timeoutMs?: number;
  /** Batch key suffix; injectable for tests. */
  readonly batchSuffix?: () => string;
}

const utcDay = (now: Date): string => now.toISOString().slice(0, 10);
const FAILED = Symbol("failed");

export class UpstashWhatsAppDigestStore implements WhatsAppDigestStore {
  private readonly redis: DigestRedisClient;
  private readonly timeoutMs: number;
  private readonly batchSuffix: () => string;

  constructor(options: UpstashWhatsAppDigestStoreOptions) {
    this.redis = options.redis;
    this.timeoutMs = options.timeoutMs ?? UPSTASH_MS;
    this.batchSuffix = options.batchSuffix ?? (() => `${Date.now()}:${globalThis.crypto.randomUUID().slice(0, 8)}`);
  }

  async markMessageSeen(messageId: string): Promise<boolean> {
    const result = await this.attempt("wa_seen", async () => (await this.redis.set(`wa:seen:${messageId}`, "1", { nx: true, ex: DIGEST_KEY_TTL_S })) === "OK");
    return result === FAILED ? true : result; // fail open: a duplicate digest line beats a lost message
  }

  async shouldSendTextAutoReply(senderId: string, cooldownSec: number): Promise<boolean> {
    const ex = Math.max(1, Math.ceil(cooldownSec));
    const result = await this.attempt("wa_reply_cd", async () => (await this.redis.set(`wa:reply_cd:${senderId}`, "1", { nx: true, ex })) === "OK");
    return result === FAILED ? false : result; // fail closed: no reply spam while the store is down
  }

  async bufferIncomingMessage(senderId: string, entry: BufferedMessage, delaySec: number): Promise<BufferResult> {
    const buf = `wa:buf:${senderId}`;
    const pushed = await this.attempt("wa_buffer", async () => {
      const length = await this.redis.rpush(buf, serializeBufferedMessage(entry));
      await this.redis.expire(buf, DIGEST_KEY_TTL_S);
      if (length > MAX_BUFFERED_PER_SENDER) {
        // One push adds one entry, so removing index 5 keeps the first 5 and the latest 25.
        await this.redis.lset(buf, KEEP_HEAD, TRIMMED);
        await this.redis.lrem(buf, 1, TRIMMED);
        const dropped = `wa:buf_dropped:${senderId}`;
        await this.redis.incr(dropped);
        await this.redis.expire(dropped, DIGEST_KEY_TTL_S);
      }
      return true;
    });
    if (pushed === FAILED) return { buffered: false, shouldScheduleFlush: false };

    const ex = Math.max(1, Math.ceil(delaySec)) + 30;
    const opened = await this.attempt("wa_pending", async () => (await this.redis.set(`wa:pending:${senderId}`, "1", { nx: true, ex })) === "OK");
    // If the marker cannot be read, schedule anyway: an extra flush finds an empty buffer and skips.
    return { buffered: true, shouldScheduleFlush: opened === FAILED ? true : opened };
  }

  async clearPendingFlush(senderId: string): Promise<void> {
    await this.attempt("wa_pending_clear", async () => this.redis.del(`wa:pending:${senderId}`));
  }

  async drainBufferedMessages(senderId: string): Promise<DrainResult> {
    const batchKey = `wa:proc:${senderId}:${this.batchSuffix()}`;
    const result = await this.attempt("wa_drain", async () => {
      // Pending first, then RENAME. A message arriving between the two opens a new window and
      // schedules its own flush; if the RENAME then takes it, that later flush finds nothing.
      // The other order could strand a message in a buffer with no flush scheduled.
      await this.redis.del(`wa:pending:${senderId}`);
      try {
        await this.redis.rename(`wa:buf:${senderId}`, batchKey);
      } catch (error) {
        if (error instanceof Error && /no such key/i.test(error.message)) return { empty: true as const };
        throw error;
      }
      const raw = await this.redis.lrange(batchKey, 0, -1);
      const dropped = Number(await this.redis.getdel(`wa:buf_dropped:${senderId}`)) || 0;
      return { empty: false as const, raw, dropped };
    });
    if (result === FAILED) return { ok: false };
    if (result.empty) return { ok: true, messages: [], dropped: 0, batchKey: null };

    const messages = result.raw.flatMap((item) => {
      const parsed = parseBufferedMessage(item);
      return parsed ? [parsed] : [];
    });
    return { ok: true, messages, dropped: result.dropped, batchKey };
  }

  async completeDrain(batchKey: string): Promise<void> {
    await this.attempt("wa_drain_done", async () => this.redis.del(batchKey));
  }

  async restoreDrain(senderId: string, batchKey: string): Promise<boolean> {
    const buf = `wa:buf:${senderId}`;
    const result = await this.attempt("wa_drain_restore", async () => {
      const raw = (await this.redis.lrange(batchKey, 0, -1)).filter((item): item is string => typeof item === "string");
      // LPUSH inserts each value at the head in turn, so pushing the batch reversed puts it back in
      // order, ahead of anything that arrived during the failed flush.
      if (raw.length > 0) await this.redis.lpush(buf, ...[...raw].reverse());
      await this.redis.expire(buf, DIGEST_KEY_TTL_S);
      await this.redis.del(batchKey);
      return true;
    });
    return result !== FAILED;
  }

  async consumeDigestEmailQuota(senderId: string, dailyCap: number, senderDailyCap: number, now: Date): Promise<QuotaDecision> {
    const day = utcDay(now);
    const globalKey = `wa:email_day:${day}`;
    const senderKey = `wa:sender_day:${senderId}:${day}`;
    const result = await this.attempt("wa_quota", async (): Promise<QuotaDecision> => {
      const total = await this.redis.incr(globalKey);
      if (total === 1) await this.redis.expire(globalKey, QUOTA_TTL_S);
      if (total > dailyCap) {
        await this.redis.decr(globalKey);
        return { allowed: false, reason: "daily_cap" };
      }
      const own = await this.redis.incr(senderKey);
      if (own === 1) await this.redis.expire(senderKey, QUOTA_TTL_S);
      if (own > senderDailyCap) {
        await this.redis.decr(senderKey);
        await this.redis.decr(globalKey);
        return { allowed: false, reason: "sender_cap" };
      }
      return { allowed: true };
    });
    // Fail open: the batch is already drained, and Resend enforces its own quota.
    return result === FAILED ? { allowed: true, degraded: true } : result;
  }

  async refundDigestEmailQuota(senderId: string, now: Date): Promise<void> {
    const day = utcDay(now);
    await this.attempt("wa_quota_refund", async () => {
      await this.redis.decr(`wa:sender_day:${senderId}:${day}`);
      await this.redis.decr(`wa:email_day:${day}`);
    });
  }

  async markOncePerDay(marker: string, senderId: string, now: Date): Promise<boolean> {
    const key = `wa:${marker.replace(/[^a-z_]/g, "")}:${senderId}:${utcDay(now)}`;
    const result = await this.attempt("wa_once", async () => (await this.redis.set(key, "1", { nx: true, ex: QUOTA_TTL_S })) === "OK");
    return result === FAILED ? false : result;
  }

  private async attempt<T>(operation: string, run: () => Promise<T>): Promise<T | typeof FAILED> {
    try {
      const result = await runBounded(this.timeoutMs, run);
      if (result.kind === "done") return result.value;
      logger.event("kv.degraded", { kind: operation, reason: "timeout", degraded: true });
    } catch {
      logger.event("kv.degraded", { kind: operation, reason: "error", degraded: true });
    }
    return FAILED;
  }
}
