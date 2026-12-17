// MeeSeva department IDs (docs/03 §7). id === URL slug, permanently.
// DAY 3: the full directory (titles, intros, services, checklists, MEESEVA_REVIEWED_ON) is added
// in this file; these IDs stay the single source for redirects, Zod enums and generateStaticParams.
// The `police` split from source section 9 still needs owner confirmation (docs/03 §7).

export const MEESEVA_DEPARTMENT_IDS = [
  "revenue",
  "civil-supplies",
  "municipal-administration",
  "registration-stamps",
  "election",
  "education-employment",
  "utilities",
  "police",
  "labour-industries-other",
] as const;
export type MeeSevaDepartmentId = (typeof MEESEVA_DEPARTMENT_IDS)[number];
