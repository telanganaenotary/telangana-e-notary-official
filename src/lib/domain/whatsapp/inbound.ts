import { z } from "zod";
import { sanitizeText } from "@/lib/domain/enquiry/sanitize";

// Meta WhatsApp Cloud API webhook body (docs/04 A8.5): Zod parse and classification into events.
// Pure: no I/O, no hashing, no logging. The route (src/app/api/whatsapp/webhook) verifies the
// signature and acts on the events. Zod objects here are non-strict, so unknown fields are ignored.
//
// Privacy: `status` events carry no phone number, and `stop` and `text` events carry the sender as
// digits only. Nothing here is ever logged.

const MetaMessage = z.object({
  id: z.string().min(1).max(200),
  from: z.string().max(40),
  type: z.string().max(40),
  text: z.object({ body: z.string().max(10_000) }).optional(),
});

const MetaStatus = z.object({
  status: z.string().max(40),
  errors: z
    .array(z.object({ code: z.union([z.number(), z.string()]).optional() }))
    .optional(),
});

const MetaValue = z.object({
  messages: z.array(z.unknown()).optional(),
  statuses: z.array(z.unknown()).optional(),
});

const MetaWebhook = z.object({
  entry: z.array(z.object({ changes: z.array(z.object({ value: MetaValue.optional() })).optional() })).optional(),
});

export type MessageStatus = "sent" | "delivered" | "read" | "failed";
const STATUSES: readonly string[] = ["sent", "delivered", "read", "failed"];

export type InboundEvent =
  | { readonly kind: "stop"; readonly messageId: string; /** Sender, digits only. */ readonly from: string }
  | { readonly kind: "text"; readonly messageId: string; readonly from: string; readonly text: string }
  | { readonly kind: "status"; readonly status: MessageStatus; readonly errorCode?: string };

/** Longest forwarded reply, in code points. Longer text is cut (the admin can read the rest in WhatsApp). */
export const MAX_FORWARDED_TEXT = 1000;

// A whole message that is only a keyword, ignoring case, surrounding punctuation and spacing.
// Deliberately not "cancel" or "end": those are ordinary replies about an enquiry.
const STOP_KEYWORDS: ReadonlySet<string> = new Set(["stop", "stop all", "stopall", "unsubscribe", "opt out", "optout", "quit"]);

/** True when the whole message is an opt-out keyword. Takes sanitised text. */
export function isStopKeyword(text: string): boolean {
  const normalised = text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
  return STOP_KEYWORDS.has(normalised);
}

/** Digits of a sender number, or null when it is not a plausible international number (8 to 15 digits). */
function senderDigits(from: string): string | null {
  const digits = from.replace(/\D/g, "");
  return digits.length >= 8 && digits.length <= 15 ? digits : null;
}

function truncateCodePoints(text: string, max: number): string {
  const points = Array.from(text);
  return points.length <= max ? text : points.slice(0, max).join("").trimEnd();
}

/**
 * Parses an untrusted webhook body and returns the events in it, in order. A body that is not a
 * Meta webhook, or an item that does not fit, is skipped and never throws. Non-text messages
 * (images, buttons, reactions) are ignored. Only sent, delivered, read and failed statuses are kept.
 */
export function classifyInbound(body: unknown): InboundEvent[] {
  const parsed = MetaWebhook.safeParse(body);
  if (!parsed.success) return [];

  const events: InboundEvent[] = [];
  for (const entry of parsed.data.entry ?? []) {
    for (const change of entry.changes ?? []) {
      for (const raw of change.value?.messages ?? []) {
        const event = classifyMessage(raw);
        if (event) events.push(event);
      }
      for (const raw of change.value?.statuses ?? []) {
        const event = classifyStatus(raw);
        if (event) events.push(event);
      }
    }
  }
  return events;
}

function classifyMessage(raw: unknown): InboundEvent | null {
  const message = MetaMessage.safeParse(raw);
  if (!message.success || message.data.type !== "text" || !message.data.text) return null;

  const from = senderDigits(message.data.from);
  if (!from) return null;

  const text = sanitizeText(message.data.text.body, { multiline: true });
  if (text === "") return null;

  if (isStopKeyword(text)) return { kind: "stop", messageId: message.data.id, from };
  return { kind: "text", messageId: message.data.id, from, text: truncateCodePoints(text, MAX_FORWARDED_TEXT) };
}

function classifyStatus(raw: unknown): InboundEvent | null {
  const status = MetaStatus.safeParse(raw);
  if (!status.success || !STATUSES.includes(status.data.status)) return null;

  const code = status.data.errors?.[0]?.code;
  return {
    kind: "status",
    status: status.data.status as MessageStatus,
    ...(code === undefined ? {} : { errorCode: String(code) }),
  };
}
