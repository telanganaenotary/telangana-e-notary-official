import { parsePhoneNumberFromString } from "libphonenumber-js/min";
import { ISO_COUNTRIES, type CountryCode } from "@/data/geo/countries";
import { err, ok, type Result } from "@/lib/result";

// Phone normalisation (docs/04 A8.7), shared by the client forms and the server.
// Uses the `min` metadata only: this module is bundled into the browser and must not pull in
// `libphonenumber-js/max`, `server-only` or any Node built-in.
//
// `min` carries no number-type data, so MOBILE/FIXED_LINE cannot be read from the library.
//   - India: the 10-digit national number must start with 6 to 9, which is the mobile range.
//   - Other countries: a valid number is accepted and `isMobile` is `null` (unknown).

export type E164 = string & { readonly __brand: "E164" };

export interface NormalisedPhone {
  readonly e164: E164;
  /** The country the number belongs to. A pasted `+<code>` can differ from the selected country. */
  readonly country: CountryCode;
  /** `true`/`false` for India, `null` where the `min` metadata cannot tell. */
  readonly isMobile: boolean | null;
}

export interface PhoneInputValue {
  readonly country: CountryCode;
  readonly national: string;
}

export type PhoneError = "errors.phone.invalid";

const INDIA_MOBILE = /^[6-9]\d{9}$/;
const COUNTRY_SET: ReadonlySet<string> = new Set(ISO_COUNTRIES);

function asCountry(value: string | undefined): CountryCode | undefined {
  return value !== undefined && COUNTRY_SET.has(value) ? ISO_COUNTRIES.find((c) => c === value) : undefined;
}

function toE164(value: string): E164 {
  return value as E164;
}

/**
 * Parses what the user typed. A pasted `+<code>...` wins over the selected country, so the form can
 * switch its country select to `result.value.country`. For India it accepts the bare 10 digits, a
 * leading trunk 0 and a leading +91, with or without spaces and hyphens. For the UAE it accepts a
 * leading trunk 0 (a typed 0 then the 9-digit mobile number).
 */
export function normalisePhone(input: PhoneInputValue): Result<NormalisedPhone, PhoneError> {
  const raw = input.national.trim();
  if (raw.length === 0 || raw.length > 20) return err("errors.phone.invalid");

  const parsed = raw.startsWith("+")
    ? parsePhoneNumberFromString(raw)
    : parsePhoneNumberFromString(raw, input.country);
  if (!parsed?.isValid()) return err("errors.phone.invalid");

  // Shared calling codes (+1, +7) can leave `country` undefined: keep the selected one.
  const country = asCountry(parsed.country) ?? input.country;

  let isMobile: boolean | null = null;
  if (country === "IN") {
    isMobile = INDIA_MOBILE.test(parsed.nationalNumber);
    if (!isMobile) return err("errors.phone.invalid"); // India requires a mobile number
  }

  return ok({ e164: toE164(parsed.number), country, isMobile });
}

/** International display, such as "+91" followed by grouped digits. Falls back to the input when it cannot be parsed. */
export function formatInternational(e164: E164 | string): string {
  return parsePhoneNumberFromString(e164)?.formatInternational() ?? e164;
}

/** The Meta Cloud API `to` value: E.164 digits without the leading `+`. */
export function toMetaTo(e164: E164 | string): string {
  return e164.replace(/^\+/, "");
}
