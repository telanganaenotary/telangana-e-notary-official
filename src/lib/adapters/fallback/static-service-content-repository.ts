import { SERVICES_FALLBACK } from "@/data/services-fallback";
import type { CoreServiceContent } from "@/lib/domain/services/content-schema";
import type { ServiceKey } from "@/lib/domain/services/keys";
import { mergeServiceContent, type FallbackContent } from "@/lib/domain/services/merge";
import type { ServiceContentRepository } from "@/lib/ports/service-content-repository";

/** Serves the built-in content (source: 'fallback'). Used when Sanity is not configured, and in tests. */
export class StaticServiceContentRepository implements ServiceContentRepository {
  private readonly services: readonly CoreServiceContent[];

  constructor(fallback: FallbackContent = SERVICES_FALLBACK) {
    // No documents: the merge yields the fallback for all 8 keys, sorted.
    this.services = mergeServiceContent([], fallback).services;
  }

  async listAll(): Promise<readonly CoreServiceContent[]> {
    return this.services;
  }

  async getByKey(key: ServiceKey): Promise<CoreServiceContent | undefined> {
    return this.services.find((service) => service.key === key);
  }
}
