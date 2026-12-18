import type { EnquiryRecord } from "@/lib/domain/enquiry/record";
import type { EnquiryRef } from "@/lib/domain/enquiry/reference";
import type { Result } from "@/lib/result";
import type { DeliveryOutcome } from "./notification-gateway";

// Write port for enquiries (docs/03 A4). Phase 1 binds a no-op (`durable: false`). Phase 2 adds a
// separate read/admin port for the dashboard; this one does not change (docs/07).

export type RepoError = { readonly kind: "unavailable" | "rejected" | "timeout"; readonly code?: string };

/** Outcome of each of the four notifications. Kept here, not in record.ts, to avoid a circular import. */
export type DeliveryReport = Record<"adminEmail" | "adminWhatsApp" | "customerEmail" | "customerWhatsApp", DeliveryOutcome>;

export interface EnquiryRepository {
  /** Idempotent on `record.ref`. `durable` says whether the record now survives a process restart. */
  create(record: EnquiryRecord): Promise<Result<{ id: string; durable: boolean }, RepoError>>;
  updateDelivery(ref: EnquiryRef, delivery: DeliveryReport): Promise<Result<void, RepoError>>;
}
