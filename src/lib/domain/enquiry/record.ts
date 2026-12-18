import type { E164 } from "@/lib/phone";
import type { ServiceKey } from "@/lib/domain/services/keys";
import type { EnquiryRef } from "./reference";
import type { EnquiryRequest } from "./schema";
import { buildSummaryLines, type Residency, type SummaryLine } from "./summary-lines";

// The canonical, vendor-neutral enquiry (docs/03 A4.1). In Phase 1 it is rendered into the admin
// email (consent proof included). Phase 2's PostgreSQL table maps 1:1 to this interface.

export type TurnstileState = "verified" | "unverified_outage" | "test";

export interface EnquiryRecord {
  readonly ref: EnquiryRef;
  readonly service: ServiceKey;
  /** ISO UTC. */
  readonly submittedAt: string;
  readonly customer: {
    readonly fullName: string;
    readonly phoneE164: E164;
    readonly phoneCountry: string;
    readonly email?: string;
    readonly preferredContact: "call" | "whatsapp" | "email";
    readonly preferredLanguage: "en" | "te" | "hi" | "ur";
    readonly residency: Residency;
  };
  /** Human-readable lines (email body, 429/503 summary). */
  readonly summary: readonly SummaryLine[];
  /** The parsed union member's `details`. */
  readonly payload: EnquiryRequest["details"];
  readonly consent: {
    readonly accepted: true;
    readonly timestamp: string;
    readonly policyVersion: string;
    readonly noticeTextSha256: string;
    readonly whatsappOptIn: boolean;
    readonly bciAcknowledged: boolean;
  };
  readonly source: {
    readonly path: string;
    readonly utmSource?: string;
    readonly utmMedium?: string;
    readonly utmCampaign?: string;
  };
  readonly turnstile: TurnstileState;
  readonly schemaVersion: 1;
}

export interface BuildRecordOptions {
  readonly ref: EnquiryRef;
  readonly now: Date;
  /** SHA-256 hex of the exact short notice and consent labels rendered on the form (docs/05 A6.3). */
  readonly noticeTextSha256: string;
  readonly turnstile: TurnstileState;
}

/** Builds the record from a parsed request. Pure: the clock, ref and hash come from the caller. */
export function buildEnquiryRecord(request: EnquiryRequest, options: BuildRecordOptions): EnquiryRecord {
  const { contact, consent, meta } = request;
  const timestamp = options.now.toISOString();
  const bciAcknowledged = "bciAcknowledged" in request.details && request.details.bciAcknowledged === true;

  return {
    ref: options.ref,
    service: request.service,
    submittedAt: timestamp,
    customer: {
      fullName: contact.fullName,
      phoneE164: contact.phone.e164,
      phoneCountry: contact.phone.country,
      ...(contact.email ? { email: contact.email } : {}),
      preferredContact: contact.preferredContact,
      preferredLanguage: contact.preferredLanguage,
      residency: contact.residency,
    },
    summary: buildSummaryLines(request),
    payload: request.details,
    consent: {
      accepted: true,
      timestamp,
      policyVersion: consent.policyVersion,
      noticeTextSha256: options.noticeTextSha256,
      whatsappOptIn: consent.whatsappUpdates,
      bciAcknowledged,
    },
    source: {
      path: meta.sourcePath,
      ...(meta.utm?.source ? { utmSource: meta.utm.source } : {}),
      ...(meta.utm?.medium ? { utmMedium: meta.utm.medium } : {}),
      ...(meta.utm?.campaign ? { utmCampaign: meta.utm.campaign } : {}),
    },
    turnstile: options.turnstile,
    schemaVersion: 1,
  };
}
