import * as siteModule from "@/data/site";

// The owner's dedicated business number (tech.md A6). It is declared once, as a plain literal,
// in src/data/site.ts. The module is read as a plain object, so a missing export is neither a
// type error nor a bundler warning. If the constant is ever removed this returns undefined, and
// every page that could show a phone number omits it.
//
// Where it may appear (owner decision, 2026-12): the footer contact card and /contact, and nowhere
// else. The home page body, the /services pages and the home page JSON-LD never show it.

const E164 = /^\+[1-9]\d{7,14}$/;

export function readBusinessPhone(source: Readonly<Record<string, unknown>> = siteModule): string | undefined {
  const value = source["BUSINESS_PHONE_E164"];
  return typeof value === "string" && E164.test(value) ? value : undefined;
}

/**
 * Display form of an Indian E.164 number: country code, then two groups of five digits. Built from
 * the constant at render time so no second copy of the digits exists in the source. Any other
 * number is returned unchanged.
 */
export function formatBusinessPhone(e164: string): string {
  const m = /^\+91(\d{5})(\d{5})$/.exec(e164);
  return m ? `+91 ${m[1]} ${m[2]}` : e164;
}
