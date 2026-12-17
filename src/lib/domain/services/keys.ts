// The 8 core services (docs/03 §1). Slugs equal keys, permanently: changing one needs a
// code change plus a 308 redirect. Pure TypeScript: imported by next.config.ts, Studio and pages.

export const SERVICE_KEYS = [
  "e-bond-paper",
  "notarise-now",
  "document-drafting",
  "affidavit",
  "meeseva-application",
  "legal-suggestion",
  "hire-an-advocate",
  "advocate-notice",
] as const;
export type ServiceKey = (typeof SERVICE_KEYS)[number];

export const ADVOCATE_SERVICES = [
  "legal-suggestion",
  "hire-an-advocate",
  "advocate-notice",
] as const satisfies readonly ServiceKey[];

export const coreServiceDocId = (key: ServiceKey) => `coreService-${key}` as const;
export const serviceHref = (key: ServiceKey) => `/services/${key}` as const; // slug === key, permanently
