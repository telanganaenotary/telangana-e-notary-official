import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { SERVICES_FALLBACK } from '@/data/services-fallback';
import { CATALOGUE_CATEGORIES } from '@/data/catalogue/categories';
import { MEESEVA_DEPARTMENT_IDS } from '@/data/meeseva/departments';
import { StaticServiceContentRepository } from '@/lib/adapters/fallback/static-service-content-repository';
import { SERVICE_KEYS } from '@/lib/domain/services/keys';
import { mergeServiceContent } from '@/lib/domain/services/merge';
import type { ServiceContentRepository } from '@/lib/ports/service-content-repository';
import { absoluteUrl, allPublicPaths } from '@/lib/seo/urls';
import { BACKGROUND_COLOR, THEME_COLOR } from '@/lib/seo/theme';

const repo = vi.hoisted(() => ({ current: undefined as unknown as ServiceContentRepository }));
vi.mock('@/lib/container', () => ({ getServiceContentRepository: () => repo.current }));

repo.current = new StaticServiceContentRepository();

const read = (file: string) => readFileSync(join(process.cwd(), file), 'utf8');
const notFoundDigest = expect.stringContaining('404');
type Props<T> = Parameters<T extends (props: infer P) => unknown ? (props: P) => unknown : never>[0];
const props = <T extends (p: never) => unknown>(params: Record<string, string>) => ({ params: Promise.resolve(params) }) as unknown as Props<T>;

describe('robots.ts (T9.41)', async () => {
  const { default: robots } = await import('@/app/robots');
  const result = robots();

  it('allows everything except /studio and /api, and points at the absolute sitemap', () => {
    expect(result.rules).toEqual({ userAgent: '*', allow: '/', disallow: ['/studio', '/api'] });
    expect(result.sitemap).toBe(absoluteUrl('/sitemap.xml'));
  });
});

