import type { EnquiryRecord } from "@/lib/domain/enquiry/record";
import type { EnquiryRef } from "@/lib/domain/enquiry/reference";
import type { EnquiryServiceKey } from "@/lib/domain/enquiry/schema";
import type { WhatsAppTemplateName } from "@/lib/domain/whatsapp/templates";
import type { E164 } from "@/lib/phone";

// Outbound notifications (docs/03 A4). Adapters implement `NotificationGateway` for one channel and
// never throw: every failure becomes a `DeliveryOutcome`.

export type Channel = "email" | "whatsapp";

/** Data for the admin alert: the full record, consent proof included. No delivery status. */
export interface AdminEnquiryEmailData {
  readonly record: EnquiryRecord;
}

/** Data for the customer acknowledgement. */
export interface CustomerAckEmailData {
  readonly ref: EnquiryRef;
  readonly service: EnquiryServiceKey;
  readonly serviceLabel: string;
  /** First word of the customer's name, for the greeting. */
  readonly firstName: string;
  readonly preferredLanguage: "en" | "te" | "hi" | "ur";
}

/** Plain-text forward of an inbound WhatsApp reply to the admin (T7.4). Sender in international format. */
export interface AdminWaReplyEmailData {
  readonly from: string;
  readonly text: string;
}

/** Debounced digest of one sender's buffered WhatsApp messages (docs/04 A8.5). Oldest message first. */
export interface AdminWaDigestEmailData {
  /** WhatsApp profile name, or "". */
  readonly contactName: string;
  /** Sender in international format, or undefined when hidden (BSUID only). */
  readonly phoneDisplay?: string | undefined;
  readonly messages: readonly { readonly at: number; readonly text: string }[];
  /** Messages trimmed from the buffer by the per-sender cap. */
  readonly dropped: number;
}

export type EmailTemplateData = AdminEnquiryEmailData | CustomerAckEmailData | AdminWaReplyEmailData | AdminWaDigestEmailData;

interface EmailBase {
  readonly channel: "email";
  readonly to: readonly string[];
  /** Set only on `admin-enquiry`, from ADMIN_ARCHIVE_EMAIL. Never on customer emails. */
  readonly bcc?: readonly string[];
  readonly idempotencyKey: string;
}

export type EmailMessage =
  | (EmailBase & { readonly template: "admin-enquiry"; readonly data: AdminEnquiryEmailData })
  | (EmailBase & { readonly template: "customer-ack"; readonly data: CustomerAckEmailData })
  | (EmailBase & { readonly template: "admin-wa-reply"; readonly data: AdminWaReplyEmailData })
  | (EmailBase & { readonly template: "admin-wa-digest"; readonly data: AdminWaDigestEmailData });

/** One positional template parameter. Build the text with `sanitizeTemplateParam` (src/lib/domain/whatsapp/templates.ts). */
export interface WhatsAppParam {
  readonly type: "text";
  readonly text: string;
}

export interface WhatsAppMessage {
  readonly channel: "whatsapp";
  readonly toE164: E164;
  readonly template: WhatsAppTemplateName;
  readonly params: readonly WhatsAppParam[];
  readonly idempotencyKey: string;
  /** Deadline of each provider attempt, when the caller's stage needs a shorter one than the default. */
  readonly attemptTimeoutMs?: number;
}

export type OutboundMessage = EmailMessage | WhatsAppMessage;

/** Why a message was deliberately not sent. */
export type SkipReason =
  | "not_configured" // no recipient or credentials (local fallback)
  | "request_not_accepted" // the enquiry was not a fresh 200 (defensive: Stage 2 only runs after one)
  | "no_email" // customer gave no email address
  | "disabled" // WHATSAPP_CUSTOMER_ENABLED is off
  | "no_opt_in" // customer did not tick the WhatsApp box
  | "turnstile_not_verified" // verification outage or test token: protect the paid channel
  | "country_not_allowed" // outside WHATSAPP_CUSTOMER_COUNTRIES
  | "phone_type" // not a mobile number
  | "recently_messaged" // this number already got a message in the last 24 h
  | "opted_out" // customer replied STOP
  | "daily_cap" // WHATSAPP_DAILY_CAP_* reached
  | "store_unavailable"; // the key-value store could not confirm the cost caps

export type DeliveryOutcome =
  | { readonly state: "accepted"; readonly providerMessageId: string; readonly at: string }
  | { readonly state: "failed"; readonly errorCode: string; readonly retryable: boolean; readonly at: string }
  | { readonly state: "skipped"; readonly reason: SkipReason; readonly at: string };

export interface NotificationGateway<C extends Channel = Channel> {
  readonly channel: C;
  /** Never throws. An aborted signal gives `failed`. */
  send(message: Extract<OutboundMessage, { channel: C }>, signal: AbortSignal): Promise<DeliveryOutcome>;
}
