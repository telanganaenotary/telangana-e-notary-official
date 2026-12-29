import { whatsapp } from "@/content/en/whatsapp";
import { fillTemplate } from "@/lib/i18n/fill-template";
import type { WhatsAppDictionary, WhatsAppMenuTopic } from "@/lib/i18n/types";
import type { InboundMessage } from "./inbound-messages";

// Deterministic automated replies for the inbound WhatsApp line (docs/04 A8.5). Pure: static rules,
// no AI, no I/O. The webhook decides whether a reply may be sent (opt-out, cooldown); this module
// only decides what it says.
//
// - A tapped menu row (`menu_*`) always gets its answer, bypassing the free-text cooldown.
// - Free text is matched case-insensitively, in a fixed order (compliance answers first).
// - Anything unmatched, and greetings, get the interactive list menu.

export const MENU_IDS = {
  services: "menu_services",
  meeseva: "menu_meeseva",
  process: "menu_process_location",
  support: "menu_support",
} as const satisfies Record<WhatsAppMenuTopic, string>;

const TOPIC_BY_ID: ReadonlyMap<string, WhatsAppMenuTopic> = new Map(
  (Object.entries(MENU_IDS) as [WhatsAppMenuTopic, string][]).map(([topic, id]) => [id, topic]),
);

/** Meta limits for an interactive list message. */
export const WA_LIST_LIMITS = { header: 60, body: 1024, footer: 60, button: 20, rowTitle: 24, rowDescription: 72, rows: 10 } as const;
/** Meta limit for a text message body. */
export const WA_TEXT_MAX = 4096;

export interface ListRow {
  readonly id: string;
  readonly title: string;
  readonly description: string;
}

export type OutboundReply =
  | { readonly kind: "text"; readonly body: string }
  | {
      readonly kind: "list";
      readonly header: string;
      readonly body: string;
      readonly footer: string;
      readonly button: string;
      readonly sectionTitle: string;
      readonly rows: readonly ListRow[];
    };

export interface ResponderContext {
  /** Canonical origin, such as https://telanganaenotary.com. */
  readonly siteOrigin: string;
  /** Display form of the public support line, or undefined when no public number may be shown. */
  readonly supportPhoneDisplay?: string | undefined;
  readonly supportEmail: string;
  /** Office locality line, from src/data/site.ts. */
  readonly office: string;
  /** Support hours line, from src/content/en/common.ts. */
  readonly hours: string;
}

export type ReplyTopic =
  | `menu:${WhatsAppMenuTopic}`
  | "in_person_only"
  | "media"
  | "fees"
  | "meeseva"
  | "document_type"
  | "location"
  | "fallback_menu";

export interface ReplyDecision {
  readonly reply: OutboundReply;
  /** True for a tapped menu row: answered even inside the free-text cooldown. */
  readonly bypassCooldown: boolean;
  /** For logs (no customer text). */
  readonly topic: ReplyTopic;
}

type Matchable = Pick<InboundMessage, "kind" | "text" | "menuId" | "isStop">;

// Order matters: a message about "online notary fees" gets the in-person answer first.
const ONLINE = /\b(?:e-?sign(?:ature)?|esign|video(?:\s*call)?|remote(?:ly)?|virtual(?:ly)?)\b/i;
const ONLINE_WORD = /\bonline\b/i;
const NOTARY_CONTEXT = /\b(?:notar\w*|attest\w*|sign\w*|seal\w*|stamp\w*|affidavit\w*)\b/i;
const UPLOAD = /\b(?:upload\w*|attach\w*|send(?:ing)?\s+(?:you\s+)?(?:my\s+|the\s+)?(?:photo|pic|picture|scan|pdf|copy|copies|file|files|documents?|id))\b/i;
const FEES = /\b(?:fees?|price|prices|pricing|cost|costs|costing|charges?|rates?|how much|amount|payment)\b/i;
const MEESEVA = /\b(?:mee\s?seva|meeseva|checklists?|documents?\s+(?:required|needed)|(?:which|what|required)\s+documents?)\b/i;
const LOCATION = /\b(?:address|location|located|office|where|timings?|hours|open|opening|closed?|hyderabad|visit|directions?)\b/i;

const DOCUMENT_TYPES: readonly (readonly [RegExp, keyof WhatsAppDictionary["documentTypes"]])[] = [
  [/\baffidavits?\b/i, "affidavit"],
  [/\b(?:poa|gpa|spa|power\s+of\s+attorney)\b/i, "poa"],
  [/\b(?:rent(?:al)?|lease|agreements?)\b/i, "agreement"],
  [/\battest(?:ation|ed)?\b/i, "attestation"],
  [/\bdeeds?\b/i, "deed"],
  [/\bnotar(?:y|ies|ise|ize|ised|ized|isation|ization)\b/i, "notarisation"],
];

/** Fills every placeholder the copy can use. */
function fill(template: string, ctx: ResponderContext, copy: WhatsAppDictionary, extra: Record<string, string> = {}): string {
  const phoneLine = ctx.supportPhoneDisplay
    ? fillTemplate(copy.supportPhoneLine, { phone: ctx.supportPhoneDisplay })
    : fillTemplate(copy.noPhoneLine, { site: ctx.siteOrigin });
  const filled = fillTemplate(template, {
    site: ctx.siteOrigin,
    phoneLine,
    email: ctx.supportEmail,
    office: ctx.office,
    hours: ctx.hours,
    ...extra,
  });
  return filled.trim().slice(0, WA_TEXT_MAX);
}

