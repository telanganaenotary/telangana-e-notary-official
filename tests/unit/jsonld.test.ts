import { describe, expect, it } from 'vitest';
import { CATALOGUE_CATEGORIES, CATALOGUE_KINDS } from '@/data/catalogue/categories';
import { MEESEVA_DEPARTMENTS } from '@/data/meeseva/departments';
import { BUSINESS_PHONE_E164 } from '@/data/site';
import { readBusinessPhone } from '@/lib/business-phone';
import { SERVICE_KEYS } from '@/lib/domain/services/keys';
import { getDictionary } from '@/lib/i18n/get-dictionary';
import { DEFAULT_LOCALE } from '@/lib/i18n/locales';
import { formatIsoDate } from '@/lib/i18n/format-date';
import {
  buildBreadcrumbListJsonLd,
  buildProfessionalServiceJsonLd,
  buildServiceJsonLd,
  buildWebSiteJsonLd,
  type JsonLdObject,
} from '@/lib/seo/jsonld';
import { legalDocumentFor } from '@/lib/seo/legal-documents';
import {
  aboutMetadata,
  contactMetadata,
  documentCategoryMetadata,
  documentKindMetadata,
  documentsHubMetadata,
  homeMetadata,
  legalityMetadata,
  legalMetadata,
  meesevaDepartmentMetadata,
  meesevaIndexMetadata,
  nriMetadata,
  serviceMetadata,
  servicesIndexMetadata,
  truncateDescription,
} from '@/lib/seo/metadata';
import { absoluteUrl, allPublicPaths, documentCategoryPath, documentKindPath, LEGAL_SLUGS, legalPath, meesevaDepartmentPath, servicePath } from '@/lib/seo/urls';
import { siteUrl } from '@/lib/env/public';

const dict = getDictionary(DEFAULT_LOCALE);
// Same shape as the forbidden-pattern scan: an Indian mobile number not adjacent to other digits.
const INDIAN_MOBILE = /(?<!\d)(?:\+?91[\s-]?)?[6-9]\d{9}(?!\d)/;
const BANNED_TYPES = ['Notary', 'LegalService', 'Attorney', 'GovernmentOrganization'];

function typesIn(value: unknown, out: string[] = []): string[] {
  if (Array.isArray(value)) value.forEach((v) => typesIn(v, out));
  else if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) {
      if (k === '@type') out.push(...(Array.isArray(v) ? v.map(String) : [String(v)]));
      typesIn(v, out);
    }
  }
  return out;
}

describe('allPublicPaths (T9.1)', () => {
  const paths = allPublicPaths();

  it('lists exactly the 67 public URLs (docs/06 section 1 plus /legality and /corporate-desk), without duplicates', () => {
    expect(paths).toHaveLength(67);
    expect(new Set(paths).size).toBe(67);
  });

  it('breaks down per route family as in the docs/06 table', () => {
    const count = (re: RegExp) => paths.filter((p) => re.test(p)).length;
    expect(paths.filter((p) => ['/', '/about', '/contact', '/nri-services', '/legality', '/services', '/documents', '/meeseva-checklist'].includes(p))).toHaveLength(8);
    expect(count(/^\/services\/[^/]+$/)).toBe(9);
    expect(count(/^\/documents\/[^/]+$/)).toBe(4);
    expect(count(/^\/documents\/[^/]+\/[^/]+$/)).toBe(30);
    expect(count(/^\/meeseva-checklist\/[^/]+$/)).toBe(9);
    expect(count(/^\/legal\/[^/]+$/)).toBe(6);
  });

  it('never includes /studio or /api, a trailing slash, a query or an upper-case letter', () => {
    for (const p of paths) {
      expect(p, p).not.toMatch(/^\/(studio|api)(\/|$)/);
      expect(p, p).toMatch(/^\/[a-z0-9\-/]*$/);
      if (p !== '/') expect(p.endsWith('/'), p).toBe(false);
    }
  });

  it('uses the typed path builders', () => {
    expect(servicePath('affidavit')).toBe('/services/affidavit');
    expect(documentKindPath('nri')).toBe('/documents/nri');
    expect(documentCategoryPath('deed', 'x')).toBe('/documents/deeds/x');
    expect(meesevaDepartmentPath('revenue')).toBe('/meeseva-checklist/revenue');
    expect(legalPath('refund-policy')).toBe('/legal/refund-policy');
    for (const key of SERVICE_KEYS) expect(paths).toContain(servicePath(key));
    for (const kind of CATALOGUE_KINDS) expect(paths).toContain(documentKindPath(kind));
    for (const c of CATALOGUE_CATEGORIES) expect(paths).toContain(documentCategoryPath(c.kind, c.slug));
    for (const d of MEESEVA_DEPARTMENTS) expect(paths).toContain(meesevaDepartmentPath(d.id));
    for (const s of LEGAL_SLUGS) expect(paths).toContain(legalPath(s));
  });
});

