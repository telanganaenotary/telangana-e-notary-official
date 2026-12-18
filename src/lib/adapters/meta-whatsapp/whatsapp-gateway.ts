import "server-only";
import { runBounded } from "@/lib/adapters/shared/deadline";
import { toWaParam } from "@/lib/domain/enquiry/sanitize";
import { logger } from "@/lib/logger";
import { toMetaTo } from "@/lib/phone";
import type { DeliveryOutcome, NotificationGateway, WhatsAppMessage } from "@/lib/ports/notification-gateway";
import { STAGE1_PROVIDER_MS } from "@/lib/timeouts";
import { mapWhatsAppError } from "./errors";

// Meta WhatsApp Cloud API gateway (docs/04 A8.3). Native fetch, no SDK.
//   POST https://graph.facebook.com/{version}/{phoneNumberId}/messages
// A response with `messages[0].id` is `accepted`. Never throws. The recipient number, the template
// parameters and Meta's error text are never logged.
//
// Network failures and timeouts are NOT retryable: Meta has no idempotency key, so the request may
// already have been delivered, and the retry would send a second paid message. Only Meta error codes
// in docs/04 A8.6 mark a failure retryable.

export type WhatsAppTemplateName = WhatsAppMessage["template"];

export interface MetaWhatsAppGatewayOptions {
  readonly accessToken: string;
  readonly phoneNumberId: string;
  /** WHATSAPP_GRAPH_VERSION, such as `v23.0`. */
  readonly graphVersion: string;
  /** WHATSAPP_TEMPLATE_LANG, such as `en`. */
  readonly templateLang: string;
  /** The approved template name in Meta for each logical template. */
  readonly templateNames: Readonly<Record<WhatsAppTemplateName, string>>;
  readonly fetch?: typeof fetch;
  readonly timeoutMs?: number;
  readonly now?: () => Date;
}

interface GraphBody {
  readonly messages?: readonly { readonly id?: unknown }[];
  readonly error?: { readonly code?: unknown };
}

export class MetaWhatsAppGateway implements NotificationGateway<"whatsapp"> {
  readonly channel = "whatsapp" as const;
  private readonly options: MetaWhatsAppGatewayOptions;
  private readonly fetchImpl: typeof fetch;
  private readonly timeoutMs: number;
  private readonly now: () => Date;

  constructor(options: MetaWhatsAppGatewayOptions) {
    this.options = options;
    this.fetchImpl = options.fetch ?? ((input, init) => globalThis.fetch(input, init));
    this.timeoutMs = options.timeoutMs ?? STAGE1_PROVIDER_MS;
    this.now = options.now ?? (() => new Date());
  }

  async send(message: WhatsAppMessage, signal: AbortSignal): Promise<DeliveryOutcome> {
    const at = () => this.now().toISOString();
    const failed = (errorCode: string, retryable: boolean): DeliveryOutcome => ({ state: "failed", errorCode, retryable, at: at() });

    try {
      if (signal.aborted) return failed("aborted", false);

      const result = await runBounded(this.timeoutMs, (own) => this.post(message, own), signal);
      if (result.kind === "aborted") return failed("aborted", false);
      if (result.kind === "timeout") return this.log(message, failed("timeout", false), null);
      return this.interpret(message, result.value, at());
    } catch {
      if (signal.aborted) return failed("aborted", false);
      return this.log(message, failed("network", false), null);
    }
  }

  private async post(message: WhatsAppMessage, signal: AbortSignal): Promise<{ status: number; body: GraphBody | null }> {
    const { accessToken, phoneNumberId, graphVersion, templateLang, templateNames } = this.options;
    const url = `https://graph.facebook.com/${encodeURIComponent(graphVersion)}/${encodeURIComponent(phoneNumberId)}/messages`;
    const payload = {
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to: toMetaTo(message.toE164),
      type: "template",
      template: {
        name: templateNames[message.template],
        language: { code: templateLang },
        components: [
          {
            type: "body",
            parameters: message.params.map((param) => ({ type: "text", text: toWaParam(param.text) })),
          },
        ],
      },
    };

    const response = await this.fetchImpl(url, {
      method: "POST",
      headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal,
    });

    let body: GraphBody | null = null;
    try {
      const parsed: unknown = await response.json();
      if (typeof parsed === "object" && parsed !== null && !Array.isArray(parsed)) body = parsed as GraphBody;
    } catch {
      body = null; // an empty or non-JSON body: decided by the status below
    }
    return { status: response.status, body };
  }

  private interpret(message: WhatsAppMessage, response: { status: number; body: GraphBody | null }, at: string): DeliveryOutcome {
    const { status, body } = response;

    const id = body?.messages?.[0]?.id;
    if (status >= 200 && status < 300 && typeof id === "string" && id.length > 0) {
      return { state: "accepted", providerMessageId: id, at };
    }

    if (body?.error !== undefined) {
      const mapped = mapWhatsAppError(body.error.code);
      this.log(message, { state: "failed", errorCode: mapped.errorCode, retryable: mapped.retryable, at }, status, mapped.action);
      return { state: "failed", errorCode: mapped.errorCode, retryable: mapped.retryable, at };
    }

    // No Meta error object. A 5xx before Meta handled the request is a temporary fault; a 2xx without a
    // message id, or anything else, is permanent (it may have been sent, so it is never retried).
    const outcome: DeliveryOutcome =
      status >= 500
        ? { state: "failed", errorCode: `http_${status}`, retryable: true, at }
        : { state: "failed", errorCode: status >= 200 && status < 300 ? "no_message_id" : `http_${status}`, retryable: false, at };
    return this.log(message, outcome, status);
  }

  private log(message: WhatsAppMessage, outcome: DeliveryOutcome, status: number | null, action?: string): DeliveryOutcome {
    if (outcome.state === "failed") {
      logger.event(action === "log_param_format" ? "wa.param_format" : "wa.failed", {
        channel: "whatsapp",
        kind: message.template,
        reason: outcome.errorCode,
        code: status,
        tag: action,
      });
    }
    return outcome;
  }
}
