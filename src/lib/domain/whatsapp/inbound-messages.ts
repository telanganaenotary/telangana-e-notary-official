import { z } from "zod";
import { sanitizeText } from "@/lib/domain/enquiry/sanitize";
import { isStopKeyword } from "./inbound";

// Inbound customer messages from a Meta WhatsApp Cloud API webhook body (docs/04 A8.5), for the
// debounced email digest and the automated replies. Pure: no I/O, no hashing, no logging. Status
// receipts (`value.statuses[]`) are not messages and are handled by `classifyInbound` (inbound.ts).
//
// Identity is BSUID-safe. WhatsApp usernames (2026) can hide the phone number, and Meta then sends a
// business-scoped user ID (BSUID) instead. `senderKey` is the BSUID when there is one, otherwise the
// phone digits. Both are kept, so a reply can use `to` (phone) or `recipient` (BSUID).
//
// Media is never downloaded: an image, document, audio, video or sticker becomes one placeholder line.

/** Longest text kept per message, in code points. */
export const MAX_INBOUND_TEXT = 1000;
/** Longest contact name kept, in code points. */
const MAX_NAME = 80;
/** Messages handled from one webhook delivery. Meta normally sends one; the rest are ignored. */
export const MAX_MESSAGES_PER_DELIVERY = 20;

export type InboundKind = "text" | "interactive" | "button" | "media" | "location" | "contacts" | "unsupported";

export interface InboundMessage {
  /** Meta message id (`wamid...`). Embeds the sender's number in base64: never log it. */
  readonly id: string;
  /** BSUID if present, else phone digits. The canonical identity (hashed before it reaches Redis). */
  readonly senderKey: string;
  /** Phone number as digits without "+", or "" when Meta did not share it. */
  readonly phone: string;
  /** Business-scoped user ID, or "". */
  readonly bsuid: string;
  /** WhatsApp profile name, sanitised, or "". */
  readonly contactName: string;
  /** When the customer sent it, epoch milliseconds. */
  readonly sentAt: number;
  readonly kind: InboundKind;
  /** One clean line (or paragraph) for the digest email and keyword matching. */
  readonly text: string;
  /** Id of a tapped list row or reply button (`menu_services`, ...). */
  readonly menuId?: string;
  /** The whole message is an opt-out keyword (STOP). */
  readonly isStop: boolean;
}

const str = (max: number) => z.string().max(max);

const Caption = z.object({ caption: str(2000).optional() }).optional();

const Message = z.object({
  id: z.string().min(1).max(200),
  from: str(200).optional(),
  from_user_id: str(200).optional(),
  timestamp: z.union([z.string().max(20), z.number()]).optional(),
  type: str(40),
  text: z.object({ body: str(10_000) }).optional(),
  interactive: z
    .object({
      type: str(40).optional(),
      button_reply: z.object({ id: str(256), title: str(256) }).optional(),
      list_reply: z.object({ id: str(256), title: str(256) }).optional(),
    })
    .optional(),
  button: z.object({ text: str(256).optional(), payload: str(256).optional() }).optional(),
  image: Caption,
  document: Caption,
  video: Caption,
  audio: Caption,
  sticker: Caption,
});
type Message = z.infer<typeof Message>;

const Contact = z.object({
  wa_id: str(40).optional(),
  user_id: str(200).optional(),
  profile: z.object({ name: str(512).optional() }).optional(),
});
type Contact = z.infer<typeof Contact>;

const Webhook = z.object({
  object: z.literal("whatsapp_business_account"),
  entry: z
    .array(
      z.object({
        changes: z
          .array(
            z.object({
              field: str(80).optional(),
              value: z.object({ messages: z.array(z.unknown()).optional(), contacts: z.array(z.unknown()).optional() }).optional(),
            }),
          )
          .optional(),
      }),
    )
    .optional(),
});

const MEDIA_TYPES: ReadonlySet<string> = new Set(["image", "document", "audio", "video", "sticker"]);
/** Event types that carry nothing for the team: emoji reactions, number/BSUID changes, deleted messages. */
const IGNORED_TYPES: ReadonlySet<string> = new Set(["reaction", "system", "ephemeral", "request_welcome"]);
// ISO 3166 alpha-2, a dot, optional `ENT.`, then the opaque id (Meta: up to 128 alphanumerics).
const BSUID = /^[A-Z]{2}\.(?:ENT\.)?[A-Za-z0-9]{1,128}$/;

export interface NormalizeOptions {
  /** The Cloud API sender's own number, digits. Messages from it are ignored (self-loop guard). */
  readonly senderPhone?: string | undefined;
  readonly now?: () => Date;
}

/**
 * The customer messages in an untrusted webhook body, in delivery order. Accepts only
 * `object: "whatsapp_business_account"` and `changes[].field === "messages"`. Skips status receipts,
 * reactions, system events, items that do not parse, messages without any sender identity, and
 * messages from the sender itself. Never throws.
 */
