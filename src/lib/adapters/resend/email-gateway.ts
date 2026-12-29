import "server-only";
import { runBounded } from "@/lib/adapters/shared/deadline";
import { sanitizeText, toEmailSubject } from "@/lib/domain/enquiry/sanitize";
import { renderWhatsAppDigestEmail } from "@/lib/domain/whatsapp/digest-email";
import { logger } from "@/lib/logger";
import { formatInternational } from "@/lib/phone";
import type { DeliveryOutcome, EmailMessage, NotificationGateway } from "@/lib/ports/notification-gateway";
import { STAGE1_PROVIDER_MS } from "@/lib/timeouts";

// Resend EmailGateway (docs/04 A7).
//   admin-enquiry   to = ADMIN_ALERT_EMAIL, bcc = ADMIN_ARCHIVE_EMAIL when set, Reply-To = customer email
//   customer-ack    to = the customer only, never a BCC, Reply-To = EMAIL_REPLY_TO
//   admin-wa-reply  plain text only, no BCC (a forwarded WhatsApp reply)
//   admin-wa-digest text plus small HTML, no BCC (debounced digest of inbound WhatsApp messages)
// `Idempotency-Key` is the message's key ({ref}:{template}). Never throws. The React Email templates
// are loaded with dynamic import() so the plain-text path (the WhatsApp webhook) does not pull them in.

export interface EmailPayload {
  readonly from: string;
  readonly to: readonly string[];
  readonly bcc?: readonly string[];
  readonly replyTo?: string;
  readonly subject: string;
  /** Absent for plain-text messages. */
  readonly html?: string;
  readonly text: string;
}

export type EmailSendResult =
  | { readonly ok: true; readonly id: string }
  | { readonly ok: false; readonly name: string; readonly statusCode: number | null };

/** Sends one email. Tests inject a fake. Rejects only when the request is aborted or fails unexpectedly. */
export type EmailSender = (
  payload: EmailPayload,
  request: { readonly idempotencyKey: string; readonly signal: AbortSignal },
) => Promise<EmailSendResult>;

/** The production sender: the `resend` SDK, loaded on first use. */
export function createResendSender(apiKey: string): EmailSender {
  let client: Promise<InstanceType<(typeof import("resend"))["Resend"]>> | undefined;
  return async (payload, { idempotencyKey, signal }) => {
    client ??= import("resend").then(({ Resend }) => new Resend(apiKey));
    const resend = await client;
    const response = await resend.emails.send(
      {
        from: payload.from,
        to: [...payload.to],
        ...(payload.bcc ? { bcc: [...payload.bcc] } : {}),
        ...(payload.replyTo ? { replyTo: payload.replyTo } : {}),
        subject: payload.subject,
        ...(payload.html ? { html: payload.html } : {}),
        text: payload.text,
      },
      { idempotencyKey, signal },
    );
    if (response.error) return { ok: false, name: response.error.name, statusCode: response.error.statusCode };
    return { ok: true, id: response.data.id };
  };
}

export interface ResendEmailGatewayOptions {
  readonly sender: EmailSender;
  /** EMAIL_FROM, such as `Telangana e-Notary <noreply@mail.example.com>`. */
  readonly from: string;
  /** EMAIL_REPLY_TO: the Reply-To of customer emails. */
  readonly replyTo: string;
  /** Deadline for render plus send. Defaults to STAGE1_PROVIDER_MS (Stage 2 uses the same 7 s). */
  readonly timeoutMs?: number;
  readonly now?: () => Date;
}

/** Plain-text forward of a WhatsApp reply is cut to this many characters. */
const WA_REPLY_MAX_CHARS = 2000;
/** Resend 4xx answers worth another attempt: rate limit and a concurrent request with the same key. */
const RETRYABLE_NAMES = new Set(["rate_limit_exceeded", "concurrent_idempotent_requests"]);

export class ResendEmailGateway implements NotificationGateway<"email"> {
  readonly channel = "email" as const;
  private readonly options: ResendEmailGatewayOptions;
  private readonly timeoutMs: number;
  private readonly now: () => Date;

