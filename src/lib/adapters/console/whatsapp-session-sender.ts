import "server-only";
import type { OutboundReply, SessionRecipient } from "@/lib/domain/whatsapp/auto-responder";
import { logger } from "@/lib/logger";
import type { SessionSendResult, WhatsAppSessionSender } from "@/lib/ports/whatsapp-inbound";

// Development fallback for automated WhatsApp replies (tech.md A5). Sends nothing and logs the reply
// kind only: never the recipient or the text.

export class ConsoleWhatsAppSessionSender implements WhatsAppSessionSender {
  async send(_recipient: SessionRecipient, reply: OutboundReply, signal?: AbortSignal): Promise<SessionSendResult> {
    if (signal?.aborted) return { ok: false, reason: "aborted" };
    logger.event("wa.console", { channel: "whatsapp", kind: `session_${reply.kind}`, state: "accepted", reason: "dev_console" });
    return { ok: true };
  }
}

/** Production without Cloud API credentials: replies are skipped, inbound buffering still works. */
export const unconfiguredSessionSender: WhatsAppSessionSender = {
  async send() {
    return { ok: false, reason: "not_configured", skipped: true };
  },
};
