import "server-only";
import { parsePhoneNumberFromString } from "libphonenumber-js/max";

// Phone number type check (docs/04 A8.7). Server only: the `max` metadata is large and must never
// reach a client bundle, so this lives outside lib/domain (whose files may be imported by client
// forms) and the enquiry pipeline receives it as an injected dependency.
//
// India needs MOBILE. Other countries accept MOBILE or FIXED_LINE_OR_MOBILE (US and CA numbers
// report the latter).

/** True when `e164` is a valid number of a type we may send a WhatsApp message to. */
export function isAcceptedPhoneType(e164: string, country?: string): boolean {
  const parsed = parsePhoneNumberFromString(e164);
  if (!parsed?.isValid()) return false;
  const type = parsed.getType();
  const resolvedCountry = parsed.country ?? country;
  if (resolvedCountry === "IN") return type === "MOBILE";
  return type === "MOBILE" || type === "FIXED_LINE_OR_MOBILE";
}
