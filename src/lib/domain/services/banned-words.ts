// Words that BCI Rule 36 and the government-affiliation rules forbid in public copy.
// This is the docs/05 §3 list plus tech.md §6 ("official", "govt approved"), used by Studio
// validation on owner-editable fields. scripts/check-forbidden.mjs scans src/content/** with the
// tech.md §6 subset (it cannot import TS); a word added there should be added here too.

const BANNED =
  /\b(?:best|top|leading|expert|specialist|No\.\s?1|number one|guaranteed|assured result|cheapest|official|govt\.?\s+approved|free consultation)\b|\b100\s?%/i;

/** The first banned word or phrase in `text`, or null. Case-insensitive, whole words. */
export function findBannedWord(text: string): string | null {
  return BANNED.exec(text)?.[0] ?? null;
}
