import type { CoreServiceContent } from "../lib/domain/services/content-schema";
import { SERVICE_KEYS, coreServiceDocId, type ServiceKey } from "../lib/domain/services/keys";

// Builds the 8 coreService documents for seeding (docs/03 A3 rule 2). Pure, so it is unit-tested.
// Relative imports only: `sanity exec` loads this file without tsconfig path aliases.
//
// Shape notes:
// - Every Portable Text block writes `markDefs: []`. The website's content schema requires it
//   (annotations are disabled in the Studio, so there are never any).
// - Array members need `_key` and a `_type` so the Studio can edit them. The website's GROQ
//   projection selects named fields only, so these two never reach the content schema.

type FallbackEntry = Omit<CoreServiceContent, "source">;

export interface CoreServiceSeedDocument {
  readonly _id: string;
  readonly _type: "coreService";
  readonly serviceKey: ServiceKey;
  readonly slug: { readonly _type: "slug"; readonly current: ServiceKey };
  readonly [field: string]: unknown;
}

export function buildCoreServiceSeedDocument(key: ServiceKey, entry: FallbackEntry): CoreServiceSeedDocument {
  const { key: _key, slug: _slug, ...fields } = entry;
  void _key;
  void _slug;
  return {
    ...fields,
    _id: coreServiceDocId(key),
    _type: "coreService",
    serviceKey: key,
    slug: { _type: "slug", current: key },
    description: entry.description.map((block) => ({ ...block, markDefs: [] })),
    feeGuidance: entry.feeGuidance.map((line, index) => ({ ...line, _type: "feeLine", _key: `${key}-fee-${index + 1}` })),
    requiredProofs: entry.requiredProofs.map((proof, index) => ({
      ...proof,
      _type: "proofItem",
      _key: `${key}-proof-${index + 1}`,
    })),
    faqs: entry.faqs.map((item, index) => ({ ...item, _type: "faqItem", _key: `${key}-faq-${index + 1}` })),
  };
}

export function buildCoreServiceSeedDocuments(
  fallback: Readonly<Record<ServiceKey, FallbackEntry>>,
): CoreServiceSeedDocument[] {
  return SERVICE_KEYS.map((key) => buildCoreServiceSeedDocument(key, fallback[key]));
}
