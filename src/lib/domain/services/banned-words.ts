// Words that BCI Rule 36 and the government-affiliation rules forbid in public copy, used by
// Studio validation on owner-editable fields. This list mirrors the `superlative-copy` rule in
// scripts/check-forbidden.mjs (which scans src/content/** and cannot import TS); keep the two in
// sync. This list adds "leading", "specialist", "assured result" and "free consultation".
// "official" alone is allowed (e.g. "official channels"); only government-impersonation phrases
// are banned, and "official website" is allowed when it labels the outbound Government link.

const BANNED =
  /\b(?:best|top|leading|expert|specialist|No\.\s?1|number one|guaranteed|assured result|cheapest|official\s+(?:website(?!\s*\(opens the Government site\))|portal|partner|notary|stamp)|govt\.?\s+approved|free consultation)\b|\b100\s?%/i;

/** The first banned word or phrase in `text`, or null. Case-insensitive, whole words. */
export function findBannedWord(text: string): string | null {
  return BANNED.exec(text)?.[0] ?? null;
}
