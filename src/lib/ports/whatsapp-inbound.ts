import type { OutboundReply, SessionRecipient } from "@/lib/domain/whatsapp/auto-responder";
import type { BufferedMessage } from "@/lib/domain/whatsapp/digest";

// Ports of the inbound WhatsApp webhook and the debounced digest (docs/04 A8.5). Adapters never
// throw across these boundaries. Every `senderId` and `messageId` passed here is already an HMAC
// (LOG_HASH_SECRET), so the Redis key space holds no phone number, BSUID or wamid in clear.

export interface BufferResult {
  /** The entry is in the buffer. False when the store failed: the caller forwards it directly. */
  readonly buffered: boolean;
  /** This message opened a new debounce window: schedule exactly one flush. */
  readonly shouldScheduleFlush: boolean;
}

export type DrainResult =
  | {
      readonly ok: true;
      /** Oldest first. Entries that fail to parse are dropped. */
      readonly messages: readonly BufferedMessage[];
      /** Messages trimmed by the per-sender buffer cap since the last drain. */
      readonly dropped: number;
      /** The renamed list holding this batch until `completeDrain` or `restoreDrain`. Null when empty. */
      readonly batchKey: string | null;
    }
  | { readonly ok: false };

export type QuotaDecision =
  | { readonly allowed: true; /** The store failed and the cap was not enforced (fail open). */ readonly degraded?: boolean }
  | { readonly allowed: false; readonly reason: "daily_cap" | "sender_cap" };

export interface WhatsAppDigestStore {
  /** `SET wa:seen:{id} 1 EX 86400 NX`. False for a duplicate delivery. True (fail open) when the store fails. */
  markMessageSeen(messageId: string): Promise<boolean>;
  /** `SET wa:reply_cd:{sender} 1 EX {cooldown} NX`. False (fail closed) when the store fails. */
  shouldSendTextAutoReply(senderId: string, cooldownSec: number): Promise<boolean>;
  /** RPUSH plus TTL, per-sender cap, then `SET wa:pending:{sender} NX EX {delay + 30}`. */
  bufferIncomingMessage(senderId: string, entry: BufferedMessage, delaySec: number): Promise<BufferResult>;
  /** Deletes `wa:pending:{sender}` so the next message can schedule a flush again. */
  clearPendingFlush(senderId: string): Promise<void>;
  /** Atomically moves the buffer aside (RENAME) and reads it. Messages arriving meanwhile start a new buffer. */
  drainBufferedMessages(senderId: string): Promise<DrainResult>;
  /** Deletes a drained batch once its email was accepted. */
  completeDrain(batchKey: string): Promise<void>;
  /** Puts a drained batch back at the front of the buffer (email failed). True when restored. */
  restoreDrain(senderId: string, batchKey: string): Promise<boolean>;
  /** Consumes one digest email from the global and per-sender UTC-day caps. */
  consumeDigestEmailQuota(senderId: string, dailyCap: number, senderDailyCap: number, now: Date): Promise<QuotaDecision>;
  /** Gives back a quota unit after the email failed. */
  refundDigestEmailQuota(senderId: string, now: Date): Promise<void>;
  /** True the first time per sender per UTC day for this marker (e.g. the cap notice). */
  markOncePerDay(marker: string, senderId: string, now: Date): Promise<boolean>;
}

/** Body of the delayed flush job. Only the hashed sender id: no phone, BSUID or name leaves Redis. */
export interface DigestFlushJob {
  readonly senderId: string;
}

export interface DigestScheduler {
  /** Publishes one delayed flush. False on any failure (never throws). */
  schedule(job: DigestFlushJob, delaySec: number): Promise<boolean>;
}

export interface FlushSignatureVerifier {
  /** Verifies the `Upstash-Signature` JWT over the raw body and the flush URL. False on any failure. */
  verify(signature: string | null, rawBody: string): Promise<boolean>;
}

export type SessionSendResult = { readonly ok: true } | { readonly ok: false; readonly reason: string; readonly skipped?: boolean };

export interface WhatsAppSessionSender {
  /** Sends one free-form reply inside the 24 h customer service window. Never throws. */
  send(recipient: SessionRecipient, reply: OutboundReply, signal?: AbortSignal): Promise<SessionSendResult>;
}
