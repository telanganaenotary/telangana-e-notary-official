import type { CatalogueCategory, CatalogueKind } from "./types";

// URL segment per catalogue kind (docs/06 §1: /documents/[kind]).
export const CATALOGUE_KIND_SEGMENTS = {
  affidavit: "affidavits",
  deed: "deeds",
  agreement: "agreements",
  nri: "nri",
} as const satisfies Record<CatalogueKind, string>;
export type CatalogueKindSegment = (typeof CATALOGUE_KIND_SEGMENTS)[CatalogueKind];

/** Kind order for /documents tabs and generateStaticParams. */
export const CATALOGUE_KINDS = ["affidavit", "deed", "agreement", "nri"] as const satisfies readonly CatalogueKind[];

/**
 * The 30 category hubs (14 affidavit + 5 deed + 10 agreement + 1 NRI; docs/03 §6).
 *
 * DAY 3 STUB: entered from the reference PDFs on Day 3 (`check:catalogue` then enforces the counts).
 * While empty, every /documents/<kind>/<anything> URL 308-redirects to /documents/<kind>, which is
 * correct because no hub page exists yet. Filling this array is the only change Day 3 needs here:
 * the redirect allowlists and generateStaticParams both derive from it.
 */
export const CATALOGUE_CATEGORIES: readonly CatalogueCategory[] = [];

/** Category slugs per kind, in display order. Single source for redirects and generateStaticParams. */
export function categorySlugsByKind(): Record<CatalogueKind, readonly string[]> {
  const out: Record<CatalogueKind, string[]> = { affidavit: [], deed: [], agreement: [], nri: [] };
  for (const c of [...CATALOGUE_CATEGORIES].sort((a, b) => a.order - b.order)) out[c.kind].push(c.slug);
  return out;
}
