import type { EnquiryRecord } from "./record";
import type { EnquiryRef } from "./reference";

// Plain-text summary (docs/03 A5.4, docs/01 A6): one `Label: value` per line, at most 3,000
// characters, no HTML. Used by the 429 and 503 responses and the fallback dialog.

export const SUMMARY_MAX_CHARS = 3000;
export const MAILTO_BODY_MAX_CHARS = 1800;

const TRUNCATION_MARK = "\n[Summary cut short]";
const MAILTO_NOTE = "\n\n[Shortened for email. Please paste the rest of the summary from the page.]";

/** What a summary needs. A 429 has no reference yet, so `ref` and `submittedAt` are optional. */
export interface SummarySource {
  readonly ref?: EnquiryRef;
  readonly submittedAt?: string;
  readonly summary: EnquiryRecord["summary"];
}

/** Angle brackets are removed so the text can never carry markup. Line breaks stay inside a value. */
const stripMarkup = (value: string): string => value.replace(/[<>]/g, "");

/** Cuts to `max` UTF-16 units without leaving half of a surrogate pair. */
function cut(text: string, max: number): string {
  if (text.length <= max) return text;
  let end = max;
  const last = text.charCodeAt(end - 1);
  if (last >= 0xd800 && last <= 0xdbff) end -= 1; // a high surrogate whose partner was cut off
  return text.slice(0, end);
}

export function toSummary(source: SummarySource): string {
  const lines: string[] = [];
  if (source.ref) lines.push(`Reference: ${source.ref}`);
  if (source.submittedAt) lines.push(`Submitted: ${source.submittedAt}`);
  for (const { label, value } of source.summary) {
    lines.push(`${stripMarkup(label)}: ${stripMarkup(value)}`);
  }
  // A lone surrogate would make encodeURIComponent throw later, so replace it with U+FFFD now.
  const text = lines.join("\n").toWellFormed();
  if (text.length <= SUMMARY_MAX_CHARS) return text;
  return cut(text, SUMMARY_MAX_CHARS - TRUNCATION_MARK.length).trimEnd() + TRUNCATION_MARK;
}

/**
 * Body for a `mailto:` link: percent-encoded, at most 1,800 characters once encoded (long links break
 * in some mail apps). When the summary does not fit, it is cut and a note asks the user to paste the
 * rest from the page.
 */
export function toMailtoBody(input: string, maxEncodedChars: number = MAILTO_BODY_MAX_CHARS): string {
  const summary = input.toWellFormed();
  const whole = encodeURIComponent(summary);
  if (whole.length <= maxEncodedChars) return whole;

  const fits = (length: number): boolean => encodeURIComponent(cut(summary, length).trimEnd() + MAILTO_NOTE).length <= maxEncodedChars;
  // Longest prefix whose encoding, with the note, still fits. A character is at most 12 encoded
  // characters (a surrogate pair), so the search is bounded by the limit itself.
  let low = 0;
  let high = Math.min(summary.length, maxEncodedChars);
  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    if (fits(mid)) low = mid;
    else high = mid - 1;
  }
  return encodeURIComponent(cut(summary, low).trimEnd() + MAILTO_NOTE);
}
