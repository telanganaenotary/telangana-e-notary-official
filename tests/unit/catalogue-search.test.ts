import { describe, expect, it } from 'vitest';
import { ALL_CATALOGUE_ITEMS } from '@/data/catalogue';
import type { CatalogueItem } from '@/data/catalogue/types';
import { SYNONYMS, buildIndex, normalise, search } from '@/lib/catalogue/search';

function item(id: string, title: string, extra: Partial<CatalogueItem> = {}): CatalogueItem {
  return {
    id,
    kind: 'agreement',
    categoryId: 'agr-x',
    title,
    aliases: [],
    nriRelevant: false,
    hints: [],
    serviceKey: 'document-drafting',
    ...extra,
  };
}

const SAMPLE = [
  item('a', 'Rental Agreement'),
  item('b', 'General Power of Attorney'),
  item('c', 'No Objection Certificate (NOC) for Passport'),
  item('d', 'Café Franchise Agreement', { aliases: ['franchisee'] }),
  item('e', 'Innocence Declaration'),
  item('f', 'Sale Agreement', { caveat: 'Registration is usually required' }),
];
const index = buildIndex(SAMPLE);
const ids = (q: string) => search(index, q).map((i) => i.id);

describe('normalise', () => {
  it('lower-cases, strips diacritics and collapses punctuation', () => {
    expect(normalise('  Café-Ünïcode  /  Agreement! ')).toBe('cafe unicode agreement');
  });
  it('keeps letters of other scripts', () => {
    expect(normalise('తెలుగు, हिन्दी')).toContain('తెలుగు');
  });
});

describe('search', () => {
  it('is case- and diacritic-insensitive', () => {
    expect(ids('CAFE')).toEqual(['d']);
    expect(ids('café')).toEqual(['d']);
  });

  it('maps rent to rental', () => {
    expect(SYNONYMS.rent).toContain('rental');
    expect(ids('rent')).toContain('a');
  });

  it('maps poa to power of attorney', () => {
    expect(ids('poa')).toEqual(['b']);
  });

  it('maps noc to no objection, and does not match inside other words', () => {
    expect(ids('noc')).toEqual(['c']);
    expect(ids('noc')).not.toContain('e'); // "innocence" contains "noc" but does not start a word with it
  });

  it('requires every word and matches word starts', () => {
    expect(ids('sale agr')).toEqual(['f']);
    expect(ids('sale power')).toEqual([]);
  });

  it('matches aliases and caveats', () => {
    expect(ids('franchisee')).toEqual(['d']);
    expect(ids('usually required')).toEqual(['f']);
  });

  it('ranks a title that starts with the query first, then keeps catalogue order', () => {
    const idx = buildIndex([item('x', 'Draft Sale Agreement'), item('y', 'Sale Deed'), item('z', 'Agreement to Sale')]);
    expect(search(idx, 'sale').map((i) => i.id)).toEqual(['y', 'x', 'z']);
  });

  it('returns nothing for an empty or punctuation-only query', () => {
    expect(ids('')).toEqual([]);
    expect(ids('  ?! ')).toEqual([]);
  });

  it('treats an unlisted word that is also an Object property as plain text', () => {
    expect(ids('constructor')).toEqual([]);
    expect(ids('toString')).toEqual([]);
  });
});

describe('real catalogue', () => {
  const real = buildIndex(ALL_CATALOGUE_ITEMS);
  it('finds power of attorney titles from "poa"', () => {
    const viaSynonym = search(real, 'poa');
    expect(viaSynonym.length).toBeGreaterThan(0);
    const titles = viaSynonym.map((i) => normalise([i.title, ...i.aliases, i.caveat ?? ''].join(' ')));
    expect(titles.every((t) => /\bpoa\b|power of attorney/.test(t))).toBe(true);
  });
  it('finds rental agreements from "rent"', () => {
    expect(search(real, 'rent').some((i) => /rent/i.test(i.title))).toBe(true);
  });
});
