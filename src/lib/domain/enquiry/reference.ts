// Enquiry reference `TEN-YYMMDD-XXXXX` (docs/03 A4.1). The business key in emails, WhatsApp and
// Razorpay payment-link notes. Pure TypeScript: uses only the global Web Crypto.

export type EnquiryRef = string & { readonly __brand: "EnquiryRef" };

/** Crockford base32: no I, L, O or U, so a reference read aloud or typed by hand stays unambiguous. */
const CROCKFORD = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
const SUFFIX_LENGTH = 5;
const IST_OFFSET_MS = 330 * 60_000; // UTC+05:30, no daylight saving

const REF_PATTERN = /^TEN-(\d{2})(\d{2})(\d{2})-[0-9A-HJKMNP-TV-Z]{5}$/;

/** `YYMMDD` of `now` on the Asia/Kolkata calendar. */
function istDateStamp(now: Date): string {
  const ist = new Date(now.getTime() + IST_OFFSET_MS);
  const yy = String(ist.getUTCFullYear() % 100).padStart(2, "0");
  const mm = String(ist.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(ist.getUTCDate()).padStart(2, "0");
  return `${yy}${mm}${dd}`;
}

/** A new reference. The suffix is 5 random Crockford characters (32^5 = 33.5 million per day). */
export function newEnquiryRef(now: Date = new Date()): EnquiryRef {
  const bytes = new Uint8Array(SUFFIX_LENGTH);
  globalThis.crypto.getRandomValues(bytes);
  // 256 is a multiple of 32, so taking the low 5 bits of a byte is unbiased.
  const suffix = Array.from(bytes, (byte) => CROCKFORD.charAt(byte & 31)).join("");
  return `TEN-${istDateStamp(now)}-${suffix}` as EnquiryRef;
}

/** True for a well-formed reference with a plausible month and day. */
export function isEnquiryRef(value: unknown): value is EnquiryRef {
  if (typeof value !== "string") return false;
  const match = REF_PATTERN.exec(value);
  if (!match) return false;
  const month = Number(match[2]);
  const day = Number(match[3]);
  return month >= 1 && month <= 12 && day >= 1 && day <= 31;
}
