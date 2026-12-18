import type { CatalogueItem } from "@/data/catalogue/types";

// Catalogue search (docs/02 A5 CatalogueSearch, docs/03 A6). Pure TypeScript and client-safe: it
// imports only a type, so the catalogue data itself loads separately, per kind, on first focus.
//
// Matching is word-start: every word the user typed must start a word in the item's title, aliases
// or caveat. A synonym replaces a word with its alternatives ("rent" also finds "rental", "poa" finds
// "power of attorney"). Case and diacritics are ignored.

/**
 * Lower-case, diacritics removed, every run of other characters turned into one space.
 * Only the Latin combining marks (U+0300 to U+036F) are removed. Indic vowel signs are marks too, and\n * stripping them would corrupt a Telugu or Hindi title, so they stay.
 */
export function normalise(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]+/g, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ")
    .trim();
}

/**
 * Typed word -> alternatives, all already normalised. The word itself is always tried as well.
 * Add a pair only when the short form is common in Indian practice and is not a word-start of the
 * long form (so "rent" is listed even though "rental" starts with it, as the docs ask).
 */
export const SYNONYMS: Readonly<Record<string, readonly string[]>> = {
  rent: ["rental"],
  poa: ["power of attorney"],
  gpa: ["general power of attorney"],
  spa: ["special power of attorney"],
  noc: ["no objection"],
  mou: ["memorandum of understanding"],
  nri: ["non resident indian"],
  dob: ["date of birth"],
};

interface IndexEntry {
  readonly item: CatalogueItem;
  /** Normalised title, with a space on each side. */
  readonly title: string;
  /** Normalised title, aliases and caveat, with a space on each side. */
  readonly text: string;
}

export interface CatalogueSearchIndex {
  readonly entries: readonly IndexEntry[];
}

export function buildIndex(items: readonly CatalogueItem[]): CatalogueSearchIndex {
  return {
    entries: items.map((item) => ({
      item,
      title: ` ${normalise(item.title)} `,
      text: ` ${normalise([item.title, ...item.aliases, item.caveat ?? ""].join(" "))} `,
    })),
  };
}

/** Alternatives for one normalised word: the word, then its synonyms. */
function alternatives(word: string): readonly string[] {
  const extra = Object.hasOwn(SYNONYMS, word) ? SYNONYMS[word] : undefined;
  return extra ? [word, ...extra] : [word];
}

const startsAWord = (haystack: string, needle: string): boolean => haystack.includes(` ${needle}`);

/**
 * Items matching every word of `query`, best first: a title that starts with the query, then a
 * title word-start, then an alias or caveat. Ties keep catalogue order. An empty query matches
 * nothing (the caller shows the category list instead).
 */
export function search(index: CatalogueSearchIndex, query: string): readonly CatalogueItem[] {
  const phrase = normalise(query);
  if (phrase.length === 0) return [];
  const groups = phrase.split(" ").map(alternatives);

  const ranked: { item: CatalogueItem; rank: number; order: number }[] = [];
  index.entries.forEach((entry, order) => {
    if (!groups.every((options) => options.some((option) => startsAWord(entry.text, option)))) return;
    let rank = 3;
    if (entry.title.startsWith(` ${phrase}`)) rank = 0;
    else if (groups.every((options) => options.some((option) => startsAWord(entry.title, option)))) rank = 1;
    ranked.push({ item: entry.item, rank, order });
  });

  ranked.sort((a, b) => a.rank - b.rank || a.order - b.order);
  return ranked.map((r) => r.item);
}
