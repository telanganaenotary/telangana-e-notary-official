import { describe, expect, it } from 'vitest';
import { SERVICES_FALLBACK } from '@/data/services-fallback';
import { StaticServiceContentRepository } from '@/lib/adapters/fallback/static-service-content-repository';
import { SERVICE_KEYS } from '@/lib/domain/services/keys';
import { describeServiceContentRepository } from './service-content-repository.contract';

describeServiceContentRepository('StaticServiceContentRepository', () => new StaticServiceContentRepository(), {
  key: 'legal-suggestion',
  make: () =>
    new StaticServiceContentRepository({
      ...SERVICES_FALLBACK,
      'legal-suggestion': { ...SERVICES_FALLBACK['legal-suggestion'], isActive: false, pausedMessage: 'Back soon' },
    }),
});

describe('StaticServiceContentRepository', () => {
  it('serves every entry with source "fallback"', async () => {
    const list = await new StaticServiceContentRepository().listAll();
    expect(list.map((s) => s.key)).toEqual([...SERVICE_KEYS]);
    expect(list.every((s) => s.source === 'fallback')).toBe(true);
  });
});
