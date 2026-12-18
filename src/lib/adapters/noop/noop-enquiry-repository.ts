import type { EnquiryRecord } from "@/lib/domain/enquiry/record";
import type { EnquiryRepository, RepoError } from "@/lib/ports/enquiry-repository";
import { ok, type Result } from "@/lib/result";

// Phase 1 binding of EnquiryRepository (docs/03 A4, docs/07 A1). Phase 1 has no enquiry persistence:
// the admin email is the record. `durable: false` tells the pipeline that nothing survives a restart.
// Idempotent on `ref` by construction (it stores nothing), and it never fails.

export class NoOpEnquiryRepository implements EnquiryRepository {
  async create(record: EnquiryRecord): Promise<Result<{ id: string; durable: boolean }, RepoError>> {
    return ok({ id: record.ref, durable: false });
  }

  async updateDelivery(): Promise<Result<void, RepoError>> {
    return ok(undefined);
  }
}
