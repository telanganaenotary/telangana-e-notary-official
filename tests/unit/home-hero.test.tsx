import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { DeskScene, DispatchScene, MeridianScene } from '@/components/home/editorial-scenes';
import { HomeHero, splitTitle } from '@/components/home/hero';
import { HomeIcon } from '@/components/home/home-icons';
import { MediaFrame } from '@/components/home/media-frame';
import { DocumentFacts, LINE_STAGGER, LINE_START, LivingDocument, TICK_DELAYS } from '@/components/home/living-document';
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

  it('has the SD-2 § 00 eyebrow, no crimson anywhere in the hero, the sub-line and two equal 48 px CTAs', () => {
    expect(out).toContain(esc(hero.eyebrow));
    expect(out).toMatch(/<p class="[^"]*font-display[^"]*text-teal-700[^"]*"><span aria-hidden="true" class="shrink-0 font-bold tabular-nums">§ 00<\/span><span aria-hidden="true" class="hero-rule /);
    expect(out).not.toMatch(/\b(?:bg|text|border|fill|stroke)-seal\b/);
    expect(out).toMatch(/<div class="mt-8 grid [^"]*grid-cols-\[repeat\(auto-fit,minmax\(16rem,1fr\)\)\][^"]*whitespace-nowrap">/);
    // Micro-interactions: navy ink sweep on the primary CTA, border draw on the secondary.
    expect(out).toMatch(/<a href="\/services" class="[^"]*btn-ink[^"]*"/);
    expect(out).toMatch(/<a href="\/documents" class="[^"]*btn-draw[^"]*"/);
    // The sub-line keeps its exact words, split into two paragraphs so the H1 stays the LCP element.
    const [lead, ...rest] = hero.subline.split(/(?<=\.)\s+/);
    expect(rest.length).toBeGreaterThan(0);
    expect(out).toContain(`text-text-secondary">${esc(lead ?? '')}</p>`);
    expect(out).toContain(`text-text-secondary">${esc([...rest, hero.notarisationNote].join(' '))}</p>`);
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

  it('says notarisation is in person wherever the hero mentions it, and never says "remote assistance"', () => {
    const strings = JSON.stringify(hero).split('","');
    const mentions = strings.filter((s) => /notari[sz]/i.test(s));
    expect(mentions.length).toBeGreaterThan(0);
    for (const s of mentions) expect(s).toMatch(/in person before a Notary/);
    expect(JSON.stringify(hero)).not.toMatch(/remote assistance|handled remotely|online notari/i);
  });

  it('uses a 5/7 top-aligned grid from lg, the SD-1 pleading margin and the stage bleed', () => {
    expect(out).toMatch(/^<section aria-labelledby="home-hero" class="pleading-margin hero-bleed overflow-clip bg-white">/);
    expect(out).toMatch(/<div class="[^"]*lg:grid-cols-12 lg:items-start[^"]*">/);
    expect(out).not.toContain('lg:items-center');
    expect(out).toMatch(/<div class="hero-copy max-lg:contents lg:col-span-5 [^"]*lg:pt-11">/);
    expect(out).toMatch(/<div class="[^"]*lg:col-span-7 lg:max-w-none">/);
  });

  it('lists the assurances after the stage on phones without moving them in the DOM', () => {
    const list = /<ul class="([^"]*)">/.exec(out.slice(out.indexOf('hero-copy')))?.[1] ?? '';
    expect(list).toContain('max-lg:order-last');
    expect(out.indexOf(esc(hero.assurances[0]?.label ?? ''))).toBeLessThan(out.indexOf('class="hero-stage'));
    expect(out.match(/class="trust-item /g)).toHaveLength(3);
    expect(out).toMatch(/class="trust-item [^"]*text-balance/);
    // "call-back" never breaks across lines: a non-breaking hyphen in the copy.
    expect(hero.assurances[0]?.label).toContain('call\u2011back');
    expect(hero.subline).toContain('call\u2011back');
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

  it('puts the facts on a tinted band as a ruled ledger with serials, no icons and no display numerals', () => {
    const facts = html(<DocumentFacts facts={hero.lifecycle.facts} />);
    const { stampPaper, nriDesk } = hero.lifecycle.facts;
    const first = DENOMINATIONS[0];
    const last = DENOMINATIONS.at(-1) ?? first;
    // Band: Teal-50 to Navy-100 gradient, rounded only at the bottom, no top border (it joins the panel).
    expect(facts).toMatch(/^<div class="facts-band [^"]*rounded-b-2xl[^"]*border-t-0[^"]*bg-\[linear-gradient\(100deg,var\(--color-teal-50\),var\(--color-navy-100\)\)\]/);
    expect(facts).toMatch(/^<div class="[^"]*lg:-mr-\[var\(--hero-bleed,0px\)\]/);
    expect(facts).toMatch(/<dl class="grid [^"]*sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">/);
    expect(facts).toMatch(/class="[^"]*border-t border-navy-900\/10[^"]*sm:border-l[^"]*"/);
    // SD-8: decorative serials 01 / 02 and one drawn hairline per fact.
    expect([...facts.matchAll(/<span aria-hidden="true" class="font-display [^"]*text-teal-700[^"]*">(\d\d)<\/span>/g)].map((m) => m[1])).toEqual(['01', '02']);
    expect(facts.match(/class="ledger-rule /g)).toHaveLength(2);
    expect(facts.match(/<dt /g)).toHaveLength(2);
    expect(facts).toContain(esc(stampPaper.label));
    expect(facts).toContain(esc(nriDesk.label));
    expect(facts).toContain(`${first.label}\u2013${last.label}`);
    expect(facts).toContain(esc(stampPaper.note));
    expect(facts.match(/<li[ >]/g)?.length).toBe(nriDesk.countries.length);
    const text = facts.replace(/<[^>]+>/g, '');
    expect(text).toContain(nriDesk.countries.join('\u00b7'));
    expect(facts).toContain(`href="${nriDesk.link.href}"`);
    // Supporting facts stay below the H1 and CTAs, and leave the icon-and-text pattern to the assurances.
    expect(facts).not.toMatch(/font-extrabold|rounded-full|data-icon|text-\[clamp/);
  });

  it('opens the desk panel at the bottom, bleeds it from lg and holds the § 00 numeral and guilloche field', () => {
    const panel = /<div aria-hidden="true" class="(doc-panel [^"]*)"/.exec(doc)?.[1] ?? '';
    expect(panel).toContain('rounded-t-2xl');
    expect(panel).toContain('border-b-0');
    expect(panel).toContain('lg:right-[calc(var(--hero-bleed,0px)*-1)]');
    expect(panel).not.toMatch(/(?:^| )rounded-2xl(?: |$)/);
    expect(doc).toMatch(/<span class="stage-numeral [^"]*text-navy-100[^"]*">§ 00<\/span>/);
    expect(doc).toContain('class="guilloche-field ');
    expect(doc.match(/class="doc-band /g)).toHaveLength(2);
  });

  it('shows the navy reference chip as the placeholder format only', () => {
    expect(hero.lifecycle.art.refChip).toBe('Ref \u00b7 TEN-YYMMDD-XXXXX');
    expect(hero.lifecycle.art.refChip).not.toMatch(/\d/);
    expect(slip).toMatch(new RegExp(`<p aria-hidden="true" class="doc-ref [^"]*bg-navy-900[^"]*text-white[^"]*">${esc(hero.lifecycle.art.refChip)}</p>`));
  });

  it('lights a teal bar on each row with its tick, and keeps the stamp text approved', () => {
    expect(slip.match(/class="doc-bar [^"]*bg-teal-700"/g)).toHaveLength(4);
    expect(['DRAFT PREPARED', 'READY FOR NOTARY']).toContain(hero.lifecycle.art.stampText);
  });

  it('wraps the art in the HeroStage and PointerTilt islands, with a replay control that starts hidden', () => {
    expect(out).toContain('class="hero-stage');
    expect(out).toContain('class="pointer-tilt"');
    expect(out).toMatch(new RegExp(`<button type="button" class="hero-replay [^"]*" aria-label="${hero.lifecycle.motion.replay}"`));
    expect(out).not.toContain('data-live');
    const island = read('src/components/home/hero-stage.tsx');
    expect(island.startsWith('"use client";')).toBe(true);
    expect(island).toContain('prefers-reduced-motion: reduce');
    // Start on view below lg (30 %), never a timer loop; restarts are a CSS reset, not WAAPI.
    expect(island).toContain('IntersectionObserver');
    expect(island).toContain('threshold: 0.3');
    expect(island).toContain('dataset.hold');
    expect(island).not.toMatch(/setInterval|requestAnimationFrame|getAnimations/);
    const css = read('src/styles/home.css');
    expect(css).toMatch(/\.hero-stage\[data-reset="all"\] \*:not\(\.doc-panel\),\s*\.hero-stage\[data-reset="stamp"\] :is\(\.doc-stamp \.stamp, \.doc-ripple, \.doc-settle\) \{\s*animation: none !important;/);
    expect(css).toMatch(/\.hero-stage\[data-hold\] \* \{\s*animation-play-state: paused !important;/);
    const tilt = read('src/components/home/pointer-tilt.tsx');
    expect(tilt.startsWith('"use client";')).toBe(true);
    expect(tilt).toContain('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
    expect(tilt).toContain('requestAnimationFrame');
    expect(tilt).not.toMatch(/\.style\.(?!setProperty|removeProperty)/);
  });

  it('keeps the scene (paper stack, stamp, ribbon, clip and note) unchanged', () => {
    // Guard for layout work around the art: the desk panel is excluded on purpose.
    const scene = doc.slice(doc.indexOf('class="doc-stack '));
    expect(scene.length).toBeGreaterThan(1000);
    expect(scene).toMatchSnapshot();
  });

  it('layers the stack so scroll, pointer tilt and the stamp settle never share an element', () => {
    const order = ['class="doc-stack ', 'class="doc-tilt ', 'class="doc-settle ', 'class="doc-stamppaper ', 'class="doc-affidavit ', 'class="doc-sheet ', 'class="doc-stamp '];
    const at = order.map((s) => doc.indexOf(s));
    expect(at.every((i) => i > 0)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
    expect(art).toContain(esc(hero.lifecycle.art.affidavitTitle));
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

  it('uses no filters and animates only compositor properties', () => {
    expect(css).not.toMatch(/filter\s*:/);
    const keyframes = [...css.matchAll(/@keyframes [\w-]+ \{([\s\S]*?)\n\}/g)].map((m) => m[1] ?? '');
    expect(keyframes.length).toBeGreaterThan(0);
    for (const body of keyframes) {
      for (const [, prop] of body.matchAll(/([a-z-]+)\s*:/g)) expect(['transform', 'translate', 'rotate', 'scale', 'opacity', 'stroke-dashoffset']).toContain(prop);
    }
  });

  it('plays the storyboard once in story order, ends by 3.2 s, and fills backwards only', () => {
    expect(css).not.toMatch(/\binfinite\b|animation-iteration-count/);
    const block = css.slice(motion);
    const ms = (re: RegExp) => Number(re.exec(block)?.[1] ?? NaN);
    const slip = ms(/\.doc-slip \{\s*animation: slip-drop 520ms var\(--ease-spring\) (\d+)ms backwards;/);
    const sign = ms(/\.doc-sign \{\s*animation: ink-in 600ms var\(--ease-in-out\) (\d+)ms backwards;/);
    const stamp = ms(/\.doc-stamp \.stamp \{\s*animation: stamp 420ms var\(--ease-out\) (\d+)ms backwards;/);
    const ripple = ms(/\.doc-ripple \{\s*animation: ripple 330ms var\(--ease-out\) (\d+)ms;/);
    const lastLine = LINE_START + 7 * LINE_STAGGER;
    expect(lastLine).toBeLessThan(1500);
    expect(slip).toBe(1100);
    expect(TICK_DELAYS[0]).toBeGreaterThan(slip);
    expect(TICK_DELAYS.slice(1).map((d, i) => d - (TICK_DELAYS[i] ?? 0))).toEqual([300, 300, 300]);
    expect(sign).toBe(2000);
    expect(stamp).toBeGreaterThan((TICK_DELAYS.at(-1) ?? 0) + 260);
    // Impact at 55 % of the stamp keyframe; the ripple starts there and everything ends by 3.2 s.
    expect(Math.abs(ripple - (stamp + 0.55 * 420))).toBeLessThan(5);
    expect(Math.max(stamp + 420, ripple + 330)).toBeLessThanOrEqual(3200);
    // Base styles are the finished scene: hero entrances never fill forwards.
    for (const sel of ['.doc-line', '.doc-tick', '.doc-sign', '.doc-stamppaper', '.doc-slip']) {
      const rule = block.slice(block.indexOf(`${sel} {`));
      expect(rule.slice(0, rule.indexOf('}')), sel).toMatch(/backwards;/);
    }
    expect(css.slice(0, motion)).toMatch(/\.hero-replay \{\s*visibility: hidden;/);
    expect(block).toMatch(/\.hero-stage\[data-replaying\][^{]*\{\s*opacity: 0;/);
  });

  it('limits the scroll exit to desktop hover devices and the tilt to fine pointers', () => {
    const scroll = css.slice(css.indexOf('@supports (animation-timeline: scroll())'));
    expect(scroll).toMatch(/^@supports \(animation-timeline: scroll\(\)\) \{\s*@media \(hover: hover\) and \(min-width: 64rem\) \{\s*\.doc-stack \{/);
    const exit = scroll.slice(0, scroll.indexOf('@supports (animation-timeline: view())'));
    expect(exit.match(/animation-timeline: scroll\(root\)/g)).toHaveLength(6);
    expect(exit.match(/animation-range: 0 70vh/g)).toHaveLength(6);
    expect(css).toMatch(/@keyframes lift \{\s*to \{\s*translate: 0 -60px;/);
    expect(css).toMatch(/@keyframes stamp-turn \{\s*to \{\s*rotate: 3deg;/);
    const tilt = css.slice(css.indexOf('@media (hover: hover) and (pointer: fine) {'));
    expect(tilt.indexOf('@media (hover: hover) and (pointer: fine) {')).toBeGreaterThan(-1);
    expect(css.indexOf('@media (hover: hover) and (pointer: fine) {')).toBeGreaterThan(motion);
    expect(tilt).toMatch(/\.doc-desk \{\s*perspective: 1200px;/);
    expect(tilt).toMatch(/\.doc-tilt \{\s*transform: rotateX\(calc\(var\(--ly, 0\) \* -5deg\)\) rotateY\(calc\(var\(--lx, 0\) \* 5deg\)\);/);
    expect(tilt).toMatch(/\.pointer-tilt\[data-pointer\] :is\(\.doc-tilt, \.doc-slip\) \{\s*will-change: transform;/);
    expect(css.match(/will-change/g)).toHaveLength(1);
  });

  it('keeps content-visibility off the sticky sections', () => {
    const view = read('src/views/home.tsx');
    const services = view.slice(view.indexOf('aria-labelledby="home-services"'));
    expect(services.slice(0, services.indexOf('>'))).not.toContain('home-cv');
    expect(read('src/components/home/home-faq.tsx')).not.toContain('home-cv');
  });
});
