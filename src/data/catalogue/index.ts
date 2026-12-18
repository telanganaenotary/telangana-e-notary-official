import { AFFIDAVIT_ITEMS } from "./affidavits";
import { AGREEMENT_ITEMS } from "./agreements";
import { CATALOGUE_CATEGORIES } from "./categories";
import { DEED_ITEMS } from "./deeds";
import { NRI_ITEMS } from "./nri";
import type { CatalogueCategory, CatalogueItem, CatalogueKind } from "./types";

export const ALL_CATALOGUE_ITEMS: readonly CatalogueItem[] = [
  ...AFFIDAVIT_ITEMS,
  ...DEED_ITEMS,
  ...AGREEMENT_ITEMS,
  ...NRI_ITEMS,
];

export const CATALOGUE_ITEM_IDS: ReadonlySet<string> = new Set(ALL_CATALOGUE_ITEMS.map((i) => i.id));

const BY_ID: ReadonlyMap<string, CatalogueItem> = new Map(ALL_CATALOGUE_ITEMS.map((i) => [i.id, i]));

/** Items grouped by category ID, in source order. */
export function itemsByCategoryId(): Record<string, readonly CatalogueItem[]> {
  const out: Record<string, CatalogueItem[]> = {};
  for (const item of ALL_CATALOGUE_ITEMS) (out[item.categoryId] ??= []).push(item);
  return out;
}

export function getCategoryBySlug(kind: CatalogueKind, slug: string): CatalogueCategory | undefined {
  return CATALOGUE_CATEGORIES.find((c) => c.kind === kind && c.slug === slug);
}

export function getItem(id: string): CatalogueItem | undefined {
  return BY_ID.get(id);
}

export function kindOfItem(id: string): CatalogueKind | undefined {
  return BY_ID.get(id)?.kind;
}
