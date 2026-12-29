import { z } from "zod";
import { logger } from "@/lib/logger";
import { formatInternational } from "@/lib/phone";
import type { KeyValueStore } from "@/lib/ports/key-value-store";
import type { AdminWaDigestEmailData, NotificationGateway } from "@/lib/ports/notification-gateway";
import type { DigestFlushJob, DigestScheduler, WhatsAppDigestStore, WhatsAppSessionSender } from "@/lib/ports/whatsapp-inbound";
import { capNotice, decideAutoReply, type OutboundReply, type ReplyTopic, type ResponderContext, type SessionRecipient } from "./auto-responder";
import { toBufferedMessage, type BufferedMessage } from "./digest";
import type { InboundMessage } from "./inbound-messages";

// Inbound WhatsApp pipeline (docs/04 A8.5). Fault-isolated: every step fails on its own, logs a
// PII-free event, and never stops the webhook from answering Meta with 200.
//
//   webhook, before the 200:  dedupe -> STOP opt-out -> buffer -> schedule one delayed flush per
//                             debounce window -> decide replies (opt-out, cooldown)
//   webhook, after the 200:   inline flush (scheduler down) -> direct forward (store down) -> replies
//   flush callback:           drain atomically -> quota -> one digest email -> complete or restore
//
// Customer identity reaches the store only as HMACs: `senderId = hmac("wa-sender:" + senderKey)`.

export interface InboundConfig {
  /** ADMIN_ALERT_EMAIL: the digest and direct-forward recipients. */
  readonly adminEmails: readonly string[];
  readonly digestDelaySec: number;
  readonly digestDailyCap: number;
  readonly digestSenderDailyCap: number;
  readonly replyCooldownSec: number;
  readonly responder: ResponderContext;
}

export interface InboundDeps {
  readonly store: WhatsAppDigestStore;
  /** Null when QStash is not configured: each new window is flushed inline instead. */
  readonly scheduler: DigestScheduler | null;
  readonly sender: WhatsAppSessionSender;
  readonly email: NotificationGateway<"email">;
  /** Opt-out flags shared with the enquiry pipeline (`wa:optout:{hmac(digits)}`). */
  readonly kv: KeyValueStore;
  /** HMAC-SHA256 with LOG_HASH_SECRET. */
  readonly hmac: (value: string) => string;
  readonly now: () => Date;
  readonly config: InboundConfig;
}

export interface PlannedReply {
  readonly recipient: SessionRecipient;
  readonly reply: OutboundReply;
  readonly topic: ReplyTopic;
}

export interface InboundPlan {
  readonly replies: readonly PlannedReply[];
  /** Sender ids whose flush could not be scheduled: flushed right after the response. */
  readonly inlineFlushes: readonly string[];
  /** Messages the store could not buffer: emailed one by one so none is lost. */
  readonly forwards: readonly InboundMessage[];
}

const FlushJob = z.strictObject({ senderId: z.string().regex(/^[0-9a-f]{64}$/) });

