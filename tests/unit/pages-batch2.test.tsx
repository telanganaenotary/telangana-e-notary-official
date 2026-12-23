import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { home } from '@/content/en/home';
import { HOME_PHOTOS } from '@/data/home-media';
import { SITE, SITE_ADDRESS_LINES } from '@/data/site';
import { ALL_CATALOGUE_ITEMS, itemsByCategoryId } from '@/data/catalogue';
import { CATALOGUE_CATEGORIES, CATALOGUE_KIND_SEGMENTS, CATALOGUE_KINDS } from '@/data/catalogue/categories';
import { MEESEVA_DEPARTMENTS } from '@/data/meeseva/departments';
import { StaticServiceContentRepository } from '@/lib/adapters/fallback/static-service-content-repository';
import { SERVICE_KEYS } from '@/lib/domain/services/keys';
import type { CoreServiceContent } from '@/lib/domain/services/content-schema';
import { getDictionary } from '@/lib/i18n/get-dictionary';
import { DEFAULT_LOCALE } from '@/lib/i18n/locales';
import { renderDocumentsCategory } from '@/views/documents-category';
import { renderDocumentsHub } from '@/views/documents-hub';
import { renderDocumentsKind } from '@/views/documents-kind';
import { renderHome } from '@/views/home';
import { renderMeeSevaDepartment } from '@/views/meeseva-department';
import { renderMeeSevaIndex } from '@/views/meeseva-index';
import { nriRelevantItems, renderNri } from '@/views/nri';
import { renderServiceDetail, statutoryNoteFor } from '@/views/service-detail';
import { renderServicesIndex } from '@/views/services-index';

const lang = DEFAULT_LOCALE;
const dict = getDictionary(lang);
const html = renderToStaticMarkup;
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;');
const count = (haystack: string, needle: string | RegExp) => (typeof needle === 'string' ? haystack.split(needle).length - 1 : (haystack.match(needle) ?? []).length);
const INDIAN_MOBILE = /(?<!\d)(?:\+?91[\s-]?)?[6-9]\d{9}(?!\d)/;
const ldTypes = (markup: string) =>
  [...markup.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].flatMap((m) => {
    const data = JSON.parse((m[1] ?? '').replaceAll('\\u003c', '<')) as { '@type': string } | { '@type': string }[];
    return (Array.isArray(data) ? data : [data]).map((d) => d['@type']);
  });

