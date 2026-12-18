// Stamp category options for the e-bond paper form (docs/03 section 8).
// Labels are the owner-confirmed portal dropdown values (T2.1).

export const STAMP_CATEGORIES = [
  { id: "non-judicial", label: "Non-Judicial Stamp" },
  { id: "judicial", label: "Judicial Stamp" },
  { id: "special-adhesive", label: "Special Adhesive Stamp" },
] as const satisfies readonly { id: string; label: string }[];

export type StampCategory = (typeof STAMP_CATEGORIES)[number];

export const STAMP_CATEGORY_IDS = ["non-judicial", "judicial", "special-adhesive"] as const;
export type StampCategoryId = (typeof STAMP_CATEGORY_IDS)[number];