/** The QStash job body, `{ senderId }` with a 64-hex HMAC. Null for anything else (never throws). */
export function parseFlushJob(raw: string): DigestFlushJob | null {
  try {
    const parsed = FlushJob.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export const senderIdOf = (hmac: (value: string) => string, senderKey: string): string => hmac(`wa-sender:${senderKey}`);
const optOutKey = (hmac: (value: string) => string, phone: string): string => `wa:optout:${hmac(phone)}`;

/** Runs before the webhook answers. Bounded by the store and scheduler deadlines. Never throws. */
export async function acceptInboundMessages(deps: InboundDeps, messages: readonly InboundMessage[]): Promise<InboundPlan> {
  const replies: PlannedReply[] = [];
  const inlineFlushes: string[] = [];
  const forwards: InboundMessage[] = [];
  const { digestDelaySec, replyCooldownSec, responder } = deps.config;

  for (const message of messages) {
    try {
      if (!(await deps.store.markMessageSeen(deps.hmac(`wamid:${message.id}`)))) {
        logger.event("wa.inbound.duplicate", { channel: "whatsapp", kind: message.kind });
        continue;
      }
      const senderId = senderIdOf(deps.hmac, message.senderKey);

      // Opt-outs are stored before answering: a lost STOP means a message to someone who refused.
      if (message.isStop && message.phone) {
        const stored = await deps.kv.setIfAbsent(optOutKey(deps.hmac, message.phone), "1");
        logger.event("wa.optout", stored === "degraded" ? { state: "degraded", degraded: true } : { state: "stored" }, stored === "degraded" ? "error" : "warn");
      }

      const buffered = await deps.store.bufferIncomingMessage(senderId, toBufferedMessage(message), digestDelaySec);
      if (!buffered.buffered) {
        forwards.push(message);
      } else if (buffered.shouldScheduleFlush) {
        const scheduled = deps.scheduler ? await deps.scheduler.schedule({ senderId }, digestDelaySec) : false;
        if (scheduled) {
          logger.event("wa.digest.scheduled", { channel: "whatsapp" });
        } else {
          // Free the window so the next message can try again, and flush this one right away.
          await deps.store.clearPendingFlush(senderId);
          if (!inlineFlushes.includes(senderId)) inlineFlushes.push(senderId);
        }
      }

      const decision = decideAutoReply(message, responder);
      if (!decision) continue;
      if (await isOptedOut(deps, message)) {
        logger.event("wa.autoreply", { channel: "whatsapp", kind: decision.topic, outcome: "skipped", reason: "opted_out" });
        continue;
      }
      if (!decision.bypassCooldown && !(await deps.store.shouldSendTextAutoReply(senderId, replyCooldownSec))) {
        logger.event("wa.autoreply", { channel: "whatsapp", kind: decision.topic, outcome: "skipped", reason: "cooldown" });
        continue;
      }
      replies.push({ recipient: { phone: message.phone, bsuid: message.bsuid }, reply: decision.reply, topic: decision.topic });
    } catch {
      // Defensive: ports never throw. One broken message must not stop the others.
      logger.event("wa.inbound.failed", { channel: "whatsapp", reason: "exception" }, "error");
    }
  }
  return { replies, inlineFlushes, forwards };
}

async function isOptedOut(deps: InboundDeps, message: Pick<InboundMessage, "phone" | "isStop">): Promise<boolean> {
  if (message.isStop) return true;
  if (!message.phone) return false;
  return (await deps.kv.get(optOutKey(deps.hmac, message.phone))) !== null;
}

/** Runs after the webhook answered (`after()`), inside `signal`'s budget. Never throws. */
export async function runInboundFollowUps(deps: InboundDeps, plan: InboundPlan, signal: AbortSignal): Promise<void> {
  // Leads first: the inline flushes and forwards carry the customer's words to the team.
  for (const senderId of plan.inlineFlushes) {
    if (signal.aborted) break;
    const outcome = await flushSenderDigest(deps, senderId, signal);
    logger.event("wa.digest.inline", { channel: "email", outcome: outcome.status });
  }
  for (const message of plan.forwards) {
    if (signal.aborted) break;
    await forwardDirect(deps, message, signal);
  }
  for (const planned of plan.replies) {
    if (signal.aborted) {
      logger.event("wa.autoreply", { channel: "whatsapp", kind: planned.topic, outcome: "skipped", reason: "deadline" });
      continue;
    }
    try {
      const result = await deps.sender.send(planned.recipient, planned.reply, signal);
      logger.event("wa.autoreply", {
        channel: "whatsapp",
        kind: planned.topic,
        outcome: result.ok ? "sent" : result.skipped ? "skipped" : "failed",
        reason: result.ok ? undefined : result.reason,
      });
    } catch {
      logger.event("wa.autoreply", { channel: "whatsapp", kind: planned.topic, outcome: "failed", reason: "exception" }, "error");
    }
  }
}

const displayPhone = (phone: string): string | undefined => (phone ? formatInternational(`+${phone}`) : undefined);

/** Store outage fallback: one plain-text admin email per message, the pre-digest behaviour. */
async function forwardDirect(deps: InboundDeps, message: InboundMessage, signal: AbortSignal): Promise<void> {
  try {
    const outcome = await deps.email.send(
      {
        channel: "email",
        template: "admin-wa-reply",
        to: deps.config.adminEmails,
        idempotencyKey: `wa-reply:${deps.hmac(`wamid:${message.id}`).slice(0, 48)}`,
        data: {
          from: displayPhone(message.phone) ?? "Hidden (WhatsApp username)",
          text: message.contactName ? `${message.contactName}: ${message.text}` : message.text,
        },
      },
      signal,
    );
    logger.event("wa.reply.forwarded", {
      channel: "email",
      outcome: outcome.state,
      reason: outcome.state === "skipped" ? outcome.reason : outcome.state === "failed" ? outcome.errorCode : undefined,
    });
  } catch {
    logger.event("wa.reply.forwarded", { channel: "email", outcome: "failed", reason: "exception" }, "error");
  }
}

export type FlushOutcome =
  | { readonly status: "sent"; readonly count: number }
  | { readonly status: "empty" }
  | { readonly status: "capped"; readonly reason: "daily_cap" | "sender_cap" }
  | { readonly status: "skipped"; readonly reason: string }
  | { readonly status: "store_unavailable" }
  | { readonly status: "email_failed"; readonly restored: boolean };

interface SenderMeta {
  readonly phone: string;
  readonly bsuid: string;
  readonly name: string;
}

/** The newest non-empty identity fields across the batch (a name can appear in a later message). */
function senderMeta(messages: readonly BufferedMessage[]): SenderMeta {
  const latest = <K extends keyof SenderMeta>(key: K): string => [...messages].reverse().find((m) => m[key])?.[key] ?? "";
  return { phone: latest("phone"), bsuid: latest("bsuid"), name: latest("name") };
}

/**
 * Emails one digest of everything buffered for `senderId`. A message arriving during the flush lands
 * in a fresh buffer and gets its own flush. On an email failure the batch is put back and the quota
 * refunded, so a retry sends it. A cap drops the batch (logged) and sends one polite notice a day.
 */
export async function flushSenderDigest(deps: InboundDeps, senderId: string, signal: AbortSignal): Promise<FlushOutcome> {
  const drain = await deps.store.drainBufferedMessages(senderId);
  if (!drain.ok) {
    logger.event("wa.digest.failed", { channel: "email", reason: "store_unavailable", degraded: true }, "error");
    return { status: "store_unavailable" };
  }
  if (drain.messages.length === 0 || drain.batchKey === null) {
    if (drain.batchKey) await deps.store.completeDrain(drain.batchKey);
    return { status: "empty" };
  }
  const { batchKey, messages } = drain;
  const now = deps.now();
  const meta = senderMeta(messages);

  const quota = await deps.store.consumeDigestEmailQuota(senderId, deps.config.digestDailyCap, deps.config.digestSenderDailyCap, now);
  if (!quota.allowed) {
    await deps.store.completeDrain(batchKey);
    logger.event("wa.digest.capped", { channel: "email", reason: quota.reason, code: messages.length });
    await sendCapNotice(deps, senderId, meta, now, signal);
    return { status: "capped", reason: quota.reason };
  }
  if (quota.degraded) logger.event("wa.digest.quota_unchecked", { channel: "email", degraded: true });

  const data: AdminWaDigestEmailData = {
    contactName: meta.name,
    phoneDisplay: displayPhone(meta.phone),
    messages: messages.map((m) => ({ at: m.at, text: m.text })),
    dropped: drain.dropped,
  };
  const outcome = await deps.email.send(
    {
      channel: "email",
      template: "admin-wa-digest",
      to: deps.config.adminEmails,
      idempotencyKey: `wa-digest:${deps.hmac(batchKey).slice(0, 48)}`,
      data,
    },
    signal,
  );

  if (outcome.state === "accepted") {
    await deps.store.completeDrain(batchKey);
    logger.event("wa.digest.sent", { channel: "email", outcome: "accepted", code: messages.length });
    return { status: "sent", count: messages.length };
  }
  if (outcome.state === "skipped") {
    await deps.store.completeDrain(batchKey);
    logger.event("wa.digest.sent", { channel: "email", outcome: "skipped", reason: outcome.reason });
    return { status: "skipped", reason: outcome.reason };
  }
  await deps.store.refundDigestEmailQuota(senderId, now);
  const restored = await deps.store.restoreDrain(senderId, batchKey);
  logger.event("wa.digest.failed", { channel: "email", reason: outcome.errorCode, outcome: restored ? "restored" : "lost" }, "error");
  return { status: "email_failed", restored };
}

async function sendCapNotice(deps: InboundDeps, senderId: string, meta: SenderMeta, now: Date, signal: AbortSignal): Promise<void> {
  try {
    if (!meta.phone && !meta.bsuid) return;
    if (meta.phone && (await deps.kv.get(optOutKey(deps.hmac, meta.phone))) !== null) return;
    if (!(await deps.store.markOncePerDay("capnote", senderId, now))) return;
    const result = await deps.sender.send({ phone: meta.phone, bsuid: meta.bsuid }, capNotice(deps.config.responder), signal);
    logger.event("wa.autoreply", { channel: "whatsapp", kind: "cap_notice", outcome: result.ok ? "sent" : "failed", reason: result.ok ? undefined : result.reason });
  } catch {
    logger.event("wa.autoreply", { channel: "whatsapp", kind: "cap_notice", outcome: "failed", reason: "exception" });
  }
}