  constructor(options: ResendEmailGatewayOptions) {
    this.options = options;
    this.timeoutMs = options.timeoutMs ?? STAGE1_PROVIDER_MS;
    this.now = options.now ?? (() => new Date());
  }

  async send(message: EmailMessage, signal: AbortSignal): Promise<DeliveryOutcome> {
    const at = () => this.now().toISOString();
    const failed = (errorCode: string, retryable: boolean): DeliveryOutcome => ({ state: "failed", errorCode, retryable, at: at() });

    try {
      if (signal.aborted) return failed("aborted", false);

      const result = await runBounded(
        this.timeoutMs,
        async (own) => {
          const payload = await this.compose(message);
          return this.options.sender(payload, { idempotencyKey: message.idempotencyKey, signal: own });
        },
        signal,
      );

      if (result.kind === "aborted") return failed("aborted", false);
      if (result.kind === "timeout") return this.fail(message, "timeout", true, null, at());

      const sent = result.value;
      if (sent.ok) return { state: "accepted", providerMessageId: sent.id, at: at() };
      return this.fail(message, `resend_${safeName(sent.name)}`, isRetryable(sent), sent.statusCode, at());
    } catch (error) {
      if (signal.aborted) return failed("aborted", false);
      const code = error instanceof RenderError ? "render_error" : "exception";
      return this.fail(message, code, false, null, at());
    }
  }

  private fail(message: EmailMessage, errorCode: string, retryable: boolean, status: number | null, at: string): DeliveryOutcome {
    // Template name and codes only: never recipients, names or bodies.
    logger.event("email.failed", { channel: "email", kind: message.template, reason: errorCode, code: status });
    return { state: "failed", errorCode, retryable, at };
  }

  private async compose(message: EmailMessage): Promise<EmailPayload> {
    const { from, replyTo } = this.options;
    switch (message.template) {
      case "admin-enquiry": {
        const rendered = await loadTemplate(async () => (await import("@/emails/admin-enquiry")).renderAdminEnquiryEmail(message.data));
        const customerEmail = message.data.record.customer.email;
        return {
          from,
          to: message.to,
          ...(message.bcc && message.bcc.length > 0 ? { bcc: message.bcc } : {}),
          ...(customerEmail ? { replyTo: customerEmail } : {}),
          ...rendered,
        };
      }
      case "customer-ack": {
        const rendered = await loadTemplate(async () => (await import("@/emails/customer-ack")).renderCustomerAckEmail(message.data));
        // Never a BCC on a customer email, whatever the message carries.
        return { from, to: message.to, replyTo, ...rendered };
      }
      case "admin-wa-reply": {
        const sender = sanitizeText(message.data.from);
        const body = sanitizeText(message.data.text, { multiline: true }).slice(0, WA_REPLY_MAX_CHARS);
        return {
          from,
          to: message.to,
          subject: toEmailSubject("WhatsApp reply received"),
          text: `From: ${formatInternational(sender)}\n\n${body}\n`,
        };
      }
      case "admin-wa-digest": {
        // Pure string rendering: no React Email import on the WhatsApp paths.
        return { from, to: message.to, ...renderWhatsAppDigestEmail(message.data) };
      }
    }
  }
}

class RenderError extends Error {}

async function loadTemplate<T>(load: () => Promise<T>): Promise<T> {
  try {
    return await load();
  } catch (error) {
    throw new RenderError("email template failed", { cause: error });
  }
}

const safeName = (name: string): string => name.toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 60) || "error";

/** 429 (except daily or monthly quota), 5xx and a request that never got an HTTP answer. */
function isRetryable(error: { readonly name: string; readonly statusCode: number | null }): boolean {
  if (RETRYABLE_NAMES.has(error.name)) return true;
  if (error.name.includes("quota")) return false;
  return error.statusCode === null || error.statusCode >= 500 || error.statusCode === 429;
}