const text = (body: string): OutboundReply => ({ kind: "text", body });

/** The interactive list menu: the fallback reply and the greeting reply. */
export function buildMenu(copy: WhatsAppDictionary = whatsapp): OutboundReply {
  const rows = (Object.keys(MENU_IDS) as WhatsAppMenuTopic[]).map((topic) => ({
    id: MENU_IDS[topic],
    title: copy.menu.rows[topic].title,
    description: copy.menu.rows[topic].description,
  }));
  return {
    kind: "list",
    header: copy.menu.header,
    body: copy.menu.body,
    footer: copy.menu.footer,
    button: copy.menu.button,
    sectionTitle: copy.menu.sectionTitle,
    rows,
  };
}

/** The answer for one menu topic. */
export function menuAnswer(topic: WhatsAppMenuTopic, ctx: ResponderContext, copy: WhatsAppDictionary = whatsapp): OutboundReply {
  return text(fill(copy.replies[topic], ctx, copy));
}

/** The one-a-day notice sent when the digest email cap is reached. */
export function capNotice(ctx: ResponderContext, copy: WhatsAppDictionary = whatsapp): OutboundReply {
  return text(fill(copy.replies.capNotice, ctx, copy));
}

/**
 * What to answer, or null when nothing should be sent (an opt-out). Deterministic: the same message
 * and context always give the same reply.
 */
export function decideAutoReply(message: Matchable, ctx: ResponderContext, copy: WhatsAppDictionary = whatsapp): ReplyDecision | null {
  if (message.isStop) return null;

  if (message.kind === "interactive") {
    const topic = message.menuId ? TOPIC_BY_ID.get(message.menuId) : undefined;
    if (topic) return { reply: menuAnswer(topic, ctx, copy), bypassCooldown: true, topic: `menu:${topic}` };
    return { reply: buildMenu(copy), bypassCooldown: false, topic: "fallback_menu" };
  }

  if (message.kind === "media" || message.kind === "location" || message.kind === "contacts") {
    return { reply: text(fill(copy.replies.media, ctx, copy)), bypassCooldown: false, topic: "media" };
  }
  if (message.kind === "unsupported") return { reply: buildMenu(copy), bypassCooldown: false, topic: "fallback_menu" };

  const body = message.text;
  const say = (template: string, topic: ReplyTopic, extra?: Record<string, string>): ReplyDecision => ({
    reply: text(fill(template, ctx, copy, extra)),
    bypassCooldown: false,
    topic,
  });

  if (ONLINE.test(body) || (ONLINE_WORD.test(body) && NOTARY_CONTEXT.test(body))) return say(copy.replies.inPersonOnly, "in_person_only");
  if (UPLOAD.test(body)) return say(copy.replies.media, "media");
  if (FEES.test(body)) return say(copy.replies.fees, "fees");
  if (MEESEVA.test(body)) return say(copy.replies.meesevaKeyword, "meeseva");
  const docType = DOCUMENT_TYPES.find(([pattern]) => pattern.test(body))?.[1];
  if (docType) return say(copy.replies.documentType, "document_type", { docType: copy.documentTypes[docType] });
  if (LOCATION.test(body)) return say(copy.replies.location, "location");

  return { reply: buildMenu(copy), bypassCooldown: false, topic: "fallback_menu" };
}

export interface SessionRecipient {
  /** Digits without "+", or "". */
  readonly phone: string;
  /** Business-scoped user ID, or "". */
  readonly bsuid: string;
}

/**
 * Graph API body for a free-form message inside the 24 h customer service window. Uses `to` when the
 * phone number is known and `recipient` (BSUID) when it is hidden. Null when there is no recipient.
 */
export function buildSessionMessagePayload(recipient: SessionRecipient, reply: OutboundReply): Record<string, unknown> | null {
  const address = /^\d{8,15}$/.test(recipient.phone)
    ? { to: recipient.phone }
    : recipient.bsuid
      ? { recipient: recipient.bsuid }
      : null;
  if (!address) return null;

  const base = { messaging_product: "whatsapp", recipient_type: "individual", ...address };
  if (reply.kind === "text") return { ...base, type: "text", text: { preview_url: false, body: reply.body.slice(0, WA_TEXT_MAX) } };

  const clip = (value: string, max: number) => Array.from(value).slice(0, max).join("");
  return {
    ...base,
    type: "interactive",
    interactive: {
      type: "list",
      header: { type: "text", text: clip(reply.header, WA_LIST_LIMITS.header) },
      body: { text: clip(reply.body, WA_LIST_LIMITS.body) },
      footer: { text: clip(reply.footer, WA_LIST_LIMITS.footer) },
      action: {
        button: clip(reply.button, WA_LIST_LIMITS.button),
        sections: [
          {
            title: clip(reply.sectionTitle, WA_LIST_LIMITS.rowTitle),
            rows: reply.rows.slice(0, WA_LIST_LIMITS.rows).map((row) => ({
              id: row.id.slice(0, 200),
              title: clip(row.title, WA_LIST_LIMITS.rowTitle),
              description: clip(row.description, WA_LIST_LIMITS.rowDescription),
            })),
          },
        ],
      },
    },
  };
}
