import type { CoreServiceContent } from "@/lib/domain/services/content-schema";
import type { ServiceKey } from "@/lib/domain/services/keys";

// Port for the 8 core services (docs/03 A3, structure.md A3). Implementations never throw:
// any failure degrades to the static fallback. Contract suite:
// tests/contract/service-content-repository.contract.ts.
export interface ServiceContentRepository {
  /** Always exactly 8 entries, sorted by displayOrder, then SERVICE_KEYS order. Never throws. */
  listAll(): Promise<readonly CoreServiceContent[]>;
  /** Paused services are included (their pages stay 200). Never throws. Unknown key gives undefined. */
  getByKey(key: ServiceKey): Promise<CoreServiceContent | undefined>;
}
