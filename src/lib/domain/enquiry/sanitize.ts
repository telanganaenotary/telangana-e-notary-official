// Input sanitisation and channel encoders (docs/04 A6). Pure TypeScript, no imports: used by the
// shared schema (client and server) and the summary. WhatsApp parameters use
// sanitizeTemplateParam (src/lib/domain/whatsapp/templates.ts).

const ELLIPSIS = "\u2026";
const EM_DASH = "\u2014";

// Step 2: control characters. Tab and the newline family are handled first (turned into spaces or
// newlines), so words are never glued together. What remains is C0, DEL and C1.
const OTHER_CONTROLS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/g;
// Step 3: bidi overrides and isolates (U+202A-202E, U+2066-2069), plus U+200B, U+2060 and U+FEFF.
// ZWNJ (U+200C) and ZWJ (U+200D) are kept: Telugu and Devanagari conjuncts need them.
const INVISIBLE_AND_BIDI = /[\u202A-\u202E\u2066-\u2069\u200B\u2060\uFEFF]/g;
// Unicode space separators and U+2028/2029 become ordinary spaces.
const EXOTIC_SPACES = /[\u00A0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u3000]/g;

export interface SanitizeOptions {
  /** Keep line breaks (at most one blank line between paragraphs). Default false. */
  readonly multiline?: boolean;
}

/**
 * docs/04 A6, in order:
 * 1. NFC normalisation.
 * 2. Remove C0/C1 control characters. Tabs become spaces. Line breaks are kept only when `multiline`,
 *    otherwise they become spaces.
 * 3. Remove bidi override/isolate and zero-width characters (keeps ZWJ and ZWNJ).
 * 4. Collapse runs of spaces to one space, three or more newlines to two, and trim.
 * The length limit (step 5) is enforced by the schema.
 */
export function sanitizeText(input: string, options: SanitizeOptions = {}): string {
  let text = String(input).normalize("NFC");

  text = text.replace(/\r\n?/g, "\n").replace(/\t/g, " ").replace(EXOTIC_SPACES, " ");
  text = options.multiline ? text.replace(OTHER_CONTROLS, "") : text.replace(/\n/g, " ").replace(OTHER_CONTROLS, "");
  text = text.replace(INVISIBLE_AND_BIDI, "");

  text = text.replace(/ {2,}/g, " ");
  if (options.multiline) {
    text = text.replace(/ ?\n ?/g, "\n").replace(/\n{3,}/g, "\n\n");
  }
  return text.trim();
}

/** Truncates to `max` code points (never splits a surrogate pair), ending in an ellipsis. */
function truncate(text: string, max: number): string {
  const points = Array.from(text);
  if (points.length <= max) return text;
  if (max <= 1) return ELLIPSIS;
  return points.slice(0, max - 1).join("").trimEnd() + ELLIPSIS;
}

/** Longest email subject (docs/04 A6). */
export const EMAIL_SUBJECT_MAX = 120;

/** An email subject: no CR/LF or other controls, one line, at most 120 characters. */
export function toEmailSubject(value: string, max = EMAIL_SUBJECT_MAX): string {
  const line = String(value)
    .replace(/[\u0000-\u001F\u007F-\u009F\u2028\u2029]+/g, " ")
    .replace(INVISIBLE_AND_BIDI, "")
    .replace(/\s+/g, " ")
    .trim();
  const cut = truncate(line, Math.min(Math.max(1, Math.floor(max)), EMAIL_SUBJECT_MAX));
  return cut.length > 0 ? cut : EM_DASH;
}

export type GovernmentIdKind = "twelve_digit_id" | "tax_id";

// Aadhaar-like: 12 digits starting 2-9, optionally grouped 4-4-4 with a space or hyphen. A leading
// "+" or digit is excluded, so an international phone number (+91...) is not mistaken for one.
const TWELVE_DIGIT_ID = /(?<![\d+])[2-9]\d{3}[ -]?\d{4}[ -]?\d{4}(?!\d)/;
// PAN-like: five letters (the 4th is the holder type), four digits, one letter.
const TAX_ID = /(?<![A-Za-z0-9])[A-Z]{3}[ABCFGHLJPT][A-Z]\d{4}[A-Z](?![A-Za-z0-9])/i;

/**
 * Screens free text for Aadhaar-like (12 digits) and PAN-like values (docs/05 A6.1: these are never
 * collected). Returns the kind found, or null. Conservative: a false positive costs the user one
 * edit, a miss would mean storing a government ID in a public mailbox trail.
 */
export function findGovernmentId(text: string): GovernmentIdKind | null {
  if (TWELVE_DIGIT_ID.test(text)) return "twelve_digit_id";
  if (TAX_ID.test(text)) return "tax_id";
  return null;
}
