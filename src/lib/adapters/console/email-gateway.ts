import { logger } from "@/lib/logger";
import type { DeliveryOutcome, EmailMessage, NotificationGateway } from "@/lib/ports/notification-gateway";

// Development fallback for RESEND_API_KEY (tech.md A5). It sends nothing. It writes one redacted
// structured event through the logger: the template name and, where the message carries one, the
// enquiry ref. Recipients, names, phone numbers, email bodies and free text are never logged.

export class ConsoleEmailGateway implements NotificationGateway<"email"> {
  readonly channel = "email" as const;

  async send(message: EmailMessage, signal: AbortSignal): Promise<DeliveryOutcome> {
    const at = new Date().toISOString();
    try {
      if (signal.aborted) return { state: "failed", errorCode: "aborted", retryable: false, at };

      logger.event("email.console", {
        channel: "email",
        kind: message.template,
        ref: refOf(message),
        state: "accepted",
        reason: "dev_console",
      });
      return { state: "accepted", providerMessageId: `console:${message.idempotencyKey}`, at };
    } catch {
      return { state: "failed", errorCode: "console_error", retryable: false, at };
    }
  }
}

function refOf(message: EmailMessage): string | undefined {
  switch (message.template) {
    case "admin-enquiry":
      return message.data.record.ref;
    case "customer-ack":
      return message.data.ref;
    case "admin-wa-reply":
    case "admin-wa-digest":
      return undefined; // the sender's number and text are PII: nothing from this payload is logged
  }
}
