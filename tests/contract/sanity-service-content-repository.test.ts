import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SERVICES_FALLBACK } from '@/data/services-fallback';
import { SERVICE_KEYS } from '@/lib/domain/services/keys';
import { describeServiceContentRepository } from './service-content-repository.contract';

// The 'use cache' directive is a no-op outside the Next compiler, and cacheTag/cacheLife throw
// outside a cache scope, so they are replaced with spies. The Sanity client is replaced too.
const { fetchMock, cacheTag, cacheLife } = vi.hoisted(() => ({
  fetchMock: vi.fn(),
  cacheTag: vi.fn(),
  cacheLife: vi.fn(),
}));
vi.mock('next/cache', () => ({ cacheTag, cacheLife }));
vi.mock('@/lib/adapters/sanity/client', () => ({ readClient: { fetch: fetchMock } }));
vi.mock('@/sanity/env', () => ({ isSanityConfigured: true, projectId: 'abc123', dataset: 'test', SANITY_API_VERSION: '2026-12-01' }));

import { CORE_SERVICES_QUERY, SanityServiceContentRepository } from '@/lib/adapters/sanity/service-content-repository';

const sanityDocs = (overrides: Partial<Record<string, Record<string, unknown>>> = {}) =>
  SERVICE_KEYS.map((key) => ({ ...structuredClone(SERVICES_FALLBACK[key]), feeNote: null, _updatedAt: 'x', ...overrides[key] }));

beforeEach(() => {
  fetchMock.mockReset();
  cacheTag.mockReset();
  cacheLife.mockReset();
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});

describeServiceContentRepository(
  'SanityServiceContentRepository (mocked client)',
  () => {
    fetchMock.mockResolvedValue(sanityDocs());
    return new SanityServiceContentRepository();
  },
  {
    key: 'hire-an-advocate',
    make: () => {
      fetchMock.mockResolvedValue(sanityDocs({ 'hire-an-advocate': { isActive: false, pausedMessage: 'Back soon' } }));
      return new SanityServiceContentRepository();
    },
  },
);

describe('SanityServiceContentRepository caching and degradation', () => {
  it('queries published coreService documents and excludes drafts', () => {
    expect(CORE_SERVICES_QUERY).toContain('_type == "coreService"');
    expect(CORE_SERVICES_QUERY).toContain('!(_id in path("drafts.**"))');
  });

  it('tags the cache entry with core-services and every core-service:<key>', async () => {
    fetchMock.mockResolvedValue(sanityDocs());
    await new SanityServiceContentRepository().listAll();
    expect(cacheTag).toHaveBeenCalledTimes(1);
    expect(cacheTag).toHaveBeenCalledWith('core-services', ...SERVICE_KEYS.map((k) => `core-service:${k}`));
  });

  it('uses cacheLife("days") exactly once for a healthy read', async () => {
    fetchMock.mockResolvedValue(sanityDocs());
    const list = await new SanityServiceContentRepository().listAll();
    expect(list.every((s) => s.source === 'sanity')).toBe(true);
    expect(cacheLife.mock.calls).toEqual([['days']]);
  });

  it('serves the fallback and shortens cacheLife to "minutes" when Sanity fails', async () => {
    fetchMock.mockRejectedValue(Object.assign(new Error('boom https://x'), { statusCode: 503 }));
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const list = await new SanityServiceContentRepository().listAll();
    expect(list).toHaveLength(8);
    expect(list.every((s) => s.source === 'fallback')).toBe(true);
    expect(cacheLife.mock.calls).toEqual([['minutes']]);
    const logged = warn.mock.calls.map((c) => String(c[0])).join('\n');
    expect(logged).toContain('sanity.fallback');
    expect(logged).not.toContain('boom');
  });

  it('falls back on a non-array result', async () => {
    fetchMock.mockResolvedValue(null);
    const list = await new SanityServiceContentRepository().listAll();
    expect(list.every((s) => s.source === 'fallback')).toBe(true);
    expect(cacheLife.mock.calls).toEqual([['minutes']]);
  });

  it('logs sanity.coreService.invalid with paths only and keeps the long lifetime', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    fetchMock.mockResolvedValue(sanityDocs({ affidavit: { title: 'x', shortDescription: 'PRIVATE-TEXT' } }));
    const list = await new SanityServiceContentRepository().listAll();
    expect(list.find((s) => s.key === 'affidavit')?.source).toBe('fallback');
    expect(list.filter((s) => s.source === 'sanity')).toHaveLength(7);
    expect(cacheLife.mock.calls).toEqual([['days']]);
    const lines = warn.mock.calls.map((c) => String(c[0]));
    expect(lines.some((l) => l.includes('sanity.coreService.invalid') && l.includes('"service":"affidavit"'))).toBe(true);
    expect(lines.join('\n')).not.toContain('PRIVATE-TEXT');
  });

  it('logs sanity.coreService.missing for a deleted document', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    fetchMock.mockResolvedValue(sanityDocs().filter((d) => d.key !== 'notarise-now'));
    const list = await new SanityServiceContentRepository().listAll();
    expect(list.find((s) => s.key === 'notarise-now')?.source).toBe('fallback');
    expect(warn.mock.calls.some((c) => String(c[0]).includes('sanity.coreService.missing'))).toBe(true);
  });
});
