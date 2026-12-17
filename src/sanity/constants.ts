import { SERVICE_KEYS, coreServiceDocId } from "../lib/domain/services/keys";

// Studio constants. Files under src/sanity/** use relative imports so the Sanity CLI
// (schema extract, `sanity exec` seeding) resolves them without tsconfig path aliases.

export const CORE_SERVICE_TYPE = "coreService";

/** The 8 fixed document IDs, in canonical SERVICE_KEYS order: coreService-<serviceKey>. */
export const CORE_SERVICE_DOC_IDS = SERVICE_KEYS.map(coreServiceDocId);

/** Built-in document actions removed for coreService (docs/03 §2.4). */
export const GUARDED_ACTIONS: ReadonlySet<string> = new Set(["delete", "duplicate", "unpublish", "unpublishVersion"]);

/** Banner on every document (docs/03 §2.4). The datasets are public. */
export const PUBLIC_CONTENT_NOTICE = "Everything here is public on the internet. Never enter personal data.";

export const STUDIO_NOT_CONFIGURED = {
  title: "Sanity is not configured",
  body: "Set NEXT_PUBLIC_SANITY_PROJECT_ID and NEXT_PUBLIC_SANITY_DATASET, then rebuild. The public website keeps using its built-in service content until then.",
} as const;
