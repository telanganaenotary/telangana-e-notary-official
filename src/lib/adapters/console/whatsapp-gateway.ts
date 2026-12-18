import { logger } from "@/lib/logger";
import type { DeliveryOutcome, NotificationGateway, WhatsAppMessage } from "@/lib/ports/notification-gateway";

// Development fallback for WHATSAPP_ACCESS_TOKEN (tech.md A5). It sends nothing. It writes one
// redacted structured event with the template name only. The recipient number and the template
// parameters (name, phone, location) are never logged.

export class ConsoleWhatsAppGateway implements NotificationGateway<"whatsapp"> {
  readonly channel = "whatsapp" as const;

  async send(message: WhatsAppMessage, signal: AbortSignal): Promise<DeliveryOutcome> {
    const at = new Date().toISOString();
    try {
      if (signal.aborted) return { state: "failed", errorCode: "aborted", retryable: false, at };

      logger.event("wa.console", {
        channel: "whatsapp",
        kind: message.template,
        state: "accepted",
        reason: "dev_console",
      });
      return { state: "accepted", providerMessageId: `console:${message.idempotencyKey}`, at };
    } catch {
      return { state: "failed", errorCode: "console_error", retryable: false, at };
    }
  }
}
