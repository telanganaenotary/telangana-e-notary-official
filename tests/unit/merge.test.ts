import { describe, expect, it } from 'vitest';
import { SERVICES_FALLBACK } from '@/data/services-fallback';
import { mergeServiceContent } from '@/lib/domain/services/merge';
import { SERVICE_KEYS, type ServiceKey } from '@/lib/domain/services/keys';

/** A Sanity-shaped document: the fallback entry plus GROQ nulls and metadata. */
function sanityDoc(key: ServiceKey, overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    ...structuredClone(SERVICES_FALLBACK[key]),
    title: `Sanity ${key}`.slice(0, 60),
    feeNote: null,
    pausedMessage: null,
    _updatedAt: '2026-12-18T00:00:00Z',
    ...overrides,
  };
}

const allDocs = () => SERVICE_KEYS.map((k) => sanityDoc(k));

describe('mergeServiceContent', () => {
  it('uses valid Sanity documents and reports no issues', () => {
    const { services, issues } = mergeServiceContent(allDocs(), SERVICES_FALLBACK);
    expect(issues).toEqual([]);
    expect(services).toHaveLength(9);
    expect(services.every((s) => s.source === 'sanity')).toBe(true);
    expect(services[0]?.title).toBe('Sanity e-bond-paper');
  });

  it('strips GROQ nulls and metadata so optional fields validate', () => {
    const { services } = mergeServiceContent(allDocs(), SERVICES_FALLBACK);
    const first = services[0];
    expect(first).toBeDefined();
    expect(first && 'feeNote' in first).toBe(false);
    expect(first && '_updatedAt' in first).toBe(false);
  });

  it('keeps _updatedAt as updatedAt for the sitemap, and drops it when it is not a string', () => {
    const docs = SERVICE_KEYS.map((k) => (k === 'affidavit' ? sanityDoc(k, { _updatedAt: 12 }) : sanityDoc(k)));
    const { services, issues } = mergeServiceContent(docs, SERVICES_FALLBACK);
    expect(issues).toEqual([]);
    expect(services.find((s) => s.key === 'notarise-now')?.updatedAt).toBe('2026-12-18T00:00:00Z');
    expect(services.find((s) => s.key === 'affidavit')?.updatedAt).toBeUndefined();
    expect(mergeServiceContent([], SERVICES_FALLBACK).services.every((s) => s.updatedAt === undefined)).toBe(true);
  });

  it('treats null feeGuidance, requiredProofs and faqs as empty arrays', () => {
    const docs = [sanityDoc('affidavit', { feeGuidance: null, requiredProofs: null, faqs: null }), ...SERVICE_KEYS.filter((k) => k !== 'affidavit').map((k) => sanityDoc(k))];
    const { services, issues } = mergeServiceContent(docs, SERVICES_FALLBACK);
    expect(issues).toEqual([]);
    const affidavit = services.find((s) => s.key === 'affidavit');
    expect(affidavit?.source).toBe('sanity');
    expect(affidavit?.feeGuidance).toEqual([]);
  });

  it('returns 9 fallback entries when there are no documents', () => {
    const { services, issues } = mergeServiceContent([], SERVICES_FALLBACK);
    expect(services).toHaveLength(9);
    expect(services.every((s) => s.source === 'fallback')).toBe(true);
    expect(issues.map((i) => i.kind)).toEqual(Array(SERVICE_KEYS.length).fill('missing'));
    expect(services.map((s) => s.key)).toEqual([...SERVICE_KEYS]);
  });

  it('falls back for one missing document only', () => {
    const docs = SERVICE_KEYS.filter((k) => k !== 'notarise-now').map((k) => sanityDoc(k));
    const { services, issues } = mergeServiceContent(docs, SERVICES_FALLBACK);
    expect(issues).toEqual([{ key: 'notarise-now', kind: 'missing', zodPaths: [] }]);
    expect(services.find((s) => s.key === 'notarise-now')?.source).toBe('fallback');
    expect(services.filter((s) => s.source === 'sanity')).toHaveLength(8);
  });

  it('falls back for an invalid document and reports Zod paths without values', () => {
    const docs = [
      sanityDoc('affidavit', { title: 'x', displayOrder: 99, shortDescription: 'SECRET-VALUE-TOO-SHORT' }),
      ...SERVICE_KEYS.filter((k) => k !== 'affidavit').map((k) => sanityDoc(k)),
    ];
    const { services, issues } = mergeServiceContent(docs, SERVICES_FALLBACK);
    const affidavit = services.find((s) => s.key === 'affidavit');
    expect(affidavit?.source).toBe('fallback');
    expect(affidavit?.title).toBe(SERVICES_FALLBACK.affidavit.title);
    expect(issues).toHaveLength(1);
    expect(issues[0]).toMatchObject({ key: 'affidavit', kind: 'invalid' });
    expect([...(issues[0]?.zodPaths ?? [])].sort()).toEqual(['displayOrder', 'shortDescription', 'title']);
    expect(JSON.stringify(issues)).not.toContain('SECRET-VALUE');
  });

  it('rejects unknown fields, links in Portable Text and a slug that differs from the key', () => {
    const withLink = structuredClone(SERVICES_FALLBACK.affidavit.description);
    withLink[0] = { ...withLink[0]!, markDefs: [{ _type: 'link', _key: 'l', href: 'https://x.test' }] } as never;
    const docs = [
      sanityDoc('affidavit', { description: withLink }),
      sanityDoc('notarise-now', { extra: 1 }),
      sanityDoc('e-bond-paper', { slug: 'affidavit' }),
      ...SERVICE_KEYS.filter((k) => !['affidavit', 'notarise-now', 'e-bond-paper'].includes(k)).map((k) => sanityDoc(k)),
    ];
    const { issues } = mergeServiceContent(docs, SERVICES_FALLBACK);
    expect(issues.map((i) => i.key).sort()).toEqual(['affidavit', 'e-bond-paper', 'notarise-now']);
    expect(issues.every((i) => i.kind === 'invalid')).toBe(true);
  });

  it('ignores documents with an unknown or missing key and non-object entries', () => {
    const docs: unknown[] = [null, 'x', 42, [], { key: 'nope' }, { title: 'no key' }, ...allDocs()];
    const { services, issues } = mergeServiceContent(docs, SERVICES_FALLBACK);
    expect(issues).toEqual([]);
    expect(services).toHaveLength(9);
  });

  it('keeps the first document when a key appears twice', () => {
    const docs = [sanityDoc('affidavit', { title: 'First one' }), sanityDoc('affidavit', { title: 'Second one' }), ...SERVICE_KEYS.filter((k) => k !== 'affidavit').map((k) => sanityDoc(k))];
    const { services } = mergeServiceContent(docs, SERVICES_FALLBACK);
    expect(services.find((s) => s.key === 'affidavit')?.title).toBe('First one');
  });

  it('sorts by displayOrder, then by SERVICE_KEYS order on ties', () => {
    const docs = SERVICE_KEYS.map((k, i) => sanityDoc(k, { displayOrder: SERVICE_KEYS.length - i }));
    const reversed = mergeServiceContent(docs, SERVICES_FALLBACK).services.map((s) => s.key);
    expect(reversed).toEqual([...SERVICE_KEYS].reverse());

    const tied = SERVICE_KEYS.map((k) => sanityDoc(k, { displayOrder: 3 }));
    expect(mergeServiceContent(tied, SERVICES_FALLBACK).services.map((s) => s.key)).toEqual([...SERVICE_KEYS]);
  });

  it('keeps paused services in the result', () => {
    const docs = [sanityDoc('legal-suggestion', { isActive: false, pausedMessage: 'Back soon' }), ...SERVICE_KEYS.filter((k) => k !== 'legal-suggestion').map((k) => sanityDoc(k))];
    const paused = mergeServiceContent(docs, SERVICES_FALLBACK).services.find((s) => s.key === 'legal-suggestion');
    expect(paused).toMatchObject({ isActive: false, pausedMessage: 'Back soon', source: 'sanity' });
  });
});