describe('sitemap.ts (T9.42)', async () => {
  const { default: sitemap } = await import('@/app/sitemap');

  it('lists exactly the 67 public URLs, absolute and unique, never /studio or /api', async () => {
    const entries = await sitemap();
    const urls = entries.map((e) => e.url);
    expect(urls).toHaveLength(67);
    expect(new Set(urls).size).toBe(67);
    expect(urls).toContain(absoluteUrl('/corporate-desk'));
    expect(urls).toEqual(allPublicPaths().map(absoluteUrl));
    for (const url of urls) {
      expect(url.startsWith('http')).toBe(true);
      expect(url).not.toMatch(/\/(studio|api)(\/|$)/);
      expect(url).not.toMatch(/[?#]/);
    }
  });

  it('has no lastModified for fallback content (no invented dates)', async () => {
    const entries = await sitemap();
    expect(entries.every((e) => e.lastModified === undefined)).toBe(true);
  });

  it('uses the CMS update time for each service page, and the latest one for / and /services', async () => {
    const docs = SERVICE_KEYS.map((key, index) => ({
      ...structuredClone(SERVICES_FALLBACK[key]),
      _updatedAt: `2026-12-${String(10 + index).padStart(2, '0')}T08:00:00Z`,
    }));
    const { services } = mergeServiceContent(docs, SERVICES_FALLBACK);
    repo.current = { listAll: async () => services, getByKey: async (key) => services.find((s) => s.key === key) };
    try {
      const entries = await sitemap();
      const at = (path: string) => entries.find((e) => e.url === absoluteUrl(path))?.lastModified;
      expect(at('/services/e-bond-paper')).toEqual(new Date('2026-12-10T08:00:00Z'));
      expect(at('/services/advocate-notice')).toEqual(new Date('2026-12-17T08:00:00Z'));
      expect(at('/services/pan-card')).toEqual(new Date('2026-12-18T08:00:00Z'));
      expect(at('/')).toEqual(new Date('2026-12-18T08:00:00Z'));
      expect(at('/services')).toEqual(new Date('2026-12-18T08:00:00Z'));
      expect(at('/about')).toBeUndefined();
      expect(at('/legal/privacy')).toBeUndefined();
    } finally {
      repo.current = new StaticServiceContentRepository();
    }
  });

  it('ignores an unparseable update time', async () => {
    const services = (await new StaticServiceContentRepository().listAll()).map((s) => ({ ...s, updatedAt: 'not a date' }));
    repo.current = { listAll: async () => services, getByKey: async (key) => services.find((s) => s.key === key) };
    try {
      expect((await sitemap()).every((e) => e.lastModified === undefined)).toBe(true);
    } finally {
      repo.current = new StaticServiceContentRepository();
    }
  });
});

describe('manifest.ts and icon.svg (T9.43, T9.44)', async () => {
  const { default: manifest } = await import('@/app/manifest');
  const result = manifest();
  const css = read('src/app/(site)/globals.css');

  it('names the app and uses the docs/02 brand colours', () => {
    expect(result.name).toBe('Telangana e-Notary');
    expect(result.short_name).toBe('e-Notary');
    expect(result.lang).toBe('en-IN');
    expect(result.theme_color).toBe(THEME_COLOR);
    expect(result.background_color).toBe(BACKGROUND_COLOR);
    expect(result.description).not.toMatch(/\d{10}/);
  });

  it('keeps the colour constants in step with the CSS tokens', () => {
    expect(css).toMatch(new RegExp(`--color-navy-900:\\s*${THEME_COLOR}`, 'i'));
    expect(css).toMatch(new RegExp(`--color-white:\\s*${BACKGROUND_COLOR}`, 'i'));
  });

  it('points its icon at a file that exists in public/', () => {
    const icon = result.icons?.[0];
    expect(icon).toMatchObject({ type: 'image/svg+xml', sizes: 'any' });
    expect(() => read(`public${icon?.src ?? ''}`)).not.toThrow();
  });

  it('the favicon is the brand seal: identical to public/brand/logo-mark.svg and under 2 KB', () => {
    const icon = read('src/app/icon.svg');
    expect(icon).toBe(read('public/brand/logo-mark.svg'));
    expect(Buffer.byteLength(icon)).toBeLessThan(2048);
    expect(icon).toContain('#B91C1C');
    expect(icon).not.toMatch(/<script|<text|<image/i);
  });
});

/**
 * The dynamic pages return `<Suspense fallback><Content params/></Suspense>` (Next 16 needs a boundary
 * around `params`). This runs the inner Content component, so a test sees what the boundary renders
 * or the notFound() it throws.
 */
function content(element: unknown): Promise<unknown> {
  const suspense = element as { type: unknown; props: { fallback?: unknown; children: { type: (p: unknown) => Promise<unknown>; props: unknown } } };
  expect(suspense.props.fallback, 'fallback').toBeDefined();
  return suspense.props.children.type(suspense.props.children.props);
}
describe('dynamic routes: params, not-found and metadata (T9.28, T9.32, T9.34, T9.38)', () => {
  it('/services/[slug] prerenders all 8 slugs, 404s an unknown one first, and builds metadata', async () => {
    const page = await import('@/app/(site)/services/[slug]/page');
    expect(page.generateStaticParams()).toEqual(SERVICE_KEYS.map((slug) => ({ slug })));
    await expect(content(page.default(props<typeof page.default>({ slug: 'nope' })))).rejects.toMatchObject({ digest: notFoundDigest });
    await expect(page.generateMetadata(props<typeof page.generateMetadata>({ slug: 'nope' }))).rejects.toMatchObject({ digest: notFoundDigest });

    const meta = await page.generateMetadata(props<typeof page.generateMetadata>({ slug: 'affidavit' }));
    expect(meta.title).toBe(SERVICES_FALLBACK.affidavit.seo.title);
    expect(meta.alternates?.canonical).toBe(absoluteUrl('/services/affidavit'));
    expect(JSON.stringify(meta)).not.toMatch(/\d{10}/);
  });

  it('falls back to "<title> across Telangana" and the short description without CMS SEO fields', async () => {
    const page = await import('@/app/(site)/services/[slug]/page');
    const base = await new StaticServiceContentRepository().listAll();
    const services = base.map((s) => (s.key === 'affidavit' ? { ...s, seo: {} } : s));
    repo.current = { listAll: async () => services, getByKey: async (key) => services.find((s) => s.key === key) };
    try {
      const meta = await page.generateMetadata(props<typeof page.generateMetadata>({ slug: 'affidavit' }));
      expect(meta.title).toBe(`${SERVICES_FALLBACK.affidavit.title} across Telangana`);
      expect(meta.description).toBe(SERVICES_FALLBACK.affidavit.shortDescription);
    } finally {
      repo.current = new StaticServiceContentRepository();
    }
  });

  it('prefers the CMS SEO title and description', async () => {
    const page = await import('@/app/(site)/services/[slug]/page');
    const base = await new StaticServiceContentRepository().listAll();
    const services = base.map((s) => (s.key === 'affidavit' ? { ...s, seo: { title: 'Affidavit help', description: 'CMS description of the affidavit service.' } } : s));
    repo.current = { listAll: async () => services, getByKey: async (key) => services.find((s) => s.key === key) };
    try {
      const meta = await page.generateMetadata(props<typeof page.generateMetadata>({ slug: 'affidavit' }));
      expect(meta.title).toBe('Affidavit help');
      expect(meta.description).toBe('CMS description of the affidavit service.');
    } finally {
      repo.current = new StaticServiceContentRepository();
    }
  });

  it('/services/[slug] 404s when the repository has no such service', async () => {
    const page = await import('@/app/(site)/services/[slug]/page');
    repo.current = { listAll: async () => [], getByKey: async () => undefined };
    try {
      await expect(content(page.default(props<typeof page.default>({ slug: 'affidavit' })))).rejects.toMatchObject({ digest: notFoundDigest });
    } finally {
      repo.current = new StaticServiceContentRepository();
    }
  });

  it('/documents/[kind] prerenders the 4 kinds and 404s an unknown one', async () => {
    const page = await import('@/app/(site)/documents/[kind]/page');
    expect(page.generateStaticParams().map((p) => p.kind)).toEqual(['affidavits', 'deeds', 'agreements', 'nri']);
    await expect(content(page.default(props<typeof page.default>({ kind: 'wills' })))).rejects.toMatchObject({ digest: notFoundDigest });
    const meta = await page.generateMetadata(props<typeof page.generateMetadata>({ kind: 'deeds' }));
    expect(meta.alternates?.canonical).toBe(absoluteUrl('/documents/deeds'));
  });

  it('/documents/[kind]/[category] prerenders the 30 hubs and 404s a wrong kind, category or pair', async () => {
    const page = await import('@/app/(site)/documents/[kind]/[category]/page');
    const params = page.generateStaticParams();
    expect(params).toHaveLength(CATALOGUE_CATEGORIES.length);
    expect(params).toHaveLength(30);
    expect(new Set(params.map((p) => `${p.kind}/${p.category}`)).size).toBe(30);
    const first = params[0];
    expect(first).toBeDefined();
    await expect(content(page.default(props<typeof page.default>({ kind: 'wills', category: 'x' })))).rejects.toMatchObject({ digest: notFoundDigest });
    await expect(content(page.default(props<typeof page.default>({ kind: 'affidavits', category: 'nope' })))).rejects.toMatchObject({ digest: notFoundDigest });
    // A real category under the wrong kind is also unknown.
    const deed = params.find((p) => p.kind === 'deeds');
    await expect(content(page.default(props<typeof page.default>({ kind: 'affidavits', category: deed?.category ?? '' })))).rejects.toMatchObject({ digest: notFoundDigest });
    const meta = await page.generateMetadata(props<typeof page.generateMetadata>(first as Record<string, string>));
    expect(meta.alternates?.canonical).toBe(absoluteUrl(`/documents/${first?.kind}/${first?.category}`));
  });

  it('/meeseva-checklist/[department] prerenders the 9 departments and 404s an unknown one', async () => {
    const page = await import('@/app/(site)/meeseva-checklist/[department]/page');
    expect(page.generateStaticParams()).toEqual(MEESEVA_DEPARTMENT_IDS.map((department) => ({ department })));
    await expect(content(page.default(props<typeof page.default>({ department: 'nope' })))).rejects.toMatchObject({ digest: notFoundDigest });
    const meta = await page.generateMetadata(props<typeof page.generateMetadata>({ department: 'revenue' }));
    expect(meta.alternates?.canonical).toBe(absoluteUrl('/meeseva-checklist/revenue'));
  });

  it('no dynamic page exports a banned segment option', () => {
    for (const file of [
      'src/app/(site)/services/[slug]/page.tsx',
      'src/app/(site)/documents/[kind]/page.tsx',
      'src/app/(site)/documents/[kind]/[category]/page.tsx',
      'src/app/(site)/meeseva-checklist/[department]/page.tsx',
      'src/app/robots.ts',
      'src/app/sitemap.ts',
      'src/app/manifest.ts',
    ]) {
      expect(read(file), file).not.toMatch(/export const (dynamic|dynamicParams|revalidate|runtime|fetchCache)\b/);
    }
  });
});
