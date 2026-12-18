import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { SERVICES_FALLBACK } from "@/data/services-fallback";
import type { CoreServiceContent } from "@/lib/domain/services/content-schema";
import { SERVICE_KEYS, type ServiceKey } from "@/lib/domain/services/keys";
import { mergeServiceContent } from "@/lib/domain/services/merge";
import { logger } from "@/lib/logger";
import type { ServiceContentRepository } from "@/lib/ports/service-content-repository";
import { isSanityConfigured } from "@/sanity/env";
import { readClient } from "./client";

// docs/03 A2.5. Anonymous read of the public dataset, published documents only.
export const CORE_SERVICES_QUERY = /* groq */ `*[_type == "coreService" && !(_id in path("drafts.**"))] | order(displayOrder asc) {
  "key": serviceKey, title, "slug": slug.current, shortDescription, description,
  turnaround{label, typicalWorkingDays},
  feeGuidance[]{label, payableTo, amountType, amountMin, amountMax, note}, feeNote,
  requiredProofs[]{label, necessity, note},
  faqs[]{question, answer},
  isActive, pausedMessage, displayOrder, seo{title, description}, _updatedAt
}`;

/** Tags every cache entry: the revalidate webhook expires `core-services` and `core-service:<key>`. */
export const CORE_SERVICES_TAG = "core-services";
export const coreServiceTag = (key: ServiceKey) => `core-service:${key}` as const;

const FETCH_TIMEOUT_MS = 5000;

interface CachedCoreServices {
  readonly services: readonly CoreServiceContent[];
  /** True when the Sanity read itself failed. Such an entry is cached briefly so it heals soon. */
  readonly degraded: boolean;
}

function statusCodeOf(error: unknown): number | undefined {
  if (typeof error !== "object" || error === null) return undefined;
  const code = (error as { statusCode?: unknown }).statusCode;
  return typeof code === "number" ? code : undefined;
}

/**
 * The only place that talks to Sanity. `'use cache'` makes the result a cache entry that is shared
 * by the 11 tagged routes, prerendered at build, and invalidated by `revalidateTag` from
 * /api/revalidate. Body runs on a cache fill only, so each log line below is once per fill.
 *
 * Cache lifetime (one `cacheLife` call per invocation):
 * - healthy read: 'days' (stale 5 min, revalidate 1 day, expire 1 week), the tech.md A8 profile.
 * - failed read (Sanity down or timed out): 'minutes' (stale 5 min, revalidate 1 min, expire 1 hour),
 *   so a fallback result self-heals within about a minute of the next visit (docs/01 A4.3).
 * Both profiles satisfy `ensureStatic = 'navigation'`, which rejects only `expire` under 5 minutes,
 * `stale` under 30 seconds or `revalidate` of 0.
 */
async function loadCoreServices(): Promise<CachedCoreServices> {
  "use cache";
  cacheTag(CORE_SERVICES_TAG, ...SERVICE_KEYS.map(coreServiceTag));

  let rawDocs: unknown[] = [];
  let degraded = false;
  try {
    const result: unknown = await readClient.fetch<unknown>(
      CORE_SERVICES_QUERY,
      {},
      { tag: "core-services", signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) },
    );
    if (Array.isArray(result)) {
      rawDocs = result;
    } else {
      degraded = true;
      logger.event("sanity.fallback", { reason: "unexpected_result", degraded: true });
    }
  } catch (error) {
    degraded = true;
    logger.event("sanity.fallback", { reason: "fetch_failed", code: statusCodeOf(error), degraded: true });
  }

  const { services, issues } = mergeServiceContent(rawDocs, SERVICES_FALLBACK);
  if (!degraded) {
    for (const issue of issues) {
      if (issue.kind === "invalid") {
        logger.event("sanity.coreService.invalid", { service: issue.key, reason: issue.zodPaths.join(",") });
      } else {
        logger.event("sanity.coreService.missing", { service: issue.key });
      }
    }
    if (issues.length > 0) {
      logger.event("sanity.fallback", { reason: "merge", kind: `${issues.length} of ${SERVICE_KEYS.length}` });
    }
  }

  if (degraded) cacheLife("minutes");
  else cacheLife("days");
  return { services, degraded };
}

let loggedUnconfigured = false;

export class SanityServiceContentRepository implements ServiceContentRepository {
  async listAll(): Promise<readonly CoreServiceContent[]> {
    if (!isSanityConfigured) {
      if (!loggedUnconfigured) {
        loggedUnconfigured = true;
        logger.event("sanity.fallback", { reason: "not_configured" });
      }
      return mergeServiceContent([], SERVICES_FALLBACK).services;
    }
    // loadCoreServices catches its own Sanity and merge failures, so this never rejects for them.
    // Framework signals raised during prerender are deliberately not caught here.
    return (await loadCoreServices()).services;
  }

  async getByKey(key: ServiceKey): Promise<CoreServiceContent | undefined> {
    const services = await this.listAll();
    return services.find((service) => service.key === key);
  }
}
