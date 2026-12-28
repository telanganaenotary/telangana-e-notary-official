import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { DeferredAnalytics } from '@/components/analytics/deferred-analytics';

vi.mock('next/dynamic', () => ({ default: () => () => null }));

const read = (file: string) => readFileSync(join(process.cwd(), file), 'utf8');

describe('(site) layout wiring (T9.15)', () => {
  const layout = read('src/app/(site)/layout.tsx');

  it('keeps the static-navigation guarantee and the banned segment exports out', () => {
    expect(layout).toMatch(/export const ensureStatic = "navigation"/);
    expect(layout).not.toMatch(/export const (dynamic|dynamicParams|revalidate|runtime|fetchCache)\b/);
  });

  it('sets the canonical origin, title template, en_IN Open Graph and indexable robots', () => {
    expect(layout).toContain('metadataBase: new URL(siteUrl)');
    expect(layout).toContain('titleTemplate');
    expect(layout).toContain('locale: "en_IN"');
    expect(layout).toMatch(/robots: \{ index: true, follow: true \}/);
    expect(layout).not.toMatch(/index: false/);
  });

  it('mounts the GA4 consent default and the deferred analytics islands, and only here', () => {
    expect(layout).toContain('<GaConsentDefault />');
    expect(layout).toContain('<DeferredAnalytics />');
    for (const studio of ['src/app/(studio)/layout.tsx', 'src/app/global-not-found.tsx']) {
      expect(read(studio)).not.toMatch(/Analytics|WebVitals|GaConsentDefault/);
    }
  });
});

describe('404 pages link to /contact', () => {
  it('both 404 files render common.notFound.links, which now include /contact', async () => {
    const { common } = await import('@/content/en/common');
    expect(common.notFound.links.map((l) => l.href)).toEqual(['/', '/services', '/documents', '/contact']);
    for (const file of ['src/app/(site)/not-found.tsx', 'src/app/global-not-found.tsx']) {
      expect(read(file)).toMatch(/notFound\.links\.map/);
    }
  });
});

describe('DeferredAnalytics', () => {
  it('renders nothing while neither NEXT_PUBLIC_GTM_ID nor NEXT_PUBLIC_GA_MEASUREMENT_ID is set', () => {
    expect(renderToStaticMarkup(<DeferredAnalytics />)).toBe('');
  });
});
