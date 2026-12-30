import type { MetadataRoute } from "next";
import { getServiceContentRepository } from "@/lib/container";
import { absoluteUrl, allPublicPaths, servicePath, STATIC_PATHS } from "@/lib/seo/urls";

// The 67 public URLs (docs/06 1 plus /legality and /corporate-desk), never /studio or /api. Only the pages that read the CMS carry a
// `lastModified` (the service pages, the home page and /services). The rest are static code, and a
// made-up date would mislead crawlers.

function parse(value: string | undefined): Date | undefined {
  if (!value) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const services = await getServiceContentRepository().listAll();
  const modified = new Map<string, Date>();
  let latest: Date | undefined;
  for (const service of services) {
    const date = parse(service.updatedAt);
    if (!date) continue;
    modified.set(servicePath(service.key), date);
    if (!latest || date > latest) latest = date;
  }
  if (latest) {
    modified.set(STATIC_PATHS.home, latest);
    modified.set(STATIC_PATHS.services, latest);
  }

  return allPublicPaths().map((path) => {
    const lastModified = modified.get(path);
    return { url: absoluteUrl(path), ...(lastModified ? { lastModified } : {}) };
  });
}