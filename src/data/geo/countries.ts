import { getCountries, type CountryCode } from "libphonenumber-js/min";

// Countries for the phone selector and `Contact.residency.country` (docs/03 A5.1).
// Uses the `min` metadata only: this module is bundled into the client forms.
// Display names come from Intl.DisplayNames in the UI, so no names are stored here.

export type { CountryCode };

/** Every ISO 3166-1 alpha-2 code libphonenumber-js knows, alphabetical. The library always returns some. */
export const ISO_COUNTRIES = [...getCountries()].sort() as [CountryCode, ...CountryCode[]];

/** Phone countries are the same set. Kept as its own name so the schema reads `z.enum(PHONE_COUNTRIES)`. */
export const PHONE_COUNTRIES = ISO_COUNTRIES;

/** Shown first in the country selector: India, then the main NRI destinations. */
export const PHONE_COUNTRIES_PRIORITY = ["IN", "AE", "US", "GB", "SA", "QA", "KW", "OM", "AU", "CA", "SG"] as const satisfies readonly CountryCode[];

export const DEFAULT_PHONE_COUNTRY = "IN" as const satisfies CountryCode;
