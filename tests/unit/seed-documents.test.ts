import { describe, expect, it } from 'vitest';
import { SERVICES_FALLBACK } from '@/data/services-fallback';
import { CoreServiceContent } from '@/lib/domain/services/content-schema';
import { SERVICE_KEYS, coreServiceDocId } from '@/lib/domain/services/keys';
import { mergeServiceContent } from '@/lib/domain/services/merge';
import { buildCoreServiceSeedDocuments } from '@/sanity/seed-documents';

const docs = buildCoreServiceSeedDocuments(SERVICES_FALLBACK);

describe('buildCoreServiceSeedDocuments', () => {
  it('builds the 8 documents with fixed IDs in SERVICE_KEYS order', () => {
    expect(docs.map((d) => d._id)).toEqual(SERVICE_KEYS.map(coreServiceDocId));
    expect(docs.every((d) => d._type === 'coreService')).toBe(true);
    for (const d of docs) {
      expect(d.slug).toEqual({ _type: 'slug', current: d.serviceKey });
      expect('key' in d).toBe(false);
    }
  });

  it('writes markDefs: [] on every Portable Text block', () => {
    for (const d of docs) {
      const blocks = d.description as { markDefs?: unknown }[];
      expect(blocks.length).toBeGreaterThan(0);
      for (const block of blocks) expect(block.markDefs).toEqual([]);
    }
  });

  it('gives array members a _type and a unique _key', () => {
    for (const d of docs) {
      for (const field of ['feeGuidance', 'requiredProofs', 'faqs'] as const) {
        const items = d[field] as { _key: string; _type: string }[];
        expect(items.every((i) => i._key && i._type)).toBe(true);
        expect(new Set(items.map((i) => i._key)).size).toBe(items.length);
      }
    }
  });

  it('round-trips through the website merge as valid Sanity content', () => {
    // Emulate the GROQ projection: named fields only, plus the key.
    const projected = docs.map((d) => ({
      key: d.serviceKey,
      slug: d.slug.current,
      title: d.title,
      shortDescription: d.shortDescription,
      description: d.description,
      turnaround: d.turnaround,
      feeGuidance: (d.feeGuidance as Record<string, unknown>[]).map(({ _key, _type, ...rest }) => (void _key, void _type, rest)),
      feeNote: d.feeNote ?? null,
      requiredProofs: (d.requiredProofs as Record<string, unknown>[]).map(({ _key, _type, ...rest }) => (void _key, void _type, rest)),
      faqs: (d.faqs as Record<string, unknown>[]).map(({ _key, _type, ...rest }) => (void _key, void _type, rest)),
      isActive: d.isActive,
      pausedMessage: d.pausedMessage ?? null,
      displayOrder: d.displayOrder,
      seo: d.seo,
      _updatedAt: '2026-12-18T00:00:00Z',
    }));
    const { services, issues } = mergeServiceContent(projected, SERVICES_FALLBACK);
    expect(issues).toEqual([]);
    expect(services.every((s) => s.source === 'sanity')).toBe(true);
    expect(services.every((s) => CoreServiceContent.safeParse(s).success)).toBe(true);
  });
});
