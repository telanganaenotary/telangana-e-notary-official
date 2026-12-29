import "server-only";
import type { OutboundReply, SessionRecipient } from "@/lib/domain/whatsapp/auto-responder";
import type { SessionSendResult, WhatsAppSessionSender } from "@/lib/ports/whatsapp-inbound";
import { WA_REPLY_ATTEMPT_TIMEOUT_MS } from "@/lib/timeouts";
import { sendWhatsAppSessionMessage, type SendWhatsAppOptions, type WhatsAppClientConfig } from "./client";

// Automated replies on the inbound line (docs/04 A8.5): free-form messages inside the 24 h customer
// service window, sent through the shared Graph API client. Never throws.

export interface MetaWhatsAppSessionSenderOptions extends Pick<WhatsAppClientConfig, "accessToken" | "phoneNumberId" | "apiVersion"> {
  readonly hashMessageId?: (id: string) => string;
  readonly fetch?: SendWhatsAppOptions["fetch"];
}

export class MetaWhatsAppSessionSender implements WhatsAppSessionSender {
  constructor(private readonly options: MetaWhatsAppSessionSenderOptions) {}

  async send(recipient: SessionRecipient, reply: OutboundReply, signal?: AbortSignal): Promise<SessionSendResult> {
    const result = await sendWhatsAppSessionMessage(this.options, recipient, reply, {
      attemptTimeoutMs: WA_REPLY_ATTEMPT_TIMEOUT_MS,
      ...(signal ? { signal } : {}),
      ...(this.options.hashMessageId ? { hashMessageId: this.options.hashMessageId } : {}),
      ...(this.options.fetch ? { fetch: this.options.fetch } : {}),
    });
    if (result.ok) return { ok: true };
    return { ok: false, reason: result.reason, ...(result.skipped ? { skipped: true } : {}) };
  }
}