describe('absoluteUrl (T9.1)', () => {
  it('prefixes the canonical origin and keeps the home page at the bare origin', () => {
    expect(absoluteUrl('/')).toBe(siteUrl);
    expect(absoluteUrl('/about')).toBe(`${siteUrl}/about`);
    expect(absoluteUrl('/about/')).toBe(`${siteUrl}/about`);
  });

  it('rejects relative paths, protocol-relative paths, queries and fragments', () => {
    for (const bad of ['about', '//evil.example', '/documents?q=a', '/documents#x', 'https://x.example/a']) {
      expect(() => absoluteUrl(bad), bad).toThrow();
    }
  });
});

describe('JSON-LD builders (T9.3)', () => {
  const all: JsonLdObject[] = [
    buildProfessionalServiceJsonLd(),
    buildProfessionalServiceJsonLd({ phone: '+9100000000' }),
    buildWebSiteJsonLd(),
    buildServiceJsonLd({ name: 'Affidavit', description: 'Draft an affidavit.', path: '/services/affidavit' }),
    buildBreadcrumbListJsonLd([
      { label: 'Home', href: '/' },
      { label: 'About', href: '/about' },
    ]),
  ];

  it('emits only schema.org types the project allows, never a legal or government type', () => {
    const types = all.flatMap((o) => typesIn(o));
    for (const banned of BANNED_TYPES) expect(types).not.toContain(banned);
    expect(new Set(all.map((o) => o['@type']))).toEqual(new Set(['ProfessionalService', 'WebSite', 'Service', 'BreadcrumbList']));
    for (const o of all) expect(o['@context']).toBe('https://schema.org');
  });

  it('describes the business with its address, hours and absolute URLs', () => {
    const b = buildProfessionalServiceJsonLd();
    expect(b['@type']).toBe('ProfessionalService');
    expect(b['name']).toBe(dict.common.meta.applicationName);
    expect(b['url']).toBe(absoluteUrl('/'));
    expect(String(b['@id'])).toMatch(/#business$/);
    expect(String(b['logo'])).toBe(absoluteUrl('/brand/logo.png'));
    expect(b['address']).toMatchObject({ '@type': 'PostalAddress', addressRegion: 'Telangana', addressCountry: 'IN' });
    const hours = b['openingHoursSpecification'] as { dayOfWeek: string[]; opens: string; closes: string }[];
    expect(hours[0]?.dayOfWeek).toHaveLength(6);
    expect(hours[0]).toMatchObject({ opens: '10:00', closes: '21:00' });
  });

  it('omits telephone unless a caller passes one (the home page never does), even though BUSINESS_PHONE_E164 is declared', () => {
    expect(readBusinessPhone()).toBe(BUSINESS_PHONE_E164);
    expect('telephone' in buildProfessionalServiceJsonLd()).toBe(false);
    expect(buildProfessionalServiceJsonLd({ phone: '+9100000000' })['telephone']).toBe('+9100000000');
    expect('telephone' in buildProfessionalServiceJsonLd({ phone: undefined })).toBe(false);
  });

  it('readBusinessPhone accepts only an E.164 string', () => {
    expect(readBusinessPhone({ BUSINESS_PHONE_E164: '+9100000000' })).toBe('+9100000000');
    expect(readBusinessPhone({ BUSINESS_PHONE_E164: '0000' })).toBeUndefined();
    expect(readBusinessPhone({ BUSINESS_PHONE_E164: 5 })).toBeUndefined();
    expect(readBusinessPhone({})).toBeUndefined();
  });

  it('builds the WebSite and Service nodes against the business node', () => {
    const site = buildWebSiteJsonLd();
    expect(site).toMatchObject({ '@type': 'WebSite', url: absoluteUrl('/'), inLanguage: 'en-IN' });
    expect(site['publisher']).toEqual({ '@id': buildProfessionalServiceJsonLd()['@id'] });
    const service = buildServiceJsonLd({ name: 'N', description: 'D', path: '/services/affidavit' });
    expect(service).toMatchObject({ '@type': 'Service', name: 'N', description: 'D', url: absoluteUrl('/services/affidavit') });
    expect(service['provider']).toEqual({ '@id': buildProfessionalServiceJsonLd()['@id'] });
  });

  it('numbers breadcrumb items from 1 with absolute URLs', () => {
    const list = buildBreadcrumbListJsonLd([
      { label: 'Home', href: '/' },
      { label: 'Contact us', href: '/contact' },
    ]);
    expect(list['itemListElement']).toEqual([
      { '@type': 'ListItem', position: 1, name: 'Home', item: absoluteUrl('/') },
      { '@type': 'ListItem', position: 2, name: 'Contact us', item: absoluteUrl('/contact') },
    ]);
  });

  it('contains no Indian mobile number', () => {
    expect(JSON.stringify(all.slice(0, 1).concat(all.slice(2)))).not.toMatch(INDIAN_MOBILE);
  });
});

describe('metadata builders (T9.2)', () => {
  const category = CATALOGUE_CATEGORIES[0]!;
  const department = MEESEVA_DEPARTMENTS[0]!;
  const pages = [
    ['/', homeMetadata()],
    ['/about', aboutMetadata()],
    ['/contact', contactMetadata()],
    ['/nri-services', nriMetadata()],
    ['/legality', legalityMetadata()],
    ['/services', servicesIndexMetadata()],
    ['/services/affidavit', serviceMetadata('affidavit', { title: 'Affidavit in Sirpur Kagaznagar', description: 'Help preparing an affidavit for use in Telangana, with a call back to confirm details.' })],
    ['/documents', documentsHubMetadata()],
    ...CATALOGUE_KINDS.map((k) => [documentKindPath(k), documentKindMetadata(k)] as const),
    [documentCategoryPath(category.kind, category.slug), documentCategoryMetadata(category)],
    ['/meeseva-checklist', meesevaIndexMetadata()],
    [meesevaDepartmentPath(department.id), meesevaDepartmentMetadata(department)],
    ...LEGAL_SLUGS.map((s) => [legalPath(s), legalMetadata(s)] as const),
  ] as const;

  it.each(pages)('%s has an absolute canonical, en_IN Open Graph and no phone number', (path, meta) => {
    expect(meta.alternates?.canonical).toBe(absoluteUrl(path));
    expect(meta.openGraph).toMatchObject({ locale: 'en_IN', siteName: dict.common.meta.applicationName, url: absoluteUrl(path) });
    expect(meta.openGraph?.images).toEqual([{ url: absoluteUrl('/opengraph-image.png'), width: 1200, height: 630, alt: dict.common.meta.applicationName }]);
    expect(String(meta.description).length).toBeGreaterThan(40);
    expect(JSON.stringify(meta)).not.toMatch(INDIAN_MOBILE);
  });

  it('uses the default title untemplated on the home page and the template elsewhere', () => {
    expect(homeMetadata().title).toEqual({ absolute: dict.common.meta.titleDefault });
    expect(aboutMetadata().title).toBe(dict.about.meta.title);
    expect(aboutMetadata().openGraph).toMatchObject({ title: `${dict.about.meta.title} | ${dict.common.meta.applicationName}` });
  });

  it('takes legal titles and descriptions from the document', () => {
    for (const slug of LEGAL_SLUGS) {
      const doc = legalDocumentFor(dict, slug);
      expect(legalMetadata(slug)).toMatchObject({ title: doc.title, description: doc.metaDescription });
    }
  });

  it('derives a category description from the intro, within 155 characters', () => {
    for (const c of CATALOGUE_CATEGORIES) expect(String(documentCategoryMetadata(c).description).length).toBeLessThanOrEqual(155);
  });

  it('truncates at a word boundary', () => {
    expect(truncateDescription('short text')).toBe('short text');
    const long = 'word '.repeat(60);
    const cut = truncateDescription(long);
    expect(cut.length).toBeLessThanOrEqual(155);
    expect(cut.endsWith('\u2026')).toBe(true);
    expect(cut).not.toMatch(/wor\u2026$/);
  });
});

describe('formatIsoDate', () => {
  it('formats a calendar date without shifting the day', () => {
    expect(formatIsoDate('2026-12-31', 'en')).toBe('31 December 2026');
    expect(formatIsoDate('not-a-date', 'en')).toBe('not-a-date');
  });
});
