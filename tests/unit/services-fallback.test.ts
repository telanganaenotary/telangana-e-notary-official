import { describe, expect, it } from 'vitest';
import { SERVICES_FALLBACK } from '@/data/services-fallback';
import { CoreServiceContent } from '@/lib/domain/services/content-schema';
import { findBannedWord } from '@/lib/domain/services/banned-words';
import { SERVICE_KEYS } from '@/lib/domain/services/keys';

const Schema = CoreServiceContent.omit({ source: true });

function allText(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  if (Array.isArray(value)) return value.flatMap(allText);
  if (value && typeof value === 'object') return Object.values(value).flatMap(allText);
  return [];
}

describe('SERVICES_FALLBACK', () => {
  it('has exactly the 9 service keys', () => {
    expect(Object.keys(SERVICES_FALLBACK).sort()).toEqual([...SERVICE_KEYS].sort());
  });

  it.each(SERVICE_KEYS)('%s parses with CoreServiceContent.omit({ source: true })', (key) => {
    const result = Schema.safeParse(SERVICES_FALLBACK[key]);
    expect(result.success, JSON.stringify(result.error?.issues)).toBe(true);
    expect(SERVICES_FALLBACK[key].key).toBe(key);
    expect(SERVICES_FALLBACK[key].slug).toBe(key);
  });

  it('uses unique display orders 1 to 9 in SERVICE_KEYS order', () => {
    expect(SERVICE_KEYS.map((k) => SERVICES_FALLBACK[k].displayOrder)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });

  it('publishes no unverified price: every fee line is on_request', () => {
    for (const key of SERVICE_KEYS) {
      for (const line of SERVICES_FALLBACK[key].feeGuidance) {
        expect(line.amountType).toBe('on_request');
        expect(line.amountMin).toBeUndefined();
        expect(line.amountMax).toBeUndefined();
      }
    }
  });

  it('meets the Studio minimum for the SEO description and keeps every service active', () => {
    for (const key of SERVICE_KEYS) {
      expect(SERVICES_FALLBACK[key].seo.description?.length ?? 0).toBeGreaterThanOrEqual(70);
      expect(SERVICES_FALLBACK[key].isActive).toBe(true);
    }
  });

  it('contains no banned words or phrases', () => {
    for (const key of SERVICE_KEYS) {
      for (const text of allText(SERVICES_FALLBACK[key])) {
        expect(findBannedWord(text), `${key}: ${text}`).toBeNull();
      }
    }
  });
});
