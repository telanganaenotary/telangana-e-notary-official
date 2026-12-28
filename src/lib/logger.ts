// PII-free structured logging (docs/04 10.1, tech.md A6).
// Only the keys in LOG_FIELD_KEYS are written. Every other key is dropped, so a caller can never
// leak a name, an email or a phone number by passing it as a field. String values are redacted for
// phone-number patterns, then length-capped. Output is one JSON line through console.warn or
// console.error (console.log/info/debug are banned in src/ by scripts/check-forbidden.mjs).

import { isEnquiryRef } from "@/lib/domain/enquiry/reference";

export const LOG_FIELD_KEYS = [
  "ref",
  "service",
  "state",
  "channel",
  "outcome",
  "code",
  "reason",
  "ms",
  "degraded",
  "attempt",
  "tag",
  "kind",
  /** Meta `fbtrace_id` of a failed Graph API call (opaque, quoted to Meta support). */
  "traceId",
  /**
   * HMAC (LOG_HASH_SECRET) of a Meta `wamid`, base64url, first 16 characters. The raw wamid is never
   * logged: it embeds the recipient's phone number in base64.
   */
  "msgHash",
] as const;
export type LogFieldKey = (typeof LOG_FIELD_KEYS)[number];

export type LogValue = string | number | boolean | null | undefined;
export type LogFields = { readonly [K in LogFieldKey]?: LogValue };
export type LogLevel = "warn" | "error";

/** Longest string value written to a log line, in characters. */
export const MAX_LOG_VALUE_LENGTH = 200;
export const REDACTED = "[redacted]";

const ALLOWED: ReadonlySet<string> = new Set(LOG_FIELD_KEYS);

// Any run of 9 or more digits, allowing up to two spaces, dots, dashes or brackets between digits and
// an optional leading "+". Broad on purpose: a false positive costs a log value, a miss leaks a number.
// `String.replace` with a global regex always starts from index 0, so there is no lastIndex state.
const PHONE_PATTERN = /\+?\d(?:[\s().-]{0,2}\d){8,}/g;

// A reference `TEN-YYMMDD-XXXXX` can have a suffix that starts with digits (`TEN-261218-634TW`), which the
// phone pattern would mangle. Matching a reference-shaped token first, in the same pass, lets a valid
// reference through untouched while every other run of digits is still redacted. A token that has the
// shape but fails `isEnquiryRef` (for example month 13) is redacted like any other value.
const REF_SHAPE = /(?<![A-Za-z0-9])TEN-\d{6}-[0-9A-HJKMNP-TV-Z]{5}(?![A-Za-z0-9])/;
const REDACT_PATTERN = new RegExp(`${REF_SHAPE.source}|${PHONE_PATTERN.source}`, "g");

function redactPhones(value: string): string {
  return value.replace(REDACT_PATTERN, (match) =>
    isEnquiryRef(match) ? match : match.replace(PHONE_PATTERN, REDACTED),
  );
}

function cleanString(value: string): string {
  const redacted = redactPhones(value);
  return redacted.length > MAX_LOG_VALUE_LENGTH ? `${redacted.slice(0, MAX_LOG_VALUE_LENGTH)}...` : redacted;
}

function cleanValue(value: unknown): string | number | boolean | null | undefined {
  if (value === null) return null;
  switch (typeof value) {
    case "string":
      return cleanString(value);
    case "number": {
      if (!Number.isFinite(value)) return undefined;
      // A number that looks like a phone number (passed by mistake) is redacted.
      const text = String(value);
      return text.replace(PHONE_PATTERN, REDACTED) === text ? value : REDACTED;
    }
    case "boolean":
      return value;
    default:
      return undefined; // objects, arrays, functions and symbols are never logged
  }
}

/** Applies the allowlist, redaction and caps. Exported for tests. */
export function sanitizeLogFields(fields: Readonly<Record<string, unknown>>): Record<string, string | number | boolean | null> {
  const out: Record<string, string | number | boolean | null> = {};
  for (const [key, raw] of Object.entries(fields)) {
    if (!ALLOWED.has(key)) continue;
    const value = cleanValue(raw);
    if (value !== undefined) out[key] = value;
  }
  return out;
}
function write(level: LogLevel, name: string, fields: Readonly<Record<string, unknown>>): void {
  try {
    const line = JSON.stringify({ event: cleanString(name), ...sanitizeLogFields(fields) });
    if (level === "error") console.error(line);
    else console.warn(line);
  } catch {
    // Logging must never throw into a request.
  }
}

export const logger = {
  /** One JSON line. `level` defaults to "warn" (Vercel keeps both levels). */
  event(name: string, fields: LogFields = {}, level: LogLevel = "warn"): void {
    write(level, name, fields);
  },
} as const;
