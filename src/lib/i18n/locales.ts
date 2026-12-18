// Locales (structure.md 4). `en` is the Phase 1 default with unprefixed URLs; `te` is Phase 2.

export const LOCALES = ["en"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";

/** BCP 47 tag used for `Intl` formatting per locale. */
export const INTL_LOCALE = { en: "en-IN" } as const satisfies Record<Locale, string>;

export const TIME_ZONE = "Asia/Kolkata";
