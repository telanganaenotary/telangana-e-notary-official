import "server-only";
import { StaticServiceContentRepository } from "@/lib/adapters/fallback/static-service-content-repository";
import { SanityServiceContentRepository } from "@/lib/adapters/sanity/service-content-repository";
import type { ServiceContentRepository } from "@/lib/ports/service-content-repository";
import { isSanityConfigured } from "@/sanity/env";

// Composition root (structure.md A3): the only place routes and pages get adapters from.

let serviceContentRepository: ServiceContentRepository | undefined;

/** Sanity-backed when NEXT_PUBLIC_SANITY_PROJECT_ID is set, otherwise the built-in content. */
export function getServiceContentRepository(): ServiceContentRepository {
  serviceContentRepository ??= isSanityConfigured
    ? new SanityServiceContentRepository()
    : new StaticServiceContentRepository();
  return serviceContentRepository;
}