vi.mock('next/link', () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

const services = await new StaticServiceContentRepository().listAll();
const service = (key: (typeof SERVICE_KEYS)[number]): CoreServiceContent => {
  const found = services.find((s) => s.key === key);
  if (!found) throw new Error(`no ${key}`);
  return found;
};

describe('home (T9.22 to T9.24, docs/11 Amendment A2)', () => {
  const out = html(renderHome({ lang, services }));
  const visible = out.replace(/<script[^>]*>.*?<\/script>/gs, '');

  it('has one H1, the two hero CTAs and the six section headings', () => {
    expect(count(out, /<h1[ >]/g)).toBe(1);
    expect(out).toContain(esc(home.hero.titleHighlight));
    expect(out).toContain(`href="${home.hero.primaryCta.href}"`);
    expect(out).toContain(`href="${home.hero.secondaryCta.href}"`);
    for (const id of ['home-hero', 'home-services', 'home-how', 'home-audiences', 'home-library', 'home-meeseva', 'home-faq']) {
      expect(count(out, `id="${id}"`), id).toBe(1);
    }
  });

  it('shows the 9 service cards in fixed order, each with its own icon and link', () => {
    expect(count(out, '<article')).toBe(9 + 2); // 9 service cards + 2 audience cards
    const positions = SERVICE_KEYS.map((key) => out.indexOf(`href="/services/${key}"`));
    expect(positions.every((p) => p > 0)).toBe(true);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
    const icons = SERVICE_KEYS.map((key) => out.indexOf(`data-icon="${key}"`, out.indexOf('id="home-services"')));
    expect(icons.every((p) => p > 0)).toBe(true);
    expect([...icons].sort((a, b) => a - b)).toEqual(icons);
    // Each home card has its own action cue; the generic one stays on /services only.
    const desk = out.slice(out.indexOf('id="home-services"'), out.indexOf('id="home-how"'));
    for (const key of SERVICE_KEYS) {
      const start = desk.lastIndexOf('<article', desk.indexOf(`href="/services/${key}"`));
      const card = desk.slice(start, desk.indexOf('</article>', start));
      expect(card, key).toMatch(new RegExp(`<span[^>]*>${esc(home.services.ctas[key])}<svg`));
    }
    expect(desk).not.toContain(esc(dict.servicesStatic.ui.card.cta));
  });

  it('renders the home cards on the paper surface', () => {
    const desk = out.slice(out.indexOf('id="home-services"'), out.indexOf('id="home-how"'));
    expect(count(desk, 'bg-paper')).toBe(9);
  });

  it('uses no template numerals: no 01/02 serials and no numbered step badges (A5: only the two hero ledger serials)', () => {
    const heroStart = visible.indexOf('<section aria-labelledby="home-hero"');
    const heroEnd = visible.indexOf('</section>', heroStart);
    const heroHtml = visible.slice(heroStart, heroEnd);
    const rest = visible.slice(0, heroStart) + visible.slice(heroEnd);
    expect(rest).not.toMatch(/>\s*0[1-9]\s*</);
    expect(rest).not.toMatch(/>\s*[1-5]\s*<\/span>/);
    // In the hero, the only serials are the decorative register step numerals 01–04 (aria-hidden).
    expect([...heroHtml.matchAll(/<span([^>]*)>\s*(0[1-9])\s*</g)].map((m) => [m[1]?.includes('aria-hidden="true"'), m[2]])).toEqual([
      [true, '01'],
      [true, '02'],
      [true, '03'],
      [true, '04'],
    ]);
    expect(heroHtml).not.toMatch(/>\s*[1-5]\s*<\/span>/);
  });

  it('has the lifecycle list, the 5 process stations and 6 native FAQ items', () => {
    // Ordered lists: the hero sheet's clauses and register, and the process stations.
    expect(count(out, /<ol[ >]/g)).toBe(3);
    expect(home.howItWorks.steps).toHaveLength(5);
    for (const step of home.howItWorks.steps) expect(out).toContain(esc(step.title));
    expect(count(out, 'class="process-step ')).toBe(5);
    for (const item of home.howItWorks.highlights) expect(out).toContain(esc(item.label));
    expect(count(out, '<details')).toBe(6);
    expect(home.faq.items).toHaveLength(6);
  });

  it('has a GET search form that opens /documents?q= with a visible label', () => {
    expect(out).toMatch(/<form role="search"[^>]*action="\/documents" method="get"/);
    expect(out).toContain('name="q"');
    expect(out).toContain('<label for="home-finder-q"');
    expect(out).toContain('type="submit"');
  });

  it('links every shortcut, library kind and department to a real page, with no title counts', () => {
    const categoryPaths = new Set(CATALOGUE_CATEGORIES.map((c) => `/documents/${CATALOGUE_KIND_SEGMENTS[c.kind]}/${c.slug}`));
    const departmentPaths = new Set(MEESEVA_DEPARTMENTS.map((d) => `/meeseva-checklist/${d.id}`));
    for (const s of home.finder.shortcuts) {
      expect(categoryPaths.has(s.href) || departmentPaths.has(s.href), s.href).toBe(true);
      expect(out).toContain(`href="${s.href}"`);
    }
    for (const kind of CATALOGUE_KINDS) {
      expect(out).toContain(`href="/documents/${CATALOGUE_KIND_SEGMENTS[kind]}"`);
    }
    // Owner decision: the home page shows no catalogue or department counts.
    expect(out).not.toMatch(/\d+\s+titles/);
    expect(home.meesevaHub.heading).not.toMatch(/\d/);
    expect(home.meesevaHub.cta.label).not.toMatch(/\d/);
    for (const k of home.library.kinds) expect(k.detail).not.toMatch(/\d/);
    for (const d of home.meesevaHub.departments) {
      expect(departmentPaths.has(`/meeseva-checklist/${d.id}`), d.id).toBe(true);
      expect(out).toContain(`href="/meeseva-checklist/${d.id}"`);
    }
    expect(out).toContain(`href="${home.audiences.nri.cta.href}"`);
    expect(out).toContain(`href="${home.meesevaHub.cta.href}"`);
  });

  it('renders photos when present, otherwise the SVG scenes, without layout shift', () => {
    const photos = Object.values(HOME_PHOTOS).filter(Boolean).length;
    expect(count(out, 'data-media="photo"')).toBe(photos);
    expect(count(out, 'data-media="scene"')).toBe(3 - photos);
    // Editorial photos only: the hero's stamp-paper sheet is a decorative image (alt="") above the fold.
    // Service-card art is decorative too (the card title names the service): alt="", sized. SVG art
    // (7–10 KB) loads eagerly at low priority so no box is empty while scrolling; raster art is lazy
    // with an 800 px phone copy (PAGE_PLAN-09 I1).
    const imgs = out.match(/<img[^>]*>/g) ?? [];
    const cardArt = imgs.filter((tag) => tag.includes('src="/media/services/'));
    expect(cardArt).toHaveLength(9);
    for (const tag of cardArt) {
      expect(tag).toContain('alt=""');
      expect(tag).toContain('fetchPriority="low"');
      if (tag.includes('.svg"')) {
        expect(tag).toMatch(/loading="eager"/);
      } else {
        expect(tag).toMatch(/loading="lazy"/);
        expect(tag).toMatch(/srcSet="\/media\/services\/[\w-]+-800\.webp 800w, \/media\/services\/[\w-]+\.webp 1600w"/);
      }
      expect(tag).toMatch(/width="\d+" height="\d+"/);
    }
    const editorial = imgs.filter((tag) => !tag.includes('src="/stamp-paper-sample.webp"') && !tag.includes('src="/media/services/'));
    // The hero's stamp paper is now drawn (docs/plans/HOME-REDESIGN-2026-12.md Task 5): no photo.
    expect(count(out, 'src="/stamp-paper-sample.webp"')).toBe(0);
    for (const tag of editorial) {
      expect(tag).toMatch(/alt="[^"]+"/);
      expect(tag).toMatch(/loading="lazy"/);
      expect(tag).toMatch(/width="\d+" height="\d+"/);
    }
  });

  it('marks every SVG decorative and keeps crimson off controls and text', () => {
    const svgs = out.match(/<svg[^>]*>/g) ?? [];
    expect(svgs.length).toBeGreaterThan(40);
    for (const tag of svgs) expect(tag).toContain('aria-hidden="true"');
    for (const tag of out.match(/<(?:a|button|input)\b[^>]*>/g) ?? []) expect(tag).not.toMatch(/\b(?:bg|text|border)-seal\b/);
    expect(out).not.toMatch(/\btext-seal\b/);
  });

  it('carries no trust-facts block, no disclaimer block, no legal name and no street address (docs/11 positioning note)', () => {
    expect('trust' in home).toBe(false);
    expect('disclaimer' in home).toBe(false);
    expect(out).not.toContain('Facts you can check');
    expect(out).not.toContain('Shree Krishna Non Judicial Stamp');
    expect(out).not.toContain('id="home-disclaimer"');
    for (const paragraph of dict.common.footer.disclaimer) expect(out).not.toContain(esc(paragraph));
    for (const s of [SITE.legalName, SITE.address.streetAddress, SITE_ADDRESS_LINES[0]]) expect(out).not.toContain(s);
    // The visible copy is not framed around one town (JSON-LD keeps the locality for local search).
    expect(visible).not.toContain(SITE.address.locality);
  });

  it('describes the remote flow: call-back, Razorpay link and Speed Post or courier delivery', () => {
    const text = JSON.stringify(home);
    for (const s of ['Razorpay', 'India Speed Post', 'courier', 'WhatsApp']) expect(text).toContain(s);
    expect(text).not.toMatch(/never take payment|no payment is taken|Visit the office|walk-in/i);
    expect(out).toContain('Telangana e-Notary');
    expect(out).not.toMatch(/eNotary/);
  });

  it('says notarisation is in person wherever the home copy mentions it', () => {
    const blocks = [home.howItWorks.intro, ...home.faq.items.map((i) => `${i.question} ${i.answer}`)];
    for (const block of blocks.filter((b) => /notari[sz]/i.test(b) && !/online\?$/.test(b))) {
      expect(block, block).toMatch(/in person/i);
    }
  });

  it('emits ProfessionalService and WebSite JSON-LD only, and no phone number', () => {
    expect(ldTypes(out)).toEqual(['ProfessionalService', 'WebSite']);
    expect(out).not.toMatch(INDIAN_MOBILE);
    expect(out).not.toMatch(/"telephone"|tel:/);
  });

  it('no longer carries the Day 2 placeholder', () => {
    expect('placeholder' in home).toBe(false);
    expect(out).not.toContain('Launching 31 December');
  });

  it('marks a paused service on its card', () => {
    const paused = services.map((s) => (s.key === 'legal-suggestion' ? { ...s, isActive: false } : s));
    const markup = html(renderHome({ lang, services: paused }));
    expect(count(markup, esc(dict.servicesStatic.ui.card.pausedBadge))).toBe(1);
  });
});

describe('services index (T9.25, T9.26)', () => {
  const out = html(renderServicesIndex({ lang, services }));

  it('has breadcrumbs, one H1, the intro and all 9 cards', () => {
    expect(count(out, /<h1[ >]/g)).toBe(1);
    expect(out).toContain(esc(dict.servicesStatic.index.intro));
    expect(count(out, '<article')).toBe(9);
    // /services keeps the default card: generic CTA, white surface.
    expect(count(out, esc(dict.servicesStatic.ui.card.cta))).toBe(9);
    expect(out).not.toContain('bg-paper');
    expect(out).toContain('aria-current="page"');
    expect(ldTypes(out)).toEqual(['BreadcrumbList']);
  });
});

describe('service detail (T9.27)', () => {
  it.each(SERVICE_KEYS)('/services/%s has the H1 block, statutory note, fee panel and the form at #request', (key) => {
    const svc = service(key);
    const out = html(renderServiceDetail({ lang, service: svc }));
    expect(count(out, /<h1[ >]/g)).toBe(1);
    expect(out).toContain(esc(svc.title));
    expect(out).toContain('role="note"');
    expect(out).toContain(esc(dict.servicesStatic.ui.fees.heading));
    expect(count(out, 'id="request"')).toBe(1);
    expect(out).toContain(esc(dict.forms.common.startRequest));
    expect(ldTypes(out)).toEqual(['Service', 'BreadcrumbList']);
    expect(out).not.toMatch(INDIAN_MOBILE);
  });

  it('shows the in-person notarisation notice on notarise-now and affidavit only', () => {
    const note = esc(dict.forms.notarise.inPersonNote);
    for (const key of SERVICE_KEYS) {
      const out = html(renderServiceDetail({ lang, service: service(key) }));
      expect(count(out, note), key).toBe(key === 'notarise-now' || key === 'affidavit' ? 1 : 0);
    }
  });

  it('replaces the form with the paused notice, keeps #request, and hides the hero CTA', () => {
    const paused: CoreServiceContent = { ...service('notarise-now'), isActive: false, pausedMessage: 'Back on Monday.' };
    const out = html(renderServiceDetail({ lang, service: paused }));
    expect(out).toContain(esc(dict.servicesStatic.ui.paused.title));
    expect(out).toContain('Back on Monday.');
    expect(count(out, 'id="request"')).toBe(1);
    expect(out).not.toContain(esc(dict.forms.common.startRequest));
    expect(out).not.toContain(`href="#request"`);
  });

  it('uses the static default message for a paused service without a CMS message', () => {
    const out = html(renderServiceDetail({ lang, service: { ...service('affidavit'), isActive: false } }));
    expect(out).toContain(esc(dict.servicesStatic.ui.paused.defaultMessage));
  });

  it('swaps the first sentence of the MeeSeva note for an authorised centre only', () => {
    const base = dict.servicesStatic.services['meeseva-application'].statutoryNote;
    expect(statutoryNoteFor('meeseva-application', dict.servicesStatic, null)).toBe(base);
    const authorised = statutoryNoteFor('meeseva-application', dict.servicesStatic, 'MS-1234');
    expect(authorised.startsWith('We are an authorised MeeSeva centre, ID MS-1234.')).toBe(true);
    expect(authorised).toContain('Applications are filed through official MeeSeva channels');
    expect(authorised).not.toContain('We help you prepare documents for MeeSeva services.');
    expect(statutoryNoteFor('affidavit', dict.servicesStatic, 'MS-1234')).toBe(dict.servicesStatic.services.affidavit.statutoryNote);
  });
});

describe('documents hub, kind and category pages (T9.29 to T9.34)', () => {
  it('the hub has the search box, and a link for each of the 4 kinds with no title counts', () => {
    const out = html(renderDocumentsHub({ lang }));
    expect(count(out, /<h1[ >]/g)).toBe(1);
    expect(out).toContain('role="search"');
    expect(out).toContain(esc(dict.documents.hub.searchLabel));
    for (const kind of CATALOGUE_KINDS) expect(out).toContain(esc(dict.documents.kinds[kind].tabLabel));
    expect(out).not.toMatch(/\d+\s+titles/);
    expect(ldTypes(out)).toEqual(['BreadcrumbList']);
  });

  it.each(CATALOGUE_KINDS)('the %s index lists every category, with no counts', (kind) => {
    const out = html(renderDocumentsKind({ lang, kind }));
    const categories = CATALOGUE_CATEGORIES.filter((c) => c.kind === kind);
    expect(count(out, /<h1[ >]/g)).toBe(1);
    for (const c of categories) expect(out).toContain(esc(c.title));
    expect(count(out, /<li class="relative/g)).toBe(categories.length);
    expect(out).not.toMatch(/\d+\s+titles/);
    expect(ldTypes(out)).toEqual(['BreadcrumbList']);
  });

  it.each(CATALOGUE_CATEGORIES.map((c) => [c.slug, c] as const))('category %s lists every title as an anchored ItemRow inside one <ul>', (_slug, category) => {
    const items = itemsByCategoryId()[category.id] ?? [];
    expect(items.length).toBeGreaterThan(0);
    const out = html(renderDocumentsCategory({ lang, category, items }));
    expect(count(out, /<h1[ >]/g)).toBe(1);
    expect(out).toContain(esc(category.intro));
    expect(count(out, /<li id="/g)).toBe(items.length);
    for (const item of items) expect(out).toContain(`<li id="${item.id}"`);
    expect(out).toMatch(/<ul class="flex flex-col gap-3"><li id="/);
    expect(out).not.toMatch(/\d+\s+titles/);
    expect(out).toContain(esc(dict.documents.kinds[category.kind].tabLabel));
    expect(ldTypes(out)).toEqual(['BreadcrumbList']);
    expect(out).toContain('"position":4');
  });
});

describe('MeeSeva pages (T9.35 to T9.38)', () => {
  it('the index has the 9 departments, the static note and the review date', () => {
    const out = html(renderMeeSevaIndex({ lang }));
    expect(count(out, /<h1[ >]/g)).toBe(1);
    for (const d of MEESEVA_DEPARTMENTS) expect(out).toContain(`href="/meeseva-checklist/${d.id}"`);
    expect(out).toContain(esc(dict.meeseva.staticNote));
    expect(out).toContain('Checklist last reviewed 14 December 2026');
  });

  it.each(MEESEVA_DEPARTMENTS.map((d) => [d.id, d] as const))('department %s shows every service and checklist item, statically', (_id, department) => {
    const out = html(renderMeeSevaDepartment({ lang, department }));
    expect(count(out, /<h1[ >]/g)).toBe(1);
    expect(out).toContain(esc(department.intro));
    for (const svc of department.services) {
      expect(out).toContain(esc(svc.title));
      for (const item of svc.checklist) expect(out).toContain(esc(item.label));
    }
    const identity = department.services.flatMap((s) => s.checklist).filter((i) => i.identityDocument).length;
    expect(count(out, esc(dict.meeseva.checklist.identityReminder))).toBe(identity);
    expect(out).toContain('Checklist last reviewed 14 December 2026');
    expect(out).not.toMatch(/\d+\s+services/);
    expect(out).toContain('href="/services/meeseva-application#request"');
    expect(out).not.toContain('type="radio"');
    expect(ldTypes(out)).toEqual(['BreadcrumbList']);
  });
});

describe('NRI page (T9.39, T9.40)', () => {
  const out = html(renderNri({ lang }));
  const items = nriRelevantItems();

  it('has one H1, the guidance sections and links to the NRI services', () => {
    expect(count(out, /<h1[ >]/g)).toBe(1);
    for (const heading of [dict.nri.documents.heading, dict.nri.execution.heading, dict.nri.stamping.heading, dict.nri.courier.heading, dict.nri.callback.heading, dict.nri.servicesHeading]) {
      expect(out).toContain(esc(heading));
    }
    for (const key of ['document-drafting', 'affidavit', 'notarise-now', 'e-bond-paper']) expect(out).toContain(`href="/services/${key}"`);
    expect(out).toContain(esc(dict.nri.caution));
  });

  it('lists every NRI-relevant catalogue title once, as ItemRows grouped by kind', () => {
    expect(items.length).toBe(ALL_CATALOGUE_ITEMS.filter((i) => i.nriRelevant).length);
    expect(items.length).toBeGreaterThan(20);
    expect(count(out, /<li id="/g)).toBe(items.length);
    // PAGE_PLAN-10: one list per kind, two columns from lg; titles are h4 under the kind's h3.
    expect(out).toMatch(/<ul class="mt-5 grid gap-3 lg:grid-cols-2"><li id="/);
    for (const item of items) expect(out).toContain(`<li id="${item.id}"`);
    expect(out).not.toMatch(/\d+\s+titles/);
  });

  it('orders titles by kind, then category', () => {
    const kindIndex = (k: string) => CATALOGUE_KINDS.findIndex((x) => x === k);
    const kinds = items.map((i) => kindIndex(i.kind));
    expect([...kinds].sort((a, b) => a - b)).toEqual(kinds);
  });
});

describe('source rules for the new pages', () => {
  const files = [
    'src/views/home.tsx',
    'src/views/services-index.tsx',
    'src/views/service-detail.tsx',
    'src/views/documents-hub.tsx',
    'src/views/documents-kind.tsx',
    'src/views/documents-category.tsx',
    'src/views/meeseva-index.tsx',
    'src/views/meeseva-department.tsx',
    'src/views/nri.tsx',
  ];

  it.each(files)('%s has no hard-coded phone number, "use client" or raw HTML injection', (file) => {
    const source = readFileSync(join(process.cwd(), file), 'utf8');
    expect(source).not.toMatch(INDIAN_MOBILE);
    expect(source).not.toMatch(/^['"]use client['"]/m);
    expect(source).not.toContain('dangerouslySetInnerHTML');
  });
});