export function extractInboundMessages(body: unknown, options: NormalizeOptions = {}): InboundMessage[] {
  const parsed = Webhook.safeParse(body);
  if (!parsed.success) return [];
  const now = options.now ?? (() => new Date());

  const out: InboundMessage[] = [];
  for (const entry of parsed.data.entry ?? []) {
    for (const change of entry.changes ?? []) {
      if (change.field !== "messages" || !change.value?.messages?.length) continue;
      const contacts = (change.value.contacts ?? []).flatMap((raw) => {
        const contact = Contact.safeParse(raw);
        return contact.success ? [contact.data] : [];
      });
      for (const raw of change.value.messages) {
        if (out.length >= MAX_MESSAGES_PER_DELIVERY) return out;
        const message = Message.safeParse(raw);
        if (!message.success) continue;
        const normalised = normaliseMessage(message.data, contacts, options.senderPhone, now);
        if (normalised) out.push(normalised);
      }
    }
  }
  return out;
}

/** Meta sends `from` as digits without "+". Anything else (a BSUID, garbage) is not a phone number. */
function digitsOf(value: string | undefined): string {
  const candidate = (value ?? "").replace(/^\+/, "");
  return /^\d{8,15}$/.test(candidate) ? candidate : "";
}

const bsuidOf = (value: string | undefined): string => (value && BSUID.test(value) ? value : "");

function cut(text: string, max: number): string {
  const points = Array.from(text);
  return points.length <= max ? text : `${points.slice(0, max - 1).join("").trimEnd()}\u2026`;
}

const clean = (value: string | undefined, max: number, multiline = false): string =>
  cut(sanitizeText(value ?? "", { multiline }), max);

function matchContact(contacts: readonly Contact[], phone: string, bsuid: string): Contact | undefined {
  return (
    contacts.find((c) => (bsuid && c.user_id === bsuid) || (phone && c.wa_id === phone)) ??
    (contacts.length === 1 ? contacts[0] : undefined)
  );
}

function normaliseMessage(
  message: Message,
  contacts: readonly Contact[],
  senderPhone: string | undefined,
  now: () => Date,
): InboundMessage | null {
  const type = message.type.toLowerCase();
  if (IGNORED_TYPES.has(type)) return null;

  const phone = digitsOf(message.from);
  const contact = matchContact(contacts, phone, bsuidOf(message.from_user_id) || bsuidOf(message.from));
  const bsuid = bsuidOf(message.from_user_id) || bsuidOf(contact?.user_id) || bsuidOf(message.from);
  const senderKey = bsuid || phone;
  if (!senderKey) return null;
  // Self-loop guard: never answer or forward the Cloud API sender's own messages.
  if (senderPhone && phone && phone === senderPhone.replace(/\D/g, "")) return null;

  const content = contentOf(message, type);
  if (!content) return null;

  const seconds = Number(message.timestamp);
  const sentAt = Number.isFinite(seconds) && seconds > 1_000_000_000 ? seconds * 1000 : now().getTime();

  return {
    id: message.id,
    senderKey,
    phone,
    bsuid,
    contactName: clean(contact?.profile?.name, MAX_NAME),
    sentAt,
    kind: content.kind,
    text: content.text,
    ...(content.menuId ? { menuId: content.menuId } : {}),
    isStop: content.kind === "text" && isStopKeyword(content.text),
  };
}

interface Content {
  readonly kind: InboundKind;
  readonly text: string;
  readonly menuId?: string;
}

function contentOf(message: Message, type: string): Content | null {
  if (type === "text") {
    const text = clean(message.text?.body, MAX_INBOUND_TEXT, true);
    return text ? { kind: "text", text } : null;
  }
  if (type === "interactive") {
    const reply = message.interactive?.button_reply ?? message.interactive?.list_reply;
    if (!reply) return { kind: "unsupported", text: "[Interactive message without a reply]" };
    const title = clean(reply.title, 80) || "(no title)";
    const id = clean(reply.id, 200);
    return { kind: "interactive", text: `[Menu tap] ${title}`, ...(id ? { menuId: id } : {}) };
  }
  if (type === "button") {
    const text = clean(message.button?.text, 200);
    return { kind: "button", text: text ? `[Button] ${text}` : "[Button tap]" };
  }
  if (MEDIA_TYPES.has(type)) {
    const caption = clean(captionOf(message, type), 500, true);
    const line = `[Media sent: ${type} \u2014 ask customer to share directly on support number]`;
    return { kind: "media", text: caption ? `${line}\nCaption: ${caption}` : line };
  }
  if (type === "location") return { kind: "location", text: "[Location shared \u2014 not stored]" };
  if (type === "contacts") return { kind: "contacts", text: "[Contact card shared \u2014 not stored]" };
  return { kind: "unsupported", text: `[Unsupported message type: ${type.replace(/[^a-z_]/g, "").slice(0, 30) || "unknown"}]` };
}

function captionOf(message: Message, type: string): string | undefined {
  switch (type) {
    case "image":
      return message.image?.caption;
    case "document":
      return message.document?.caption;
    case "video":
      return message.video?.caption;
    default:
      return undefined; // audio and stickers have no caption
  }
}
