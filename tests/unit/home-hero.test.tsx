import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { HomeHero } from '@/components/home/hero';
import { PaperStack } from '@/components/home/paper-stack';
import { QuickActionsCard } from '@/components/home/quick-actions-card';
import { InkStamp } from '@/components/ui/ink-stamp';
import { PointerTilt } from '@/components/ui/pointer-tilt';
import { home } from '@/content/en/home';
import { SITE } from '@/data/site';

const html = renderToStaticMarkup;
const read = (file: string) => readFileSync(join(process.cwd(), file), 'utf8');
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;');
const hero = home.hero;
const out = html(<HomeHero hero={hero} />);

describe('home hero copy (docs/11 §6 item 00)', () => {
  it('renders the H1, sub-line and both CTAs from home.ts', () => {
    expect(out.match(/<h1[ >]/g)).toHaveLength(1);
    expect(out).toContain(`<h1 id="home-hero" class="text-display font-extrabold text-navy-900">${esc(hero.title)}</h1>`);
    expect(out).toContain(esc(hero.subline));
    for (const cta of [hero.primaryCta, hero.secondaryCta]) {
      expect(out).toContain(`href="${cta.href}"`);
      expect(out).toContain(`>${esc(cta.label)}</a>`);
    }
    expect(out).toMatch(/class="[^"]*min-h-12[^"]*btn-ink"[^>]*href="\/services"|href="\/services"[^>]*class="[^"]*btn-ink/);
  });

  it('renders all three quick actions as 48 px rows inside a labelled nav', () => {
    expect(out).toContain('<nav aria-labelledby="home-quick-actions"');
    expect(out).toContain(`id="home-quick-actions"`);
    expect(hero.quickActions.items).toHaveLength(3);
    for (const item of hero.quickActions.items) {
      expect(out).toMatch(new RegExp(`<a class="qa-row[^"]*min-h-12[^"]*" href="${item.href}">`));
      expect(out).toContain(esc(item.label));
    }
  });

  it('keeps the H1, sub-line and CTAs free of motion classes (LCP stays static text)', () => {
    const text = out.slice(0, out.indexOf('pointer-tilt'));
    const classes = [...text.matchAll(/class="([^"]*)"/g)].map((m) => m[1]).join(' ');
    expect(classes).not.toMatch(/\b(?:reveal|reveal-stagger|stamp|ink-line|sheet)\b/);
    expect(text).not.toMatch(/style="/);
  });

  it('never shows the business legal name or the street address', () => {
    for (const s of [SITE.legalName, SITE.address.streetAddress, 'Rajiv Nagar', 'Forest Office']) {
      expect(out).not.toContain(s);
    }
    expect(JSON.stringify(hero)).not.toContain(SITE.legalName);
  });
});

describe('hero illustration honesty (docs/11 §10)', () => {
  const art = html(<PaperStack art={hero.art} />);

  it('is decorative: the stack root and every SVG are aria-hidden', () => {
    expect(art.startsWith('<div aria-hidden="true" class="paper-stack"')).toBe(true);
    const stamp = html(<InkStamp id="t" text={hero.art.stampText} />);
    expect(stamp).toMatch(/^<svg[^>]*aria-hidden="true"/);
    const card = html(<QuickActionsCard quickActions={hero.quickActions} />);
    expect(card.match(/<svg[^>]*>/g)?.every((tag) => tag.includes('aria-hidden="true"'))).toBe(true);
  });

  it('uses only the approved stamp text and generic sheet titles', () => {
    expect(hero.art.stampText).toBe('READY FOR NOTARY'); // TODO(owner): confirm (docs/11 §10.3)
    expect(art).toContain('READY FOR NOTARY');
    const words = `${hero.art.affidavitTitle} ${hero.art.agreementTitle} ${hero.art.stampText}`;
    expect(words).not.toMatch(/NOTARISED|APPROVED|VERIFIED|OFFICIAL|CERTIFIED|GOVERNMENT|DEPARTMENT/i);
  });

  it('carries no serial numbers, codes, emblems, images or filters', () => {
    const texts = [...art.matchAll(/<text[^>]*>([^<]*)</g), ...art.matchAll(/<textPath[^>]*>([^<]*)</g)].map((m) => m[1]);
    expect(texts.join(' ')).not.toMatch(/\d{3,}/);
    expect(art).not.toMatch(/<image|<img|<filter|feTurbulence|feDisplacementMap|qr/i);
    expect(art).not.toMatch(/fill-seal|#b91c1c/i);
  });

  it('keeps unique ids for the stamp mask and arc', () => {
    expect(art).toContain('id="hero-stamp-arc"');
    expect(art).toContain('mask="url(#hero-stamp-wear)"');
  });
});

describe('PointerTilt island (docs/11 §8)', () => {
  const source = read('src/components/ui/pointer-tilt.tsx');

  it('is a client component that imports only react', () => {
    expect(source.startsWith('"use client";')).toBe(true);
    const imports = [...source.matchAll(/from\s+['"]([^'"]+)['"]/g)].map((m) => m[1]);
    expect(imports).toEqual(['react']);
  });

  it('runs only for a fine hovering pointer without reduced motion, and writes transform only', () => {
    expect(source).toContain('(hover: hover) and (pointer: fine)');
    expect(source).toContain('(prefers-reduced-motion: reduce)');
    expect(source).toContain('requestAnimationFrame');
    const writes = [...source.matchAll(/\.style\.(\w+)\s*=/g)].map((m) => m[1]);
    expect(new Set(writes)).toEqual(new Set(['transform']));
    expect(source).not.toMatch(/localStorage|sessionStorage|fetch\(|document\.cookie|sendGAEvent|gtag/);
  });

  it('server-renders a plain wrapper around its children', () => {
    expect(html(<PointerTilt className="x">child</PointerTilt>)).toBe('<div class="pointer-tilt x">child</div>');
  });
});

describe('hero.css gating (docs/11 §4, §5)', () => {
  const css = read('src/styles/hero.css').replace(/\/\*[\s\S]*?\*\//g, '');

  it('is imported by globals.css after motion.css', () => {
    const globals = read('src/app/(site)/globals.css');
    expect(globals.indexOf('styles/hero.css')).toBeGreaterThan(globals.indexOf('styles/motion.css'));
  });

  it('animates only inside no-preference + animation-timeline support', () => {
    const motion = css.indexOf('@media (prefers-reduced-motion: no-preference)');
    expect(motion).toBeGreaterThan(0);
    expect(css.slice(0, motion)).not.toMatch(/\banimation\s*:/);
    expect(css.slice(motion)).toContain('@supports (animation-timeline: view())');
  });

  it('uses no SVG filters and never animates layout properties', () => {
    expect(css).not.toMatch(/filter\s*:/);
    const keyframes = [...css.matchAll(/@keyframes [\w-]+ \{([\s\S]*?)\n\}/g)].map((m) => m[1] ?? '');
    for (const body of keyframes) {
      for (const [, prop] of body.matchAll(/([a-z-]+)\s*:/g)) expect(['transform', 'opacity', 'stroke-dashoffset']).toContain(prop);
    }
  });
});
