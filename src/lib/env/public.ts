// Public (browser-safe) environment, tech.md A5. Each `process.env.NEXT_PUBLIC_*` reference is
// written out in full so Next inlines it at build time; never read these through a dynamic key.
// Sanity identifiers live in src/sanity/env.ts.

/** Canonical origin, without a trailing slash. */
export const siteUrl: string = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/+$/, "");

/** Cloudflare's always-passes test key is the development default. */
export const turnstileSiteKey: string = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || "1x00000000000000000000AA";

/** `G-XXXXXXXXXX`. Set in the Production scope only; unset means GA4 is not loaded. */
export const gaMeasurementId: string | undefined = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || undefined;
