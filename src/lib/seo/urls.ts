import { CATALOGUE_CATEGORIES, CATALOGUE_KIND_SEGMENTS, CATALOGUE_KINDS } from "@/data/catalogue/categories";
import type { CatalogueKind } from "@/data/catalogue/types";
import { MEESEVA_DEPARTMENT_IDS, type MeeSevaDepartmentId } from "@/data/meeseva/departments";
import { SERVICE_KEYS, type ServiceKey } from "@/lib/domain/services/keys";
import { siteUrl } from "@/lib/env/public";

// Canonical URLs and the public URL list (docs/06 1). Apex host, lowercase, hyphenated, no trailing
// slash, no query string. Path builders keep every internal link and canonical on one definition.

/** The 6 legal pages. The slug is the URL segment, permanent (docs/06 1). */
export const LEGAL_SLUGS = [
  "disclaimer",
  "privacy",
  "terms",
  "refund-policy",
  "service-delivery",
  "grievance",
] as const;
export type LegalSlug = (typeof LEGAL_SLUGS)[number];

/** Single-segment static pages, in docs/06 1 order. */
export const STATIC_PATHS = {
  home: "/",
  about: "/about",
  contact: "/contact",
  nriServices: "/nri-services",
  legality: "/legality",
  services: "/services",
  documents: "/documents",
  meesevaChecklist: "/meeseva-checklist",
} as const;

/** Corporate Legal Desk. Indexable and listed in allPublicPaths() and the sitemap (2026-12-31). */
export const CORPORATE_DESK_PATH = "/corporate-desk";

/** Absolute canonical URL for an internal path. `/` maps to the bare origin. */
export function absoluteUrl(path: string): string {
  if (!path.startsWith("/") || path.startsWith("//")) throw new Error(`absoluteUrl: "${path}" must be an internal path starting with a single "/".`);
  if (/[?#]/.test(path)) throw new Error(`absoluteUrl: "${path}" must not carry a query string or fragment (docs/06 1).`);
  return path === "/" ? siteUrl : `${siteUrl}${path.replace(/\/+$/, "")}`;
}

export const servicePath = (key: ServiceKey): string => `/services/${key}`;
export const documentKindPath = (kind: CatalogueKind): string => `/documents/${CATALOGUE_KIND_SEGMENTS[kind]}`;
export const documentCategoryPath = (kind: CatalogueKind, categorySlug: string): string => `${documentKindPath(kind)}/${categorySlug}`;
export const meesevaDepartmentPath = (id: MeeSevaDepartmentId): string => `${STATIC_PATHS.meesevaChecklist}/${id}`;
export const legalPath = (slug: LegalSlug): string => `/legal/${slug}`;

/**
 * Every indexable URL path (67: the 65 of docs/06 1 plus /legality and /corporate-desk), in the order of the docs/06 1 table.
 * Never includes /studio or /api. Used by the sitemap and the tests.
 */
export function allPublicPaths(): string[] {
  return [
    STATIC_PATHS.home,
    STATIC_PATHS.about,
    STATIC_PATHS.contact,
    STATIC_PATHS.nriServices,
    STATIC_PATHS.legality,
    CORPORATE_DESK_PATH,
    STATIC_PATHS.services,
    ...SERVICE_KEYS.map(servicePath),
    STATIC_PATHS.documents,
    ...CATALOGUE_KINDS.map(documentKindPath),
    ...CATALOGUE_KINDS.flatMap((kind) =>
      CATALOGUE_CATEGORIES.filter((c) => c.kind === kind)
        .toSorted((a, b) => a.order - b.order)
        .map((c) => documentCategoryPath(kind, c.slug)),
    ),
    STATIC_PATHS.meesevaChecklist,
    ...MEESEVA_DEPARTMENT_IDS.map(meesevaDepartmentPath),
    ...LEGAL_SLUGS.map(legalPath),
  ];
}
