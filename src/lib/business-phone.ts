import * as siteModule from "@/data/site";

// The owner's dedicated business number (tech.md A6). It is declared once, as a plain literal,
// in src/data/site.ts and does not exist yet. The module is read as a plain object, so a missing
// export is neither a type error nor a bundler warning. Until the constant is declared this returns
// undefined, and every page that could show a phone number omits it.

const E164 = /^\+[1-9]\d{7,14}$/;

export function readBusinessPhone(source: Readonly<Record<string, unknown>> = siteModule): string | undefined {
  const value = source["BUSINESS_PHONE_E164"];
  return typeof value === "string" && E164.test(value) ? value : undefined;
}
