// Public (browser-safe) environment, tech.md A5. Each `process.env.NEXT_PUBLIC_*` reference is
// written out in full so Next inlines it at build time; never read these through a dynamic key.
// Sanity identifiers live in src/sanity/env.ts.

/** Canonical origin, without a trailing slash. */
export const siteUrl: string = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/+$/, "");

/** Cloudflare's always-passes test key is the development default. */
export const turnstileSiteKey: string = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || "1x00000000000000000000AA";

/** `G-XXXXXXXXXX`. Set in the Production scope only; unset means GA4 is not loaded. */
export const gaMeasurementId: string | undefined = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || undefined;

/**
 * Google Tag Manager container ID (`GTM-XXXXXXX`). Set in the Production scope only. When set, GTM
 * is the loader and GA4 is configured inside the container; `gaMeasurementId` is then ignored so
 * page views are not counted twice. A value that is not a GTM ID is ignored.
 */
const rawGtmId = process.env.NEXT_PUBLIC_GTM_ID || "";
export const gtmId: string | undefined = /^GTM-[A-Z0-9]{4,12}$/.test(rawGtmId) ? rawGtmId : undefined;

/** True when either analytics loader is configured. */
export const analyticsEnabled: boolean = Boolean(gtmId || gaMeasurementId);
