import { z } from "zod";
import type { InboundMessage, InboundKind } from "./inbound-messages";

// One buffered inbound message (Redis list entry, docs/04 A8.5). Holds only what the digest email
// needs. The Meta message id is not stored (it embeds the phone number and the email never shows it).

export interface BufferedMessage {
  readonly v: 1;
  /** When the customer sent it, epoch milliseconds. */
  readonly at: number;
  readonly kind: InboundKind;
  readonly text: string;
  /** Digits without "+", or "". */
  readonly phone: string;
  readonly bsuid: string;
  readonly name: string;
}

const KINDS = ["text", "interactive", "button", "media", "location", "contacts", "unsupported"] as const satisfies readonly InboundKind[];

const Entry = z.strictObject({
  v: z.literal(1),
  at: z.number().int().nonnegative(),
  kind: z.enum(KINDS),
  text: z.string().max(4000),
  phone: z.string().regex(/^(?:\d{8,15})?$/),
  bsuid: z.string().max(200),
  name: z.string().max(200),
});

export function toBufferedMessage(message: InboundMessage): BufferedMessage {
  return {
    v: 1,
    at: message.sentAt,
    kind: message.kind,
    text: message.text,
    phone: message.phone,
    bsuid: message.bsuid,
    name: message.contactName,
  };
}

export const serializeBufferedMessage = (entry: BufferedMessage): string => JSON.stringify(entry);

/** Parses one stored entry. Anything that does not fit is dropped (null), never thrown. */
export function parseBufferedMessage(raw: unknown): BufferedMessage | null {
  if (typeof raw !== "string") return null;
  try {
    const parsed = Entry.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}
