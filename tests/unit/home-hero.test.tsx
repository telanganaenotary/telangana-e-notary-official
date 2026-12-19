import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { DeskScene, DispatchScene, MeridianScene } from '@/components/home/editorial-scenes';
import { HomeHero, splitTitle } from '@/components/home/hero';
import { HomeIcon } from '@/components/home/home-icons';
import { MediaFrame } from '@/components/home/media-frame';
import { DocumentFacts, LivingDocument } from '@/components/home/living-document';
import { ServiceIcon } from '@/components/services/service-icon';
import { home } from '@/content/en/home';
import { HOME_PHOTOS } from '@/data/home-media';
import { SITE } from '@/data/site';
import { DENOMINATIONS } from '@/data/stamp/denominations';
import { SERVICE_KEYS } from '@/lib/domain/services/keys';
import type { HomeIconName } from '@/lib/i18n/types';

vi.mock('next/link', () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

const html = renderToStaticMarkup;
const read = (file: string) => readFileSync(join(process.cwd(), file), 'utf8');
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;');
const hero = home.hero;
const out = html(<HomeHero hero={hero} />);
const svgTags = (markup: string) => markup.match(/<svg[^>]*>/g) ?? [];

describe('home hero (docs/11 Amendment A2, section 1)', () => {
  it('renders one H1 with the teal highlight phrase from home.ts', () => {
    expect(out.match(/<h1[ >]/g)).toHaveLength(1);
    expect(hero.title).toContain(hero.titleHighlight);
    const [before, highlight, after] = splitTitle(hero.title, hero.titleHighlight);
    expect(`${before}${highlight}${after}`).toBe(hero.title);
    expect(out).toMatch(new RegExp(`<h1 id="home-hero" class="[^"]*font-extrabold[^"]*tracking-\\[-0\\.025em\\][^"]*text-navy-900">`));
    expect(out).toMatch(new RegExp(`<span class="text-teal-700 [^"]*box-decoration-break:clone[^"]*">${esc(hero.titleHighlight)}</span>`));
  });

  it('falls back to the plain title when the highlight is missing', () => {
    expect(splitTitle('Plain title', 'absent')).toEqual(['Plain title', '', '']);
    expect(splitTitle('Plain title', '')).toEqual(['Plain title', '', '']);
  });

  it('has the crimson eyebrow mark, the sub-line and two 48 px CTAs', () => {
    expect(out).toContain(esc(hero.eyebrow));
    expect(out).toContain('<span aria-hidden="true" class="size-1.5 shrink-0 bg-seal"></span>');
    expect(out).toContain(esc(hero.subline));
    for (const cta of [hero.primaryCta, hero.secondaryCta]) {
      expect(out).toMatch(new RegExp(`<a href="${cta.href}" class="[^"]*min-h-12[^"]*rounded-xl`));
      expect(out).toContain(esc(cta.label));
    }
    expect(out).toMatch(/<a href="\/services" class="[^"]*bg-teal-700[^"]*"/);
    expect(out).toMatch(/<a href="\/documents" class="[^"]*border-navy-900\/20[^"]*"/);
  });

  it('shows the three assurances with dual-tone icons', () => {
    expect(hero.assurances).toHaveLength(3);
    for (const item of hero.assurances) {
      expect(out).toContain(esc(item.label));
      expect(out).toContain(`data-icon="${item.icon}"`);
    }
  });

  it('keeps the H1 column free of motion classes and inline styles (LCP stays static text)', () => {
    const left = out.slice(0, out.indexOf('hero-stage'));
    expect(left).toContain('<h1');
    const classes = [...left.matchAll(/class="([^"]*)"/g)].map((m) => m[1]).join(' ');
    expect(classes).not.toMatch(/\b(?:reveal|reveal-stagger|doc-line|doc-sign|doc-tick|doc-sheet|doc-stamp|stamp)\b/);
    expect(left).not.toMatch(/style="/);
  });

  it('never shows the business legal name, the street address or the old spelling', () => {
    for (const s of [SITE.legalName, SITE.address.streetAddress, 'Rajiv Nagar', 'Forest Office']) expect(out).not.toContain(s);
    expect(JSON.stringify(hero)).not.toContain(SITE.legalName);
    expect(out).not.toMatch(/eNotary/);
  });

  it('does not imply online notarisation anywhere in the hero', () => {
    expect(JSON.stringify(hero)).not.toMatch(/notari[sz]/i);
  });
});

describe('living document (docs/11 Amendment A3)', () => {
  const doc = html(<LivingDocument lifecycle={hero.lifecycle} />);
  const art = doc.slice(0, doc.indexOf('doc-slip'));
  const slip = doc.slice(doc.indexOf('doc-slip'));

  it('puts the 4 lifecycle steps on the slip as an ordered list, in DOM order, labelled by its caption', () => {
    expect(hero.lifecycle.steps).toHaveLength(4);
    expect(slip).toContain('<ol aria-labelledby="hero-slip-caption"');
    expect(slip).toContain(`id="hero-slip-caption" class="`);
    expect(slip).toContain(esc(hero.lifecycle.caption));
    const positions = hero.lifecycle.steps.map((s) => slip.indexOf(`<span>${esc(s)}</span>`));
    expect(positions.every((p) => p > 0)).toBe(true);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
    expect(slip.match(/class="doc-tick /g)).toHaveLength(4);
  });

  it('keeps every SVG and the whole sheet decorative', () => {
    expect(svgTags(slip).every((tag) => tag.includes('aria-hidden="true"'))).toBe(true);
    expect(art.match(/<div aria-hidden="true"/g)?.length).toBeGreaterThanOrEqual(2);
    expect(art).toContain('class="doc-line"');
    expect(art.match(/class="doc-line"/g)).toHaveLength(8);
    expect(art).toContain('doc-sign');
    expect(art).toContain(esc(hero.lifecycle.art.sheetTitle));
    expect(art).toContain(esc(hero.lifecycle.art.stampText));
  });

  it('draws only generic art: no values, serials, emblems, filters or raster images', () => {
    expect(art).not.toMatch(/<image|<img|<filter|feTurbulence|qr/i);
    const texts = [...art.matchAll(/<text[^>]*>([^<]*)</g)].map((m) => m[1]).join(' ');
    expect(texts).not.toMatch(/\d{2,}|₹/);
    expect(texts).not.toMatch(/official|government|department|notarised|certified|approved|verified/i);
    expect(hero.lifecycle.art.stampText).not.toMatch(/notari|approved|verified|official|certified/i);
  });

  it('uses unique ids so the stamp mask and band clip never collide', () => {
    const ids = [...doc.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('shows the stamp range from the denomination data and the NRI countries as a list', () => {
    const facts = html(<DocumentFacts facts={hero.lifecycle.facts} />);
    expect(facts).toContain(esc(hero.lifecycle.facts.stampPaper.label));
    expect(facts).toContain(`<ol aria-label="${esc(hero.lifecycle.facts.stampPaper.scaleLabel)}"`);
    for (const d of DENOMINATIONS) expect(facts).toContain(`>${d.label}</span>`);
    expect(facts.match(/<li[ >]/g)?.length).toBe(DENOMINATIONS.length + hero.lifecycle.facts.nriDesk.countries.length);
    for (const c of hero.lifecycle.facts.nriDesk.countries) expect(facts).toContain(`<li>${c}</li>`);
    expect(facts).toContain('airmail-edge');
    expect(facts).not.toMatch(/rounded-full/);
  });

  it('wraps the art in the HeroStage island with a pause control that starts hidden', () => {
    expect(out).toContain('class="hero-stage');
    expect(out).toMatch(/<button type="button" class="hero-pause [^"]*" aria-label="Pause animation"/);
    expect(out).not.toContain('data-live');
    const island = read('src/components/home/hero-stage.tsx');
    expect(island.startsWith('"use client";')).toBe(true);
    expect(island).toContain('prefers-reduced-motion: reduce');
    expect(island).toContain('IntersectionObserver');
  });
});
describe('dual-tone icons', () => {
  it('gives each of the 8 services its own decorative glyph', () => {
    const glyphs = SERVICE_KEYS.map((key) => html(<ServiceIcon serviceKey={key} />));
    for (const [i, markup] of glyphs.entries()) {
      expect(markup).toMatch(new RegExp(`^<svg[^>]*aria-hidden="true"[^>]*data-icon="${SERVICE_KEYS[i]}"`));
      expect(markup).toContain('class="duo-b"');
      expect(markup).toMatch(/class="duo-(?:l|a)"/);
    }
    const bodies = glyphs.map((m) => m.replace(/^<svg[^>]*>/, ''));
    expect(new Set(bodies).size).toBe(SERVICE_KEYS.length);
  });

  it('renders every home icon named in the dictionary', () => {
    const json = JSON.stringify(home);
    const names = [...new Set([...json.matchAll(/"icon":"([a-z-]+)"/g)].map((m) => m[1] as HomeIconName))];
    expect(names.length).toBeGreaterThan(10);
    for (const name of names) {
      const markup = html(<HomeIcon name={name} />);
      expect(markup, name).toMatch(/^<svg[^>]*aria-hidden="true"/);
      expect(markup, name).toContain('class="duo-b"');
    }
  });
});

describe('editorial photos and scenes (docs/11 Amendment A2, §10.7)', () => {
  const scenes = [
    html(<DeskScene />),
    html(<MeridianScene origin={home.audiences.nri.sceneLabels.origin} cities={home.audiences.nri.sceneLabels.cities} />),
    html(<DispatchScene />),
  ];

  it('are decorative SVG with no raster, filter, emblem or serial-like numbers', () => {
    for (const scene of scenes) {
      expect(scene).toMatch(/^<svg[^>]*aria-hidden="true"/);
      expect(scene).not.toMatch(/<image|<img|<filter|feTurbulence|qr/i);
      const texts = [...scene.matchAll(/<text[^>]*>([^<]*)</g)].map((m) => m[1]).join(' ');
      expect(texts).not.toMatch(/\d{3,}/);
      expect(texts).not.toMatch(/official|government|department|notarised|certified|approved/i);
    }
  });

  it('use unique gradient ids', () => {
    const ids = scenes.flatMap((s) => [...s.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('MediaFrame shows the scene until a photo is set, then a lazy local img with alt text', () => {
    const scene = html(
      <MediaFrame photo={null} alt="ignored">
        <DeskScene />
      </MediaFrame>,
    );
    expect(scene).toContain('data-media="scene"');
    expect(scene).not.toContain('<img');
    const photo = html(
      <MediaFrame photo={{ src: '/media/legal-desk-signing.webp', width: 1600, height: 900 }} alt="A person signing at a desk">
        <DeskScene />
      </MediaFrame>,
    );
    expect(photo).toContain('data-media="photo"');
    expect(photo).toMatch(/<img src="\/media\/legal-desk-signing\.webp" width="1600" height="900" alt="A person signing at a desk" loading="lazy" decoding="async"/);
    expect(photo).not.toContain('<svg');
  });

  it('only references photos that exist in public/media as local WebP files', () => {
    for (const photo of Object.values(HOME_PHOTOS)) {
      if (!photo) continue;
      expect(photo.src).toMatch(/^\/media\/[a-z0-9-]+\.webp$/);
      expect(existsSync(join(process.cwd(), 'public', photo.src))).toBe(true);
      expect(photo.width / photo.height).toBeCloseTo(16 / 9, 1);
    }
  });
});

describe('home.css gating (docs/11 §4, §5, Amendment A2)', () => {
  const css = read('src/styles/home.css').replace(/\/\*[\s\S]*?\*\//g, '');
  const motion = css.indexOf('@media (prefers-reduced-motion: no-preference)');

  it('is imported by globals.css after motion.css, with the icon colours', () => {
    const globals = read('src/app/(site)/globals.css');
    expect(globals.indexOf('styles/home.css')).toBeGreaterThan(globals.indexOf('styles/motion.css'));
    expect(globals).toContain('styles/duo-icons.css');
    expect(globals).not.toContain('styles/hero.css');
  });

  it('animates only inside no-preference; the scroll rail also needs animation-timeline support', () => {
    expect(motion).toBeGreaterThan(0);
    expect(css.slice(0, motion)).not.toMatch(/\banimation\s*:/);
    const supports = css.indexOf('@supports (animation-timeline: view())');
    expect(supports).toBeGreaterThan(motion);
    expect(css.slice(supports)).toContain('.rail-fill-x');
    // The hero document plays on load in every browser: its rules sit before the @supports block.
    expect(css.slice(motion, supports)).toMatch(/\.doc-line \{[^}]*animation:/);
  });

  it('uses no filters and animates only transform, opacity and stroke-dashoffset', () => {
    expect(css).not.toMatch(/filter\s*:/);
    const keyframes = [...css.matchAll(/@keyframes [\w-]+ \{([\s\S]*?)\n\}/g)].map((m) => m[1] ?? '');
    expect(keyframes.length).toBeGreaterThan(0);
    for (const body of keyframes) {
      for (const [, prop] of body.matchAll(/([a-z-]+)\s*:/g)) expect(['transform', 'opacity', 'stroke-dashoffset']).toContain(prop);
    }
  });

  it('starts the hero idle loop paused, runs it only when live, and lets pause and offscreen win', () => {
    const block = css.slice(motion);
    for (const sel of ['.doc-stamp .stamp', '.doc-sheet', '.doc-tick']) {
      const rule = block.slice(block.indexOf(`${sel} {`));
      expect(rule.slice(0, rule.indexOf('}')), sel).toMatch(/infinite;\s*animation-play-state: running, paused;/);
    }
    const live = block.indexOf('.hero-stage[data-live]');
    const paused = block.indexOf('.hero-stage:is([data-paused], [data-offscreen])');
    expect(live).toBeGreaterThan(0);
    expect(paused).toBeGreaterThan(live);
    expect(css.slice(0, motion)).toMatch(/\.hero-pause \{\s*visibility: hidden;/);
  });

  it('keeps content-visibility off the sticky sections', () => {
    const view = read('src/views/home.tsx');
    const services = view.slice(view.indexOf('aria-labelledby="home-services"'));
    expect(services.slice(0, services.indexOf('>'))).not.toContain('home-cv');
    expect(read('src/components/home/home-faq.tsx')).not.toContain('home-cv');
  });
});
