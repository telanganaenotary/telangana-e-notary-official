import "server-only";
import { toMetaTo } from "@/lib/phone";
import type { DeliveryOutcome, NotificationGateway, WhatsAppMessage } from "@/lib/ports/notification-gateway";
import { isTransientFailure, sendWhatsAppTemplate, type SendWhatsAppOptions } from "./client";

// Meta WhatsApp Cloud API gateway (docs/04 A8.3): the NotificationGateway port over
// `sendWhatsAppTemplate` (./client.ts), which owns the fetch, the per-attempt deadline, the single
// retry and the PII-free logging. Never throws.

export interface MetaWhatsAppGatewayOptions {
  readonly accessToken: string;
  readonly phoneNumberId: string;
  /** WHATSAPP_API_VERSION, such as `v25.0`. */
  readonly apiVersion: string;
  /** WHATSAPP_TEMPLATE_LANG, `en`. */
  readonly templateLang: string;
  readonly fetch?: typeof fetch;
  /** Default deadline of each attempt when the message does not set one. Default 8 s. */
  readonly attemptTimeoutMs?: number;
  readonly retryDelayMs?: number;
  readonly sleep?: SendWhatsAppOptions["sleep"];
  readonly hashMessageId?: (messageId: string) => string;
  readonly now?: () => Date;
}

export class MetaWhatsAppGateway implements NotificationGateway<"whatsapp"> {
  readonly channel = "whatsapp" as const;
  private readonly options: MetaWhatsAppGatewayOptions;
  private readonly now: () => Date;

  constructor(options: MetaWhatsAppGatewayOptions) {
    this.options = options;
    this.now = options.now ?? (() => new Date());
  }

  async send(message: WhatsAppMessage, signal: AbortSignal): Promise<DeliveryOutcome> {
    const at = () => this.now().toISOString();
    try {
      if (signal.aborted) return { state: "failed", errorCode: "aborted", retryable: false, at: at() };

      const { accessToken, phoneNumberId, apiVersion, templateLang } = this.options;
      const result = await sendWhatsAppTemplate(
        { accessToken, phoneNumberId, apiVersion, templateLang },
        { to: toMetaTo(message.toE164), template: message.template, params: message.params.map((param) => param.text) },
        {
          signal,
          attemptTimeoutMs: message.attemptTimeoutMs ?? this.options.attemptTimeoutMs,
          ...(this.options.retryDelayMs !== undefined ? { retryDelayMs: this.options.retryDelayMs } : {}),
          ...(this.options.fetch ? { fetch: this.options.fetch } : {}),
          ...(this.options.sleep ? { sleep: this.options.sleep } : {}),
          ...(this.options.hashMessageId ? { hashMessageId: this.options.hashMessageId } : {}),
        },
      );

      if (result.ok) return { state: "accepted", providerMessageId: result.messageId, at: at() };
      if (result.skipped) {
        return { state: "skipped", reason: result.reason === "invalid_recipient" ? "phone_type" : "not_configured", at: at() };
      }
      // The client already retried a transient failure once; `retryable` only reports its kind.
      return { state: "failed", errorCode: result.reason, retryable: isTransientFailure(result), at: at() };
    } catch {
      return { state: "failed", errorCode: "exception", retryable: false, at: at() };
    }
  }
}
