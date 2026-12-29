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

/** Every public business number declared in src/data/site.ts, in display order. */
export function readBusinessPhones(source: Readonly<Record<string, unknown>> = siteModule): string[] {
  return ["BUSINESS_PHONE_E164", "BUSINESS_PHONE_2_E164"]
    .map((key) => source[key])
    .filter((value): value is string => typeof value === "string" && E164.test(value));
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

/**
 * The support number that automated WhatsApp replies may show: WHATSAPP_ADMIN_PHONE (`91XXXXXXXXXX`)
 * as E.164, but only when it is the public business line declared in src/data/site.ts. Any other
 * value (for example the owner's personal mobile) is never sent to a customer (product.md
 * guardrail 2), and the reply points to the contact page instead.
 */
export function publicSupportPhone(adminPhone: string | undefined, business: string | undefined): string | undefined {
  if (!adminPhone || !business) return undefined;
  const national = (value: string) => value.replace(/\D/g, "").slice(-10);
  return /^\d{10}$/.test(national(adminPhone)) && national(adminPhone) === national(business) ? business : undefined;
}
