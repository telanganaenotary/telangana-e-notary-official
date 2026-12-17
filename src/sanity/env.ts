// Public Sanity identifiers, safe for the Studio browser bundle (tech.md §5).
// No tokens: the datasets are public and the website reads anonymously.
// `process.env.NEXT_PUBLIC_*` must stay written out in full so Next inlines it at build time.

export const SANITY_API_VERSION = "2026-12-01";

export const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID ?? "";
export const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET || "development";

/** False when NEXT_PUBLIC_SANITY_PROJECT_ID is unset: the Studio shows a notice, the site uses fallback content. */
export const isSanityConfigured = /^[a-z0-9-]+$/.test(projectId);
