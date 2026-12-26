import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { AudienceShowcase } from '@/components/home/audience-showcase';
import { MeridianScene, StationeryScene } from '@/components/home/editorial-scenes';
import { HomeHero, splitTitle } from '@/components/home/hero';
import { HERO_VIDEO, HeroGlassStage, stepLines } from '@/components/home/hero-glass-stage';
import { HomeFaq } from '@/components/home/home-faq';
import { HomeIcon } from '@/components/home/home-icons';
import { LibraryHub } from '@/components/home/library-hub';
import { MediaFrame } from '@/components/home/media-frame';
import { ProcessFlow } from '@/components/home/process-flow';
import { ServiceIcon } from '@/components/services/service-icon';
import { CrimsonStamp } from '@/components/ui/crimson-stamp';
import { SectionTransition } from '@/components/ui/section-transition';
import { common } from '@/content/en/common';
import { home } from '@/content/en/home';
import { meeseva } from '@/content/en/meeseva';
import { CATALOGUE_KIND_SEGMENTS } from '@/data/catalogue/categories';
import { DOCUMENT_REEL, HOME_PHOTOS } from '@/data/home-media';
import { SITE } from '@/data/site';
import { DENOMINATIONS } from '@/data/stamp/denominations';
import { SERVICE_KEYS } from '@/lib/domain/services/keys';
import { buttonPrimary } from '@/styles/tokens';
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
/** The left column: eyebrow, H1, lead, actions, the note and the assurance dock. */
const copy = out.slice(out.indexOf('<div class="hg-copy '), out.indexOf('<div class="hg-stage'));
const stage = html(<HeroGlassStage hero={hero} />);
const text = (markup: string) => markup.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
/** Collapses whitespace (the dock labels carry one "\n" line break). */
const flat = (s: string) => s.replace(/\s+/g, ' ');

// Client-approved hero copy, frozen (docs/11 A9, A11). Every string must render verbatim.
describe('client-approved hero copy (frozen)', () => {
  it('keeps every approved string in src/content/en/home.ts unchanged', () => {
    expect(hero.eyebrow).toBe('Across Telangana & for NRIs worldwide');
    expect(hero.title).toBe('Telangana legal paperwork\u00a0\u2013 at door step.');
    expect(hero.titleHighlight).toBe('at door step.');
    expect(hero.subline).toBe('Stamp paper, affidavits, deeds and agreements, arranged over a call and sent to you by India Speed Post or courier.');
    expect(hero.primaryCta).toEqual({ label: 'Explore Services', href: '/services' });
    expect(hero.secondaryCta).toEqual({ label: 'Browse Documents', href: '/documents' });
    expect(hero.notarisationNote).toBe('Any notarisation is done in person before a Notary.');
    expect(hero.assurances).toEqual([
      { icon: 'callback', label: 'Phone & WhatsApp\nCallback' },
      { icon: 'card', label: 'Secure Razorpay\nPayment Link' },
      { icon: 'delivery', label: 'Speed Post\nDoorstep Delivery' },
    ]);
    const { lifecycle } = hero;
    expect(lifecycle.label).toBe('4-step doorstep workflow');
    expect(lifecycle.steps).toEqual(['Online Enquiry', 'Callback', 'Razorpay Link', 'Speed Post Delivery']);
    expect(lifecycle.facts.stampPaper).toEqual({ label: 'Stamp Face Value' });
    expect(lifecycle.facts.nriDesk).toEqual({
      label: 'NRI desk',
      countries: ['USA', 'UAE', 'UK', 'Canada'],
      link: { label: 'NRI services', href: '/nri-services' },
    });
    expect(lifecycle.art.illustration).toBe('Illustration only');
  });

  const all = text(out);
  const first = DENOMINATIONS[0];
  const last = DENOMINATIONS.at(-1) ?? first;
  const strings = [
    hero.eyebrow,
    hero.subline,
    hero.notarisationNote,
    hero.primaryCta.label,
    hero.secondaryCta.label,
    ...hero.assurances.map((a) => flat(a.label)),
    hero.lifecycle.label,
    ...hero.lifecycle.steps,
    `${first.label}\u2013${last.label}`,
    hero.lifecycle.facts.stampPaper.label,
    hero.lifecycle.facts.nriDesk.label,
    hero.lifecycle.facts.nriDesk.countries.join(' \u00b7 '),
    hero.lifecycle.facts.nriDesk.link.label,
    hero.lifecycle.art.illustration,
  ];

  it.each(strings)('renders "%s" verbatim', (s) => {
    expect(all).toContain(esc(s));
  });

  it('shows the face value as ₹10–₹1,000 from the stamp data, and both hero links', () => {
    expect(`${first.label}\u2013${last.label}`).toBe('\u20b910\u2013\u20b91,000');
    expect(out).toContain(`href="${hero.primaryCta.href}"`);
    expect(out).toContain(`href="${hero.secondaryCta.href}"`);
    expect(out).toContain(`href="${hero.lifecycle.facts.nriDesk.link.href}"`);
  });
});

describe('home hero, "The Illuminated Pavilion" (docs/11 A11)', () => {
  it('is a full-bleed navy section on the dark surface, sliding under the glass header', () => {
    // No bottom hairline and no reserved bottom padding: the Services glass horizon feathers over the hero's own bottom.
    expect(out).toMatch(/^(?:<link [^>]*\/>)?<section aria-labelledby="home-hero" data-surface="dark" class="hero hg-bg relative isolate -mt-16 overflow-clip lg:-mt-\[72px\]">/);
    expect(out).toMatch(/<div class="hg-copy lg:col-span-6">/);
    expect(out).toMatch(/<div class="lg:col-span-6"><div class="hg-stage">/);
    // Copy first in DOM order, so the actions come before the art for keyboard and screen readers.
    expect(out.indexOf('class="hg-copy ')).toBeLessThan(out.indexOf('class="hg-stage'));
  });

  it('renders one H1: white, with the highlight phrase in deep crimson italic, then the Brand Crimson underline', () => {
    expect(out.match(/<h1[ >]/g)).toHaveLength(1);
    const [before, highlight, after] = splitTitle(hero.title, hero.titleHighlight);
    expect(`${before}${highlight}${after}`).toBe(hero.title);
    expect(out).toMatch(/<h1 id="home-hero" style="--hg-at:90ms" class="hg-in mt-7 [^"]*lg:text-\[calc\([^"]*leading-\[1\.06\] font-medium tracking-\[-0\.025em\] text-white">/);
    // A plain inline <em> (not inline-block, not positioned): the phrase stays in the H1's own text
    // block, so the whole H1 is one LCP candidate.
    expect(out).toContain(`<em class="pr-[0.08em] whitespace-nowrap text-seal-bright italic">${esc(hero.titleHighlight)}</em>`);
    expect(out).not.toMatch(/<em [^>]*class="[^"]*\b(?:relative|inline-block)\b/);
    // The brushstroke is a normal-flow block BETWEEN the H1 and the lead, never inside the H1 and
    // never absolutely positioned (Firefox once dropped an abspos stroke onto the lead).
    expect(out).toMatch(/<\/h1><svg width="320" height="14" viewBox="0 0 320 14" preserveAspectRatio="none" aria-hidden="true" focusable="false" class="hg-underline pointer-events-none"><path d="[^"]+" fill="none" stroke="#b91c1c"[^>]*pathLength="1"><\/path><\/svg><p style="--hg-at:180ms" class="hg-in max-w-xl /);
    const h1 = /<h1[^>]*>([\s\S]*?)<\/h1>/.exec(out)?.[1] ?? '';
    expect(h1).not.toContain('<svg');
    expect(h1.replace(/<[^>]+>/g, '')).toBe(esc(hero.title).replace(/&#x27;/g, "'"));
    const css = read('src/styles/home.css');
    expect(css).toMatch(/\.hg-underline \{\s*display: block;\s*width: clamp\(210px, 54%, 340px\);\s*height: 14px;\s*margin-top: 6px;\s*margin-bottom: 18px;\s*\}/);
    expect(css).not.toMatch(/\.hg-underline \{[^}]*position:/);
  });

  it('falls back to the plain title when the highlight is missing', () => {
    expect(splitTitle('Plain title', 'absent')).toEqual(['Plain title', '', '']);
    expect(splitTitle('Plain title', '')).toEqual(['Plain title', '', '']);
  });

  it('has the crimson glass eyebrow pill with a star, the lead, a teal and a frosted action, then the note', () => {
    // Phones: a quiet sentence-case chip. From sm: the solid crimson uppercase pill with its glow.
    expect(copy).toMatch(new RegExp(`<p class="hg-in inline-flex [^"]*rounded-lg border border-seal/60 bg-seal/15 [^"]*text-xs [^"]*text-white [^"]*sm:border-seal sm:bg-seal/70 sm:px-4 sm:py-1\\.5 sm:text-\\[11px\\] sm:font-semibold sm:tracking-\\[0\\.12em\\] sm:uppercase sm:shadow-\\[0_0_24px_rgb\\(185_28_28/0\\.35\\)\\]"><svg viewBox="0 0 12 12" aria-hidden="true" focusable="false" class="size-3 shrink-0 fill-white"><path [^>]*></path></svg>${esc(hero.eyebrow)}</p>`));
    expect(copy).toContain(`<p style="--hg-at:180ms" class="hg-in max-w-xl text-base leading-relaxed text-navy-100/90 sm:text-lg">${esc(hero.subline)}</p>`);
    expect(copy).toContain('<div style="--hg-at:180ms" class="hg-in mt-8 flex flex-col gap-3 ');
    expect(copy).toMatch(new RegExp(`<a href="${hero.primaryCta.href}" class="[^"]*min-h-12[^"]*rounded-xl[^"]*bg-teal-700 text-white shadow-\\[0_0_28px_rgb\\(13_148_136/0\\.45\\)\\] hover:bg-teal-800[^"]*">${esc(hero.primaryCta.label)}<svg`));
    expect(copy).toMatch(new RegExp(`<a href="${hero.secondaryCta.href}" class="[^"]*min-h-12[^"]*rounded-xl[^"]*border border-white/25 bg-white/\\[0\\.06\\] text-white backdrop-blur-md hover:bg-white/\\[0\\.12\\]">${esc(hero.secondaryCta.label).replace(/[+]/g, '\\+')}</a>`));
    expect(copy.match(/bg-teal-700/g)).toHaveLength(1);
    // docs/05: the in-person note sits right under the actions, with an info icon.
    const note = copy.indexOf(`<span>${esc(hero.notarisationNote)}</span>`);
    expect(note).toBeGreaterThan(copy.indexOf(`href="${hero.secondaryCta.href}"`));
    expect(copy).toMatch(/<p style="--hg-at:180ms" class="hg-in mt-4 flex items-start gap-2 text-xs leading-normal text-navy-100\/75[^"]*"><svg [^>]*aria-hidden="true"/);
  });

  it('lists the three assurances in a glass dock: one line each on phones, two lines from sm, plus a phone-only face-value row', () => {
    const dock = /<ul style="--hg-at:280ms" class="hg-dock hg-in duo-on-dark [^"]*">([\s\S]*?)<\/ul>/.exec(copy);
    expect(dock?.[0]).toMatch(/class="hg-dock hg-in duo-on-dark mt-9 flex flex-col gap-3 rounded-xl border border-white\/15 bg-white\/\[0\.05\] px-4 py-3 backdrop-blur-md sm:flex-row sm:items-center sm:gap-0 sm:divide-x sm:divide-white\/12 lg:mt-10"/);
    const items = dock?.[1]?.match(/<li [\s\S]*?<\/li>/g) ?? [];
    expect(items).toHaveLength(4);
    for (const [i, item] of hero.assurances.entries()) {
      expect(item.label.split('\n')).toHaveLength(2);
      const li = items[i] ?? '';
      // Icon first, then the label: one line below sm (whitespace-normal), the two authored lines from sm.
      expect(li.indexOf(`data-icon="${item.icon}"`)).toBeGreaterThan(0);
      expect(li.indexOf(`data-icon="${item.icon}"`)).toBeLessThan(li.indexOf(esc(item.label)));
      expect(li).toMatch(/class="[^"]* whitespace-normal sm:whitespace-pre">/);
    }
    // Phones only: the stamp face-value range (it replaces the stage's face-value card there).
    expect(items[3]).toMatch(/^<li class="flex items-center gap-3 sm:hidden">/);
    expect(items[3]).toContain('\u20b910\u2013\u20b91,000</span> Stamp Face Value');
  });

  it('marks the copy column for the CSS entrance only: no scroll reveals, and inline styles only for the stagger', () => {
    const classes = [...copy.matchAll(/class="([^"]*)"/g)].map((m) => m[1]).join(' ');
    expect(classes).not.toMatch(/\b(?:reveal|reveal-stagger|scroll-reveal|hg-tray|hg-card|hg-stamp|hg-rise)\b/);
    // Six entrance hooks in reading order, each with its stagger after --hero-entry-delay:
    // eyebrow +0, H1 +90, lead / actions / note +180, dock +280 ms.
    const hooks = [...copy.matchAll(/<(\w+) (?:[^>]*?style="--hg-at:(\d+)ms" )?class="(?:hg-dock )?hg-in\b/g)].map((m) => `${m[1]}+${m[2] ?? 0}`);
    expect(hooks).toEqual(['p+0', 'h1+90', 'p+180', 'div+180', 'p+180', 'ul+280']);
    expect(copy.replace(/ style="--hg-at:\d+ms"/g, '')).not.toMatch(/style="/);
    expect(copy).not.toMatch(/<img/);
  });

  it('uses only Brand Crimson: #DC2626 text for the H1 phrase, #B91C1C artwork, never coral, never on a control', () => {
    for (const tag of out.match(/<(?:a|button)\b[^>]*>/g) ?? []) expect(tag).not.toMatch(/\b(?:bg|text|border)-seal/);
    // Crimson text: only the H1 phrase.
    const crimsonText = [...out.matchAll(/<(\w+) [^>]*class="[^"]*\btext-seal-bright\b[^"]*"[^>]*>([\s\S]*?)<\/\1>/g)].map((m) => (m[2] ?? '').replace(/<svg[\s\S]*?<\/svg>/g, ''));
    expect(crimsonText).toEqual([hero.titleHighlight]);
    expect(out).not.toMatch(/\btext-seal(?!-bright)\b/);
    // No coral or salmon anywhere in the hero or its styles. The one coral token (crimson-on-dark,
    // the NRI card's heading tail in Who we work with) is declared once and never used by the hero.
    for (const source of [out, read('src/styles/home.css'), read('src/components/home/hero.tsx'), read('src/components/home/hero-glass-stage.tsx')]) {
      expect(source).not.toMatch(/f87171|248 113 113|seal-light|crimson-on-dark/i);
    }
    const globals = read('src/app/(site)/globals.css');
    expect(globals.match(/f87171/gi)).toEqual(['f87171']);
    expect(globals).toMatch(/--color-crimson-on-dark: #f87171;/);
    expect(globals).not.toMatch(/248 113 113|seal-light/i);
  });

  it('backs the doorstep promise with how delivery works (delivery only, hard copy within India)', () => {
    expect(hero.subline).toMatch(/Speed Post or courier\.$/);
    const delivery = hero.assurances.find((item) => item.icon === 'delivery');
    expect(delivery?.label).toMatch(/Speed Post/);
    expect(home.howItWorks.heading).not.toMatch(/doorstep/i);
    expect(home.audiences.nri.points.some((p) => /in India/.test(p))).toBe(true);
    const json = JSON.stringify([hero, home.audiences.nri]);
    expect(json).not.toMatch(/international courier|delivered abroad|worldwide delivery|deliver(?:y|ed)? overseas/i);
    expect(json).not.toMatch(/(?:home|doorstep) (?:visit|notari)/i);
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
    expect(JSON.stringify(hero)).not.toMatch(/remote assistance|handled remotely|online notari|remotely/i);
  });
});

describe('hero glass stage (docs/11 A11)', () => {
  it('shows the glass tray as one muted, looping, decorative video with its first frame as the poster', () => {
    const videos = stage.match(/<video[^>]*>[\s\S]*?<\/video>/g) ?? [];
    expect(videos).toEqual([
      '<video class="hg-video" width="1280" height="720" poster="/media/hero-tray-poster.webp" autoPlay="" loop="" muted="" playsInline="" disablePictureInPicture="" disableRemotePlayback="" preload="metadata" tabindex="-1" aria-hidden="true"><source src="/media/hero-tray-loop.mp4" type="video/mp4"/></video>',
    ]);
    expect(HERO_VIDEO).toEqual({ src: '/media/hero-tray-loop.mp4', poster: '/media/hero-tray-poster.webp', width: 1280, height: 720 });
    expect(stage).not.toMatch(/<video[^>]*\bcontrols\b/);
    // The video and its backing layers sit in one aria-hidden layer: glow, grid, video.
    expect(stage).toMatch(/<div aria-hidden="true" class="hg-media"><span class="hg-glow"><\/span><span class="hg-grid"><\/span><video /);
    // No raster images and no tray markup any more.
    expect(stage).not.toMatch(/<img|hg-tray|hg-paper|hg-stamp|hg-ribbon|\/_next\/image|srcSet/);
    expect(read('src/components/home/hero-glass-stage.tsx')).not.toMatch(/from ['"]next\/image|crimson-stamp/);
  });

  it('keeps the media in public/media: the loop, a WebP poster, and nothing left in public/', () => {
    const media = (f: string) => join(process.cwd(), 'public/media', f);
    expect(existsSync(media('hero-tray-loop.mp4'))).toBe(true);
    expect(existsSync(media('hero-tray-poster.webp'))).toBe(true);
    const poster = readFileSync(media('hero-tray-poster.webp'));
    expect(poster.subarray(0, 4).toString('latin1')).toBe('RIFF');
    expect(poster.subarray(8, 12).toString('latin1')).toBe('WEBP');
    expect(poster.length).toBeLessThanOrEqual(150 * 1024);
    expect(existsSync(join(process.cwd(), 'public/video.mp4'))).toBe(false);
  });

  it('preloads the poster from md only, where the video is in the first screen', () => {
    expect(stage).toContain('<link rel="preload" href="/media/hero-tray-poster.webp" as="image" type="image/webp" fetchPriority="high" media="(min-width: 48rem)"/>');
  });

  it('puts the three frosted glass cards in order over the video: workflow, face value, NRI desk', () => {
    const order = ['hg-pos-file', 'hg-pos-stamp', 'hg-pos-nri'].map((c) => stage.indexOf(`class="${c} hg-card hg-glass `));
    expect(order.every((p) => p > stage.indexOf('</video>'))).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(stage.match(/ hg-card hg-glass /g)).toHaveLength(3);
    const css = read('src/styles/home.css');
    expect(css).toMatch(
      /\.hg-glass \{\s*border: 1px solid rgb\(255 255 255 \/ 0\.28\);\s*background: linear-gradient\(135deg, rgb\(255 255 255 \/ 0\.14\), rgb\(255 255 255 \/ 0\.06\)\);\s*-webkit-backdrop-filter: blur\(18px\) saturate\(135%\);\s*backdrop-filter: blur\(18px\) saturate\(135%\);\s*box-shadow:\s*0 18px 40px -12px rgb\(0 0 0 \/ 0\.5\),\s*inset 0 1px 0 rgb\(255 255 255 \/ 0\.35\);/,
    );
    expect(css).toMatch(/\.hg-pos-file,\s*\.hg-pos-stamp,\s*\.hg-pos-nri \{\s*position: absolute;\s*z-index: 20;/);
  });

  it('workflow card: the heading names an ordered list of 4 nodes on one wire, two-line labels under each node', () => {
    const card = stage.slice(stage.indexOf('hg-pos-file'), stage.indexOf('hg-pos-stamp'));
    expect(card).toMatch(new RegExp(`<p id="hero-workflow" class="text-\\[11px\\] font-semibold tracking-\\[0\\.12em\\] uppercase text-center text-white">${esc(hero.lifecycle.label)}</p>`));
    expect(card).toContain('<span aria-hidden="true" class="hg-wire"><span class="hg-wire-fill"></span></span>');
    expect(card).toContain('<ol aria-labelledby="hero-workflow" class="relative grid grid-cols-[1fr_1fr_1fr_1.2fr]">');
    expect(hero.lifecycle.steps.map(stepLines)).toEqual(['Online\nEnquiry', 'Callback', 'Razorpay\nLink', 'Speed Post\nDelivery']);
    const steps = hero.lifecycle.steps.map((s) => card.indexOf(`<span aria-hidden="true" class="hg-node"></span>${esc(stepLines(s))}</li>`));
    expect(steps.every((p) => p > 0)).toBe(true);
    expect([...steps].sort((a, b) => a - b)).toEqual(steps);
    expect(card).toMatch(/<li class="hg-step [^"]*whitespace-pre/);
    // Nodes carry no numbers (docs/11 A2 §5), and no neon teal (white rings with a warm halo).
    expect(card).not.toMatch(/class="hg-node">[^<]/);
    const css = read('src/styles/home.css');
    const node = /\.hg-node \{([^}]*)\}/.exec(css)?.[1] ?? '';
    expect(node).toContain('border: 1.5px solid rgb(255 255 255 / 0.92);');
    expect(node).not.toMatch(/teal|45 212 191/);
  });

  it('face-value card: the range from the stamp data, then "Stamp Face Value"', () => {
    const card = stage.slice(stage.indexOf('hg-pos-stamp'), stage.indexOf('hg-pos-nri'));
    const first = DENOMINATIONS[0];
    const last = DENOMINATIONS.at(-1) ?? first;
    expect(card).toContain(`<span class="block font-display text-lg leading-tight font-semibold text-white tabular-nums xl:text-xl">${first.label}\u2013${last.label}</span>`);
    expect(card).toContain(`<span class="mt-0.5 block text-xs text-white/85">${esc(hero.lifecycle.facts.stampPaper.label)}</span>`);
  });

  it('NRI desk: the whole card is one link to /nri-services, with an arrow and a link name for screen readers', () => {
    const card = stage.slice(stage.indexOf('<a href="/nri-services"'));
    expect(card.match(/<a /g)).toHaveLength(1);
    expect(stage).toMatch(/<a href="\/nri-services" class="hg-pos-nri hg-card hg-glass group /);
    const link = card.slice(0, card.indexOf('</a>'));
    expect(link).toContain(`>${esc(hero.lifecycle.facts.nriDesk.label)}</span>`);
    expect(link).toMatch(new RegExp(`${esc(hero.lifecycle.facts.nriDesk.countries.join(' \u00b7 '))}<svg`));
    expect(link).toContain(`<span class="sr-only">${esc(hero.lifecycle.facts.nriDesk.link.label)}</span>`);
  });

  it('ends with the "Illustration only" caption beside the 44 px Pause/Play toggle', () => {
    const foot = stage.slice(stage.lastIndexOf('<div class="hg-foot hidden items-center justify-end gap-3 md:flex">'));
    expect(foot).toContain(`<p class="text-xs text-navy-100/70">${esc(hero.lifecycle.art.illustration)}</p>`);
    const toggle = /<button type="button" class="hg-toggle [^"]*size-11[^"]*" aria-label="([^"]+)" aria-pressed="false" title="([^"]+)">/.exec(foot);
    expect(toggle?.[1]).toBe(hero.lifecycle.motion.pause);
    expect(toggle?.[2]).toBe(hero.lifecycle.motion.pause);
    expect(out.match(/class="hg-toggle /g)).toHaveLength(1);
  });

  it('has unique ids and no SVG animation or filters', () => {
    expect(out).not.toMatch(/<animate|<set |<filter|feTurbulence/);
    const ids = [...out.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('crimson stamp (src/components/ui/crimson-stamp.tsx)', () => {
  const svg = html(<CrimsonStamp id="t" text={hero.lifecycle.art.stampText} />);

  it('is decorative pure vector in brand crimson, with the approved text and the wordmark', () => {
    expect(svg).toMatch(/^<svg viewBox="0 0 120 120" aria-hidden="true" focusable="false"/);
    expect(svg).toContain('class="fill-seal stroke-seal"');
    expect(svg).toContain(`${esc(hero.lifecycle.art.stampText)} \u00b7 TELANGANA e-NOTARY \u00b7`);
    expect(['DRAFT PREPARED', 'READY FOR NOTARY']).toContain(hero.lifecycle.art.stampText);
    expect(svg).not.toMatch(/<filter|<image|<mask|feTurbulence/);
    expect(Buffer.byteLength(svg)).toBeLessThanOrEqual(2 * 1024);
  });

  it('never claims an official act', () => {
    expect(hero.lifecycle.art.stampText).not.toMatch(/notari[sz]ed|approved|verified|official|certified|attested/i);
  });

  it('is a Server Component', () => {
    expect(read('src/components/ui/crimson-stamp.tsx')).not.toMatch(/['"]use client['"]/);
    expect(read('src/components/home/hero-glass-stage.tsx')).not.toMatch(/['"]use client['"]/);
    expect(read('src/components/home/hero.tsx')).not.toMatch(/['"]use client['"]/);
  });
});

describe('hero video island (docs/11 A11)', () => {
  const source = read('src/components/home/hero-glass-motion.tsx');

  it('is a small client island that plays the video only while motion is allowed, on screen and in a visible tab', () => {
    expect(source.startsWith('"use client";')).toBe(true);
    expect(source).toContain('closest<HTMLElement>(".hg-stage")');
    expect(source).toContain('querySelector("video")');
    expect(source).toContain('"(prefers-reduced-motion: reduce)"');
    expect(source).toMatch(/set\(stage, "live", !still\)/);
    expect(source).toMatch(/set\(stage, "off", off\)/);
    expect(source).toContain('new IntersectionObserver');
    expect(source).toContain('"visibilitychange"');
    expect(source).toMatch(/held\.current \|\| off\) video\.pause\(\)/);
    expect(source).toMatch(/video\.play\(\)/);
  });

  it('shows the poster frame for reduced motion: autoplay off, then a reload', () => {
    expect(source).toMatch(/if \(still\) \{\s*video\.autoplay = false;[\s\S]*?video\.load\(\);/);
  });

  it('wires the toggle to the video: aria-pressed, data-paused, then a re-sync', () => {
    expect(source).toMatch(/aria-pressed=\{paused\}/);
    expect(source).toMatch(/set\(stage, "paused", !paused\)/);
    expect(source).toMatch(/sync\.current\(\);/);
    // No parallax any more: the cards stay aligned with the tray in the video.
    expect(source).not.toMatch(/pointermove|--px|requestAnimationFrame/);
  });

  it('stays within 1.2 KB gzip (source, minified estimate)', () => {
    const min = source.replace(/\/\/.*$/gm, '').replace(/\s+/g, ' ');
    expect(gzipSync(min).length).toBeLessThanOrEqual(1.2 * 1024);
  });
});

describe('how it works (PAGE_PLAN-08, owner redesign 2026-12)', () => {
  const how = home.howItWorks;
  const flow = html(<ProcessFlow how={how} />);
  const rows = flow.split('class="process-step ').slice(1);
  // One word per paper, in step order: each must sit in its own step's row and nowhere else.
  const papers = [how.scene.enquiry.title, how.scene.phone.title, how.scene.fee.title, how.scene.document.title, how.scene.dispatch.label];

  it('puts each step paper in its own step row, right beside that step text, in step order', () => {
    expect(rows).toHaveLength(how.steps.length);
    for (const [i, row] of rows.entries()) {
      expect(row).toContain(esc(how.steps[i]?.title ?? ''));
      for (const [j, word] of papers.entries()) {
        if (i === j) expect(row).toContain(`>${esc(word)}<`);
        else expect(row).not.toContain(`>${esc(word)}<`);
      }
    }
  });

  it('zig-zags from lg by who acts: You rows text left and paper right, Our team rows swapped', () => {
    for (const [i, row] of rows.entries()) {
      const text = /class="journey-text [^"]*"/.exec(row)?.[0] ?? '';
      const side = i % 2 === 0 ? 'right' : 'left';
      expect(text).toContain(i % 2 === 0 ? 'lg:col-start-1' : 'lg:col-start-3');
      expect(how.steps[i]?.by).toBe(i % 2 === 0 ? 'You' : 'Our team');
      expect(row).toMatch(new RegExp(`--fx-lg:${side === 'left' ? '-0.8' : '0.8'}`));
      // Below lg the papers alternate on the other side and land from it (PAGE_PLAN-09 W1).
      expect(row).toMatch(new RegExp(`--fx-sm:${side === 'left' ? '0.8' : '-0.8'}`));
      expect(row.includes('max-lg:justify-end')).toBe(side === 'left');
    }
  });

  it('keeps step text real and in an ordered list; papers, cord and eyelets decorative', () => {
    expect(flow.match(/<ol[ >]/g)).toHaveLength(1);
    expect(flow.match(/<h3 /g)).toHaveLength(how.steps.length);
    for (const cls of ['journey-paper', 'journey-node', 'journey-track', 'journey-cord', 'journey-aglet']) {
      for (const m of flow.matchAll(new RegExp(`<[a-z]+ [^>]*class="${cls}[ "][^>]*>`, 'g'))) expect(m[0], cls).toContain('aria-hidden="true"');
    }
    expect(flow).not.toMatch(/journey-text[^"]*"[^>]*aria-hidden/);
    // Every step names who acts, right above its title.
    for (const step of how.steps) expect(flow).toMatch(new RegExp(`>${esc(step.by)}</p><h3 `));
    // Plain punched eyelets: no step numbers, numbered badges or icons on the cord (docs/11 A2 5).
    expect(flow.match(/class="journey-node [^"]*"><span class="journey-hole [^"]*"><\/span><\/span>/g)).toHaveLength(how.steps.length);
    expect(flow).not.toMatch(/>\s*0?[1-9]\s*</);
  });

  it('scrolls without pinning: each row has its own timeline and the cord follows the list', () => {
    const css = read('src/styles/home.css').replace(/\/\*[\s\S]*?\*\//g, '');
    expect(css).not.toMatch(/journey-pin|320svh|journey-desk/);
    expect(css).toMatch(/\.journey \{\s*view-timeline: --journey block;/);
    expect(css).toMatch(/\.journey-cord \{\s*animation: grow-y linear both;\s*animation-timeline: --journey;\s*animation-range: entry 50% exit 50%;/);
    expect(css).toMatch(/\.journey-row \{\s*view-timeline: --row block;/);
  });
});

describe('how it works: glassmorphism redesign (owner 2026-12-24)', () => {
  const how = home.howItWorks;
  const flow = html(<ProcessFlow how={how} />);
  const rows = flow.split('class="process-step ').slice(1);
  const head = flow.slice(0, flow.indexOf('<ol'));
  const dock = flow.slice(flow.indexOf('class="how-dock '));
  const css = read('src/styles/home.css').replace(/\/\*[\s\S]*?\*\//g, '');
  const desk = read('src/components/home/journey-desk.tsx');

  it('sets the band on Deep Heritage Navy with the dark blueprint grid and two quiet glows', () => {
    expect(flow).toMatch(/^<section aria-labelledby="home-how" data-surface="dark" class="journey-band [^"]*\bbg-brand-navy-dark bg-grid-architectural-dark\b/);
    const glow = /\.journey-band::before \{([^}]*)\}/.exec(css)?.[1] ?? '';
    expect(glow).toMatch(/rgb\(13 148 136 \/ 0\.07\)/);
    expect(glow).toMatch(/rgb\(185 28 28 \/ 0\.1\)/);
    expect(glow).not.toMatch(/mask|grain/);
  });

  it('keeps the header copy verbatim: crimson-bar eyebrow, pale-ink H2 with an italic #DC2626 tail, slate intro', () => {
    expect(how.heading.endsWith(how.headingHighlight)).toBe(true);
    expect(head).toMatch(/<p class="[^"]*"><span aria-hidden="true" class="block h-3\.5 w-0\.5 bg-brand-crimson"><\/span>How it works<\/p>/);
    expect(head).toContain(`<h2 id="home-how" class="text-h2 font-medium mt-5 max-w-[18ch] text-ink-on-dark">${esc(how.heading.slice(0, -how.headingHighlight.length))}<em class="pr-[0.06em] text-seal-bright italic">${esc(how.headingHighlight)}</em></h2>`);
    expect(head).toContain(`<p class="max-w-[54ch] leading-relaxed text-slate-on-dark lg:col-span-5">${esc(how.intro)}</p>`);
    expect(head).not.toMatch(/<svg/);
  });

  it('mounts every paper in a straight frosted sleeve with its quiet mono caption, the paper tilted inside', () => {
    expect(how.scene.captions).toHaveLength(how.steps.length);
    for (const [i, row] of rows.entries()) {
      const sleeve = /<div class="glass-card-dark how-sleeve [^"]*rounded-2xl[^"]*">/.exec(row)?.[0] ?? '';
      expect(sleeve, `row ${i}`).not.toBe('');
      expect(sleeve).not.toMatch(/style=|rotate/);
      expect(row).toMatch(new RegExp(`<span class="[^"]*\\bfont-mono\\b[^"]*text-ink-on-dark/55[^"]*uppercase[^"]*">${esc(how.scene.captions[i] ?? '')}</span>`));
      expect(row).toMatch(/<div class="journey-art" style="[^"]*"><span class="how-contact"><\/span>/);
      expect(row).toMatch(/style="transform:rotate\(-?\d+(?:\.\d+)?deg\)"/);
      expect(row).toContain('<span class="how-sheen"></span>');
    }
    // The sheen moves only on hover devices that allow motion, with compositor-only properties.
    expect(css).toMatch(/@media \(hover: hover\) and \(prefers-reduced-motion: no-preference\) \{\s*\.journey-row:hover \.how-sheen::after \{\s*opacity: 1;\s*translate: [^;]+;\s*transition:\s*translate [^,]+,\s*opacity [^;]+;/);
    expect(css).toMatch(/\.how-sleeve \{\s*background: linear-gradient\(135deg, rgb\(255 255 255 \/ 0\.09\), rgb\(15 41 66 \/ 0\.45\)\);\s*-webkit-backdrop-filter: blur\(16px\)[^;]*;\s*backdrop-filter: blur\(16px\)[^;]*;\s*border: 1px solid rgb\(255 255 255 \/ 0\.16\);/);
    expect(css).toMatch(/@media \(prefers-reduced-transparency: reduce\) \{\s*\.how-sleeve \{/);
  });

  it('inks the papers in Brand Crimson, Deep Navy and WCAG-safe teal-700 only', () => {
    expect(desk).toContain('<rect x="0" y="0" width="250" height="3" className="fill-brand-crimson" />');
    expect(desk).toContain('tone="crimson"');
    expect(desk).toMatch(/strokeDasharray="9 9" className="stroke-brand-crimson"/);
    expect(desk).toMatch(/strokeDasharray="9 9" strokeDashoffset="9" className="stroke-brand-navy"/);
    expect(desk).not.toMatch(/\b(?:fill|stroke)-(?:teal-300|teal-brand|brand-teal)\b/);
    expect(desk).toMatch(/strokeLinejoin="round"\s*className="stroke-brand-crimson"/); // the phone pad's handset
    // The seal renders in the hero's seal crimson.
    expect(rows[3]).toMatch(/<g mask="url\(#journey-stamp-wear\)" class="fill-seal stroke-seal"/);
  });

  it('marks who acts with a role pill and a matching ring on the spine node', () => {
    for (const [i, row] of rows.entries()) {
      const team = i % 2 === 1;
      expect(row).toMatch(new RegExp(`^[^"]*" data-by="${team ? 'team' : 'you'}">`));
      const pill = new RegExp(`<p class="[^"]*rounded-full[^"]*${team ? 'border-seal-bright/60 bg-brand-crimson text-white' : 'border-brand-teal/40 bg-brand-teal/15 text-teal-on-dark'}">${esc(how.steps[i]?.by ?? '')}</p><h3 class="[^"]*font-display[^"]*text-ink-on-dark">`);
      expect(row).toMatch(pill);
      expect(row).toMatch(/<p class="mt-2.5 text-body leading-relaxed text-slate-on-dark">/);
    }
    expect(css).toMatch(/\.journey-row\[data-by="team"\] \.journey-hole::after \{\s*border-color: rgb\(220 38 38/);
  });

  it('closes with one glass assurance dock and the design-system primary action', () => {
    expect(dock).toMatch(/^class="how-dock [^"]*rounded-xl border border-white\/15 bg-white\/\[0\.05\][^"]*backdrop-blur-md/);
    expect(dock).toMatch(/<ul class="[^"]*md:divide-x md:divide-white\/12/);
    for (const item of how.highlights) expect(dock).toContain(`>${esc(item.label)}</span>`);
    const cta = /<a href="\/services" class="([^"]*)">/.exec(dock)?.[1] ?? '';
    expect(cta).toContain('bg-brand-teal-dark text-white shadow-action-glow hover:bg-brand-teal-deep');
    expect(dock).toContain(`>${esc(how.cta.label)}<svg`);
    expect(flow).not.toMatch(/bg-white px-6 font-semibold text-navy-900/);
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
    html(<StationeryScene />),
    html(<MeridianScene cities={home.audiences.nri.sceneLabels.cities} />),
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
        <StationeryScene />
      </MediaFrame>,
    );
    expect(scene).toContain('data-media="scene"');
    expect(scene).not.toContain('<img');
    const photo = html(
      <MediaFrame photo={{ src: '/media/legal-desk-signing.webp', width: 1600, height: 900 }} alt="A person signing at a desk">
        <StationeryScene />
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

describe('home.css gating (docs/11 §4, §5, Amendments A2 and A11)', () => {
  const css = read('src/styles/home.css').replace(/\/\*[\s\S]*?\*\//g, '');
  const motion = css.indexOf('@media (prefers-reduced-motion: no-preference)');
  const block = css.slice(motion, css.indexOf('\n}\n', motion));
  const kf = (name: string) => new RegExp(`@keyframes ${name} \\{([\\s\\S]*?)\\n\\}`).exec(css)?.[1] ?? '';

  it('is imported by globals.css after motion.css, with the icon colours and the Brand Crimson tokens', () => {
    const globals = read('src/app/(site)/globals.css');
    expect(globals.indexOf('styles/home.css')).toBeGreaterThan(globals.indexOf('styles/motion.css'));
    expect(globals).toContain('styles/duo-icons.css');
    expect(globals).toMatch(/--color-seal: #b91c1c;/);
    expect(globals).toMatch(/--color-seal-bright: #dc2626;/);
  });

  it('keeps #DC2626 at >= 3.5:1 on the hero navy (#0a1b2a, sampled from the video edge)', () => {
    const lum = (hex: string) => {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
      return 0.2126 * (r ?? 0) + 0.7152 * (g ?? 0) + 0.0722 * (b ?? 0);
    };
    for (const navy of ['#091828', '#0a1b2a', '#0a1c2c']) expect((lum('#dc2626') + 0.05) / (lum(navy) + 0.05), navy).toBeGreaterThanOrEqual(3.5);
    expect(css).toMatch(/\.hg-bg \{\s*background:\s*radial-gradient\(42% 62% at 100% 100%, rgb\(185 28 28 \/ 0\.42\), transparent 72%\),\s*linear-gradient\(180deg, #091828 0%, #0a1b2a 35%, #0a1c2c 100%\);/);
  });

  it('melts the video into the hero with linear fades only (no radial mask, no box)', () => {
    const md = css.slice(css.indexOf('@media (min-width: 48rem) {\n    .hg-stage'));
    expect(md).toMatch(/mask-image:\s*linear-gradient\(to right, transparent 0%, #000 18%, #000 92%, transparent 100%\),\s*linear-gradient\(to bottom, transparent 0%, #000 7%, #000 94%, transparent 100%\);\s*-webkit-mask-composite: source-in;\s*mask-composite: intersect;/);
    const video = /\.hg-video \{([^}]*)\}/.exec(css)?.[1] ?? '';
    expect(video).toMatch(/object-fit: cover;\s*object-position: center;/);
    expect(video).not.toMatch(/border|radius|box-shadow|outline/);
    expect(css).not.toMatch(/mask(?:-image)?:[^;]*radial-gradient/);
    // The glow continues the video's crimson corner light past its edges, behind the video.
    expect(css).toMatch(/\.hg-glow \{\s*position: absolute;\s*z-index: -1;\s*top: -60%;\s*left: -60%;\s*width: 220%;\s*height: 220%;/);
  });

  it('continues the video grid to the left on the video rows from lg, and places the frame beside the copy', () => {
    const lg = css.slice(css.indexOf('@media (min-width: 64rem) {\n    .hg-copy'));
    for (const row of ['8.54%', '15.76%', '30.35%', '50.07%', '72.99%', '89.24%']) expect(lg).toContain(`var(--line) 0 calc(${row} + 0.5px)`);
    expect(lg).toMatch(/background-size:\s*100% 100%,\s*16\.33cqw 100%;/);
    expect(lg).toMatch(/\.hg-frame \{\s*--vid-w: 61%;[\s\S]*?left: calc\(50% \+ 6px - var\(--vid-w\) \* var\(--c1f\)\);/);
    expect(lg).toMatch(/--vid-w: min\(66%, 1000px\);\s*--c1f: 0\.13;\s*left: calc\(50% - 2px - var\(--vid-w\) \* var\(--c1f\)\);/);
  });

  it('animates only inside no-preference; the hero load sequence is never behind @supports', () => {
    expect(motion).toBeGreaterThan(0);
    expect(css.slice(0, motion)).not.toMatch(/\banimation\s*:/);
    const supports = block.indexOf('@supports (animation-timeline: view())');
    expect(supports).toBeGreaterThan(0);
    expect(block.slice(supports)).toContain('.journey-cord');
    const load = block.slice(0, supports);
    for (const sel of ['.hg-in', '.hg-underline path', '.hg-card', '.hg-wire-fill', '.hg-node::after']) {
      expect(load, sel).toMatch(new RegExp(`\\n  ${sel.replace(/[.]/g, '\\.')} \\{\\s*animation:`));
    }
    expect(block.slice(supports)).not.toMatch(/\.hg-/);
  });

  it('plays the load sequence after --hero-entry-delay, on the A11 timeline', () => {
    const rule = (sel: string) => new RegExp(`\\n  ${sel.replace(/[.()]/g, '\\$&')} \\{\\s*([^}]*)\\}`).exec(block)?.[1] ?? '';
    const at = (ms: number) => (ms ? `calc\\(var\\(--hero-entry-delay\\) \\+ ${ms}ms\\)` : 'var\\(--hero-entry-delay\\)');
    const EASE = 'cubic-bezier\\(0\\.22, 1, 0\\.36, 1\\)';
    // Copy column and video frame: 650 ms on --ease-out (cubic-bezier(0.22, 1, 0.36, 1), motion.css),
    // compositor-only, fill both, each started at the delay plus its inline --hg-at stagger.
    expect(rule('.hg-in')).toMatch(/^animation: hg-in 650ms var\(--ease-out\) calc\(var\(--hero-entry-delay\) \+ var\(--hg-at, 0ms\)\) both;/);
    expect(rule('.hg-in-stage')).toMatch(/^animation-name: hg-in-stage;\s*$/);
    expect(read('src/styles/motion.css')).toContain(`--ease-out: ${EASE.replace(/\\/g, '')};`);
    // The video frame (the 3D glass tray stage) enters 140 ms after the delay, scaling 0.96 -> 1.
    expect(out).toContain('<div class="hg-frame hg-in hg-in-stage" style="--hg-at:140ms">');
    expect(kf('hg-in')).toMatch(/^\s*from \{\s*opacity: 0;\s*transform: translate3d\(0, 14px, 0\);\s*\}\s*$/);
    expect(kf('hg-in-stage')).toMatch(/^\s*from \{\s*opacity: 0;\s*transform: translate3d\(0, 20px, 0\) scale\(0\.96\);\s*\}\s*$/);
    // The brushstroke, cards, wire and nodes keep their A11 offsets, now after the same delay.
    expect(rule('.hg-underline path')).toMatch(new RegExp(`animation: ink-in 700ms var\\(--ease-out\\) ${at(260)} backwards;`));
    expect(rule('.hg-card')).toMatch(new RegExp(`animation: hg-rise 600ms var\\(--ease-out\\) ${at(400)} backwards;`));
    expect(rule('.hg-pos-stamp.hg-card')).toMatch(new RegExp(`animation-delay: ${at(480)};`));
    expect(rule('.hg-pos-nri.hg-card')).toMatch(new RegExp(`animation-delay: ${at(560)};`));
    // The wire draws left to right (550-1150 ms) and lights nodes 1 -> 4 as it reaches them.
    expect(rule('.hg-wire-fill')).toMatch(new RegExp(`animation: hg-wire 600ms linear ${at(550)} backwards;`));
    expect(rule('.hg-node::after')).toMatch(new RegExp(`animation: hg-node 320ms var\\(--ease-spring\\) ${at(550)} backwards;`));
    expect(rule('.hg-step:nth-child(2) .hg-node::after')).toMatch(new RegExp(`animation-delay: ${at(750)};`));
    expect(rule('.hg-step:nth-child(3) .hg-node::after')).toMatch(new RegExp(`animation-delay: ${at(950)};`));
    expect(rule('.hg-step:nth-child(4) .hg-node::after')).toMatch(new RegExp(`animation-delay: ${at(1150)};`));
    expect(kf('hg-wire')).toMatch(/from \{\s*transform: scaleX\(0\);\s*\}/);
    // Every hero animation is offset by the delay: no bare millisecond start is left.
    for (const [, sel, body] of block.matchAll(/\n  (\.hg-[^{]+?) \{([^}]*)\}/g)) {
      if (/animation(?:-delay)?:/.test(body ?? '')) expect(body, sel).toContain('var(--hero-entry-delay)');
    }
    // The video is never faded or moved by CSS (the frame around it is), and no ancestor of the
    // absolutely placed frame animates, so it never changes containing block mid-animation.
    expect(css).not.toMatch(/(?:#home-hero|\.hg-copy|\.hg-stage|\.hg-video|\.hg-media)\s*\{[^}]*animation/);
  });

  it('starts the hero at 1.52 s behind a fresh curtain, at 0 ms once the tab has seen it, and at 0 ms under reduced motion', () => {
    const before = css.slice(0, motion);
    expect(before).toMatch(/\n  \.hero \{\s*--hero-entry-delay: 1\.52s;\s*\}/);
    expect(before).toMatch(/\n  html:is\(\[data-entry-seen\], \[data-entry-done\]\) \.hero \{\s*--hero-entry-delay: 0ms;\s*\}/);
    expect(before).toMatch(/@media \(prefers-reduced-motion: reduce\) \{\s*\.hero \{\s*--hero-entry-delay: 0ms;\s*\}\s*\}/);
    // The curtain lifts from 1.5 s, so the hero starts just after it begins to move.
    const loader = read('src/styles/motion-and-loader.css');
    expect(loader).toMatch(/animation: bel-curtain 450ms var\(--bel-ease\) 1500ms forwards;/);
    // Reduced motion: no entrance animation exists outside the no-preference block (asserted above),
    // so every hero element renders at its resting style (visible, no transform) from the first frame.
    expect(before).not.toMatch(/\banimation(?:-delay)?\s*:/);
  });

  it('has no CSS loop left in the hero: only the NRI globe and the hover-only call-back dot loop (the video loops on its own)', () => {
    expect(block.match(/\binfinite;/g)).toHaveLength(5);
    expect(css).not.toMatch(/--loop-period|hg-(?:sheen|press|ripple|recoil|tray|stamp)-?[\w-]*|\.hg-par-|--tilt/);
    expect(css).not.toMatch(/will-change/);
    expect(css.slice(0, motion)).toMatch(/\.hg-toggle \{\s*visibility: hidden;/);
    expect(css.slice(0, motion)).toMatch(/\.hg-stage\[data-live\] \.hg-toggle \{\s*visibility: visible;/);
  });

  it('drops live blur on touch screens and adds a 60 % navy under the glass there', () => {
    expect(css).toMatch(/@media \(hover: none\) \{\s*\.hg-glass \{\s*-webkit-backdrop-filter: none;\s*backdrop-filter: none;\s*background-color: rgb\(10 27 42 \/ 0\.6\);/);
  });

  it('uses no CSS filters and animates only transform, opacity and stroke-dashoffset', () => {
    expect(css).not.toMatch(/(?<!backdrop-)filter\s*:/);
    const keyframes = [...css.matchAll(/@keyframes [\w-]+ \{([\s\S]*?)\n\}/g)].map((m) => m[1] ?? '');
    expect(keyframes.length).toBeGreaterThan(0);
    const allowed = ['transform', 'translate', 'rotate', 'scale', 'opacity', 'stroke-dashoffset', 'animation-timing-function'];
    for (const body of keyframes) {
      for (const [, prop] of body.matchAll(/([a-z-]+)\s*:/g)) expect(allowed).toContain(prop);
    }
  });

  it('has no retired A10 hero, sheet or strip rules', () => {
    expect(css).not.toMatch(/\.(?:hero-sheet|hero-stage|hero-toggle|hero-strip|hero-register|hero-assurances|hero-nri|hero-intro|hero-first|hero-sign|sheet-[\w-]+|reg-[\w-]+|stage-bookmark)\b/);
    expect(css).not.toMatch(/@keyframes (?:sheet-rise|back-fan|stamp-land|stamp-shadow|stamp-impact|sheet-repress|sheet-ripple)\b/);
    expect(css).not.toMatch(/animation-timeline: scroll\(/);
  });

  it('shows the finished hero in print', () => {
    const print = css.slice(css.indexOf('@media print'));
    expect(print).toMatch(/\.hg-in,\s*\.hg-stage \*,\s*\.hg-node::after,\s*\.hg-underline path \{\s*animation: none !important;/);
    expect(print).toMatch(/\.j-ink,\s*\.hg-underline path \{\s*stroke-dashoffset: 0;/);
  });

  it('keeps content-visibility off the sticky sections', () => {
    const view = read('src/views/home.tsx');
    const services = view.slice(view.indexOf('aria-labelledby="home-services"'));
    expect(services.slice(0, services.indexOf('>'))).not.toContain('home-cv');
    expect(read('src/components/home/home-faq.tsx')).not.toContain('home-cv');
  });
});

describe('Who we work with: daylight and midnight glass diptych (Stitch "Who We Work With")', () => {
  const { professionals: pro, nri } = home.audiences;
  const section = html(<AudienceShowcase audiences={home.audiences} motion={hero.lifecycle.motion} />);
  const [day = '', night = ''] = section.match(/<article[\s\S]*?<\/article>/g) ?? [];
  const count = (s: string, sub: string) => s.split(sub).length - 1;
  const css = read('src/styles/home.css').replace(/\/\*[\s\S]*?\*\//g, '');
  const motion = css.indexOf('@media (prefers-reduced-motion: no-preference)');
  const block = css.slice(motion, css.indexOf('\n}\n', motion));

  it('sits on the light architectural canvas with both washes, in an equal-height two-column grid', () => {
    expect(section).toMatch(/^<section aria-labelledby="home-audiences" class="home-cv home-cv-audiences relative isolate overflow-hidden bg-canvas-light bg-grid-architectural py-20 sm:py-24 lg:py-28">/);
    expect(section).toContain('<div aria-hidden="true" class="aud-washes seam-fade-t pointer-events-none absolute inset-0 -z-10"></div>');
    expect(section).toContain('class="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-2 lg:gap-8"');
    expect(count(section, '<article')).toBe(2);
    for (const card of [day, night]) {
      expect(card).toMatch(/^<article [^>]*class="[^"]*\bflex w-full min-w-0 flex-col\b/);
      // Copy column grows, so both CTA rows sit on the card bottoms.
      expect(card).toContain('<div class="flex flex-1 flex-col px-1 pt-7 sm:px-2 lg:pt-8">');
      expect(card).toContain('<div class="mt-auto pt-8">');
    }
    expect(css).toMatch(/\.aud-washes \{\s*background-image:\s*radial-gradient\(circle at 18% 22%, rgb\(13 148 136 \/ 0\.1\) 0%, transparent 48%\),\s*radial-gradient\(circle at 82% 78%, rgb\(185 28 28 \/ 0\.11\) 0%, transparent 50%\);/);
  });

  it('left card: light glass with the crimson top edge, the stationery stage, two frosted chips and a sheen', () => {
    expect(day).toMatch(/^<article data-accent="crimson" class="aud-day glass-card-light flex w-full min-w-0 flex-col rounded-3xl p-6 sm:p-7 lg:p-8">/);
    expect(day).toContain('<div class="relative isolate overflow-hidden bg-navy-50 h-58 rounded-xl border border-navy-900/8" data-media="scene">');
    expect(day).toContain(html(<StationeryScene />));
    // The stage overlay is decorative: the points carry the same facts.
    expect(day).toContain('<div aria-hidden="true" class="pointer-events-none absolute inset-0 z-10"><span class="aud-sheen"></span>');
    expect(day).toMatch(new RegExp(`class="[^"]*badge-glass aud-chip absolute top-3 right-3 gap-2"><span class="aud-breath"></span>${esc(pro.stageBadges.callback)}</span>`));
    expect(day).toMatch(new RegExp(`class="[^"]*badge-glass aud-chip absolute right-3 bottom-3 gap-1\\.5"><svg[^>]*data-icon="delivery"[\\s\\S]*?</svg>${pro.stageBadges.delivery}</span>`));
  });

  it('stationery scene: layered sheets, stamp-paper tint, ribbon, seal rings and the navy pen; no squiggle, tick or filter', () => {
    const scene = html(<StationeryScene />);
    expect(scene).toContain('class="fill-crimson-50"');
    expect(scene).toMatch(/<path d="M300 24v34l6\.5-5 6\.5 5V24Z" class="fill-seal"/);
    expect(count(scene, 'stroke-seal/')).toBeGreaterThanOrEqual(3);
    expect(scene).toContain('fill="url(#scene-sta-barrel)"');
    expect(scene).toContain('fill="url(#scene-sta-metal)"');
    expect(scene).not.toMatch(/<filter|<text|desk-|m-4\.5 0\.5 3 3 6-6\.5/);
  });

  it('right card: deep navy pavilion with the blueprint grid, crimson glow and the recessed glass globe stage', () => {
    expect(night).toMatch(/^<article data-surface="dark" class="aud-night duo-on-dark relative isolate flex w-full min-w-0 flex-col overflow-hidden rounded-3xl bg-brand-navy-dark bg-grid-architectural-dark p-6 sm:p-7 lg:p-8">/);
    expect(night).toContain('<div aria-hidden="true" class="aud-night-glow pointer-events-none absolute inset-0 -z-10"></div>');
    expect(night).toContain('<div class="relative isolate overflow-hidden glass-card-dark aud-pit h-58 rounded-xl" data-media="scene">');
    expect(night).toContain(html(<MeridianScene cities={nri.sceneLabels.cities} />));
    expect(css).toMatch(/\.aud-night-glow \{\s*background-image:\s*radial-gradient\(circle at 92% 94%, rgb\(185 28 28 \/ 0\.14\) 0%, transparent 56%\)/);
    expect(css).toMatch(/\.aud-night \{\s*border: 1px solid rgb\(255 255 255 \/ 0\.14\);\s*box-shadow:\s*inset 0 1px 0 rgb\(255 255 255 \/ 0\.16\),/);
    expect(css).toMatch(/\.aud-pit \{\s*border-color: rgb\(255 255 255 \/ 0\.16\);/);
  });

  it('keeps the live globe: flowing arcs, travelling pulses, pings and the Brand Crimson beacon ripple', () => {
    const scene = html(<MeridianScene cities={nri.sceneLabels.cities} />);
    expect(count(scene, 'class="nri-arcs ')).toBe(2);
    expect(count(scene, 'class="nri-pulse"')).toBe(3);
    expect(count(scene, 'class="nri-ping ')).toBe(3 + 7);
    expect(scene).toContain('class="nri-ripple fill-none stroke-seal-bright"');
    for (const city of nri.sceneLabels.cities) expect(scene).toContain(`>${city}</text>`);
    // No opaque backdrop or baked-in labels: the glass stage and the HTML pills provide them.
    expect(scene).toContain('overflow="visible"');
    expect(scene).not.toMatch(/scene-nri-bg|>Worldwide<|>Hyderabad/);
  });

  it('floats smoky glass pills over the globe: Worldwide, and Hyderabad with IST in mono, clear of the toggle', () => {
    expect(night).toMatch(new RegExp(`<span aria-hidden="true" class="aud-smoke absolute top-3 left-3 z-10 [^"]*"><svg[^>]*data-icon="globe"[\\s\\S]*?</svg>${nri.sceneLabels.worldwide}</span>`));
    const origin = [...night.matchAll(/<span aria-hidden="true" class="aud-smoke aud-smoke-lit absolute z-10 [^"]*?whitespace-nowrap text-white ([^"]*)">([\s\S]*?)<\/span><\/span>/g)];
    expect(origin.map((m) => m[1])).toEqual(['top-[calc(55.56%+26px)] right-[calc(26.67%-30px)] max-sm:hidden', 'right-[4.25rem] bottom-[1.375rem] sm:hidden']);
    for (const m of origin) {
      expect(m[2]).toContain('<span class="size-2 shrink-0 rounded-full bg-seal-bright ring-2 ring-seal/30"></span>');
      expect(m[2]).toContain(`${nri.sceneLabels.origin}<span class="text-white/70">·</span><span class="font-mono tracking-wide">${nri.sceneLabels.zone}`);
    }
  });

  it('renders the Pause/Play toggle as a 44 px smoky glass circle with aria-pressed', () => {
    const toggle = /<button [^>]*>/.exec(night)?.[0] ?? '';
    expect(toggle).toContain('class="scene-toggle aud-smoke absolute right-3 bottom-3 z-10 inline-flex size-11 items-center justify-center rounded-full text-white transition-colors hover:bg-brand-navy"');
    expect(toggle).toContain(`aria-label="${hero.lifecycle.motion.pause}"`);
    expect(toggle).toContain('aria-pressed="false"');
    expect(count(section, '<button')).toBe(1);
  });

  it('renders the copy verbatim: eyebrows with the crimson bar, two-line headings with the italic tail, body, points', () => {
    const bar = '<span aria-hidden="true" class="block h-3.5 w-0.5 shrink-0 bg-brand-crimson"></span>';
    expect(day).toContain(`text-brand-navy">${bar}${esc(pro.eyebrow)}</p>`);
    expect(night).toContain(`text-ink-on-dark">${bar}${esc(nri.eyebrow)}</p>`);
    expect(day).toContain('<span class="block">Built for busy workdays. </span><em class="block italic text-brand-crimson">Skip the office queue.</em>');
    expect(night).toContain('<span class="block">Telangana documentation </span><em class="block italic text-crimson-on-dark">without travelling to India</em>');
    for (const [card, copy] of [[day, pro], [night, nri]] as const) {
      const h3 = /<h3[\s\S]*?<\/h3>/.exec(card)?.[0] ?? '';
      expect(text(h3).trim()).toBe(copy.heading);
      expect(copy.heading.endsWith(copy.headingHighlight)).toBe(true);
      for (const point of copy.points) expect(card).toContain(`<span>${esc(point)}</span>`);
      expect(count(card, '<li ')).toBe(copy.points.length);
    }
    expect(day).toContain(`<p class="mt-4 max-w-[54ch] leading-relaxed text-pretty text-brand-navy-muted">${esc(pro.body)}</p>`);
    expect(night).toContain(`<p class="mt-4 max-w-[54ch] leading-relaxed text-pretty text-slate-on-dark">${esc(nri.body)}</p>`);
    expect(count(day, 'border border-brand-teal-dark/25 bg-brand-teal-light/90 text-brand-teal-dark')).toBe(3);
    expect(count(night, 'border border-teal-300/45 bg-brand-teal/15 text-teal-300')).toBe(3);
  });

  it('ends on the design-system teal primary (left) and a white navy-label action with a hover lift (right)', () => {
    expect(day).toMatch(new RegExp(`<a href="${pro.cta.href}" class="inline-flex min-h-12 [^"]*bg-brand-teal-dark text-white shadow-action-glow hover:bg-brand-teal-deep active:bg-brand-teal-deep group">${esc(pro.cta.label)}<svg`));
    expect(night).toMatch(new RegExp(`<a href="${nri.cta.href}" class="group inline-flex min-h-12 [^"]*bg-white [^"]*text-brand-navy [^"]*motion-safe:hover:-translate-y-0\\.5">${esc(nri.cta.label)}<svg`));
  });

  it('moves with CSS only: the breath on hover or focus, the sheen on hover, both behind the motion preference', () => {
    expect(block).toMatch(/\.aud-day:is\(:hover, :focus-within\) \.aud-breath::before \{\s*animation: aud-breath 1\.8s linear infinite;\s*\}/);
    expect(css.slice(0, motion)).not.toMatch(/\.aud-[\w-]+[^{]*\{[^}]*\banimation:/);
    expect(css).toMatch(/@media \(hover: hover\) and \(prefers-reduced-motion: no-preference\) \{\s*\.aud-day:hover \.aud-sheen::after \{\s*opacity: 1;\s*translate: 420% 0;/);
    expect(css).toMatch(/\.aud-sheen::after \{[^}]*opacity: 0;\s*transform: skewX\(-20deg\);/);
    // Touch screens and reduced transparency drop the live blur on the smoky glass.
    expect(css).toMatch(/\.how-dock,\s*\.aud-smoke \{\s*-webkit-backdrop-filter: none;\s*backdrop-filter: none;/);
    expect(css).toMatch(/@media \(prefers-reduced-transparency: reduce\) \{\s*\.aud-smoke \{\s*background-color: var\(--color-brand-navy\);/);
  });

  it('ships no client JS of its own: only the SceneLoop island is a Client Component', () => {
    const source = read('src/components/home/audience-showcase.tsx');
    expect(source).not.toContain('"use client"');
    expect(read('src/components/home/editorial-scenes.tsx')).not.toContain('"use client"');
    expect(read('src/components/home/scene-loop.tsx').startsWith('"use client";')).toBe(true);
    expect(source).not.toMatch(/\b(?:useState|useEffect|onClick)\b/);
  });
});
describe('section transition: one locked Light -> Dark reeded veil (permanent sitewide rule)', () => {
  const count = (s: string, sub: string) => s.split(sub).length - 1;
  const markup = html(<SectionTransition />);
  const source = read('src/components/ui/section-transition.tsx');
  const rawCss = read('src/styles/design-system.css');
  const css = rawCss.replace(/\/\*[\s\S]*?\*\//g, '');
  const stCss = css.slice(css.indexOf('@utility seam-fade-t'));
  const motionAt = stCss.indexOf('@media (prefers-reduced-motion: no-preference)');
  const RETIRED = ['glass-horizon', 'prism-slant', 'folio-curtain', 'feathered-horizon'];

  it('is one decorative block: aria-hidden, no pointer events, nothing focusable, no text', () => {
    expect(markup).toBe('<div aria-hidden="true" data-variant="reeded-veil" class="st st-veil pointer-events-none select-none"><span class="st-veil-flutes"></span></div>');
    expect(count(markup, '<div')).toBe(1);
    expect(count(markup, 'aria-hidden="true"')).toBe(1); // the root hides every layer under it
    expect(markup).not.toMatch(/<(?:a|button|input|select|textarea|summary|details|video|iframe|img|svg)\b|tabindex|href=|role=|contenteditable/i);
    expect(markup.replace(/<[^>]+>/g, '')).toBe('');
    expect(html(<SectionTransition className="md:hidden" />)).toContain('class="st st-veil pointer-events-none select-none md:hidden"');
  });

  it('has no variant or direction: the component takes only a className', () => {
    expect(source).toContain('export type SectionTransitionProps = { className?: string };');
    expect(source).not.toMatch(/\b(?:variant|direction|SECTION_TRANSITION_VARIANTS|assertNever)\b(?!=")/);
    expect(markup).not.toContain('data-direction');
  });

  it('is a Server Component with no client JS', () => {
    expect(source).not.toContain('"use client"');
    expect(source).not.toMatch(/\b(?:useState|useEffect|useRef|onScroll|addEventListener|window|document)\b/);
  });

  it('documents the permanent rule in the JSDoc header and the CSS block', () => {
    for (const doc of [source, rawCss]) {
      expect(doc).toContain('PERMANENT SITEWIDE RULE');
      expect(doc).toMatch(/RULE: Always place `?<SectionTransition \/>`? above ANY dark-background \(#081422\) section/);
      expect(doc).toMatch(/EXCLUSION: NEVER place it above the global Footer or on a Dark -> Light/);
      expect(doc.replace(/\s*\n\s*\*\s*/g, ' ')).toContain('"All 9 Services" 3D capsule strip');
    }
  });

  it('ships no retired variant: no class, keyframe or custom property for them in the source or the CSS', () => {
    for (const name of RETIRED) {
      expect(css, name).not.toContain(name);
      // The header may name them as retired, but no code does.
      expect(source.replace(/\/\*\*[\s\S]*?\*\//, ''), name).not.toContain(name);
    }
    expect(stCss).not.toMatch(/\.st-(?:horizon|prism|slab|folio|feathered)|--hz-|--prism-|@keyframes st-drift|data-direction/);
    expect([...stCss.matchAll(/@keyframes (st-[\w-]+)/g)].map((m) => m[1])).toEqual(['st-sheen']);
  });

  it('is used above every Light -> Dark joint on the home page: "How it works" and the capsule strip', () => {
    const view = read('src/views/home.tsx');
    const order = [
      '<HomeHero ',
      '<section aria-labelledby="home-services"',
      '<SectionTransition />',
      '<ProcessFlow ',
      '<AudienceShowcase ',
      '<SectionTransition />',
      '<ServiceStrip ',
      '<LibraryHub ',
      '<HomeFaq ',
    ];
    let from = 0;
    const at = order.map((s) => (from = view.indexOf(s, from + 1)));
    expect(at.every((p) => p > 0)).toBe(true);
    expect(count(view, '<SectionTransition')).toBe(2);
    // Each veil is the direct sibling between the light section and the dark one.
    expect(view).toMatch(/<\/section>\s*<SectionTransition \/>\s*<ProcessFlow /);
    expect(view).toMatch(/<AudienceShowcase [^>]*\/>\s*<SectionTransition \/>\s*<ServiceStrip /);
    // Hero -> Services and How it works -> Who we work with are clean edges: nothing sits between them.
    expect(view).toMatch(/<HomeHero hero=\{home\.hero\} \/>\s*\{\/\*[\s\S]*?\*\/\}\s*<section aria-labelledby="home-services"/);
    expect(view).toMatch(/<ProcessFlow how=\{home\.howItWorks\} \/>\s*<AudienceShowcase /);
    // Dark -> Light exits and the footer never get one.
    expect(view.slice(view.indexOf('<ServiceStrip '))).not.toContain('<SectionTransition');
    // The strip drops its top hairline under the veil and keeps only the bottom one.
    const strip = /className="(svs [^"]+)"/.exec(read('src/components/home/service-strip.tsx'))?.[1] ?? '';
    expect(strip).toContain('border-b border-white/8 bg-brand-navy-dark');
    expect(strip).not.toMatch(/\bborder-(?:y|t)\b/);
    expect(strip).toContain('pt-14 pb-16 lg:pt-20 lg:pb-20');
    expect(read('src/components/layout/footer.tsx')).not.toContain('SectionTransition');
    expect(read('src/app/(site)/layout.tsx')).not.toContain('SectionTransition');
  });

  it('leaves no seam artefact: no hero hairline, no Services border, glow layers fade at the edges', () => {
    expect(out.slice(0, out.indexOf('>', out.indexOf('<section')))).not.toMatch(/\bborder-b\b/);
    const view = read('src/views/home.tsx');
    const services = /<section aria-labelledby="home-services" className="([^"]+)"/.exec(view)?.[1] ?? '';
    expect(services).toContain('overflow-x-clip');
    expect(services).not.toMatch(/\b(?:border-y|border-t|border-b|overflow-hidden)\b/);
    // Balanced padding now that the band is gone: 80 px (96 px from sm, 112 px from lg) above and below.
    expect(services).toContain('py-20 sm:py-24 lg:py-28');
    expect(view).toContain('className="seam-fade-y pointer-events-none absolute inset-0 -z-10 bg-glow-ambient"');
    expect(read('src/components/home/audience-showcase.tsx')).toContain('className="aud-washes seam-fade-t ');
    // The Services grid fades in from the top on its own layer; the section itself carries no grid.
    expect(view).toContain('className="seam-fade-t pointer-events-none absolute inset-0 -z-10 bg-grid-architectural"');
    expect(services).not.toContain('bg-grid-architectural');
    // The dark How it works band ends on a tighter bottom padding than before (no slab rises into it).
    expect(read('src/components/home/process-flow.tsx')).toContain('<Container className="pb-20 sm:pb-24 lg:pb-28">');
  });

  it('keeps the approved veil geometry: whole-pixel height, 1 px overlap, sideways clip only', () => {
    expect(stCss).toMatch(/\.st \{[^}]*overflow-x: clip;/);
    expect(stCss).not.toMatch(/overflow(?:-x|-y)?:\s*hidden/);
    expect(stCss).toMatch(/\.st-veil \{\s*margin-block: -1px;\s*height: clamp\(2\.5rem, 1\.75rem \+ 2\.5vw, 4rem\);\s*height: round\(clamp\(2\.5rem, 1\.75rem \+ 2\.5vw, 4rem\), 1px\);/);
    // Light (from) at the top, Dark (to) at the bottom, always: the direction is not switchable.
    expect(stCss).toMatch(/\.st \{\s*--st-light: var\(--color-canvas-light\);\s*--st-dark: var\(--color-brand-navy-dark\);\s*--st-from: var\(--st-light\);\s*--st-to: var\(--st-dark\);/);
    expect(stCss).toContain('linear-gradient(var(--st-from), var(--st-6) 15%, var(--st-22) 30%, var(--st-mid) 50%, var(--st-78) 70%, var(--st-94) 85%, var(--st-to))');
  });

  it('keeps the reeded veil calm: wide 32 px panes, whisper-level contrast, masked out at both ends', () => {
    const flutes = /\.st-veil-flutes \{([^}]*)\}/.exec(stCss)?.[1] ?? '';
    const ribs = /repeating-linear-gradient\(\s*90deg,([\s\S]*?)\);/.exec(flutes)?.[1] ?? '';
    expect(ribs).toMatch(/32px\s*$/); // the pitch
    const alphas = [...ribs.matchAll(/rgb\((\d+ \d+ \d+) \/ ([\d.]+)\)/g)].map((m) => ({ rgb: m[1], a: Number(m[2]) }));
    expect(alphas.length).toBeGreaterThan(3);
    for (const { rgb, a } of alphas) expect(a, rgb).toBeLessThanOrEqual(rgb === '255 255 255' ? 0.07 : 0.02);
    expect(flutes).toContain('mask-image: linear-gradient(to bottom, transparent 0%, #000 35%, #000 65%, transparent 100%);');
  });

  it('moves only with scroll timelines and the motion preference, on transform and translate', () => {
    expect(motionAt).toBeGreaterThan(0);
    expect(stCss.slice(0, motionAt)).not.toMatch(/\banimation(?:-timeline)?:/);
    expect(stCss.slice(motionAt)).toMatch(/^@media \(prefers-reduced-motion: no-preference\) \{\s*@supports \(animation-timeline: view\(\)\) \{/);
    const body = /@keyframes st-sheen \{([\s\S]*?)\n\}/.exec(stCss)?.[1] ?? '';
    expect(body).not.toBe('');
    for (const prop of body.match(/[a-z-]+(?=:)/g) ?? []) expect(['transform', 'translate']).toContain(prop);
  });
});
describe('Document library & MeeSeva: glass diptych with the 3-clip reel (Stitch "Document Library & MeeSeva")', () => {
  const { library, meesevaHub } = home;
  const kinds = library.kinds.map((k) => ({ href: `/documents/${CATALOGUE_KIND_SEGMENTS[k.kind]}`, icon: k.icon, label: k.label, detail: k.detail }));
  const section = html(<LibraryHub library={library} kinds={kinds} meesevaHub={meesevaHub} checklist={meeseva.checklist} />);
  const [left = '', right = ''] = section.match(/<article[\s\S]*?<\/article>/g) ?? [];
  const words = text(section);

  it('sits on the light architectural canvas with the teal and crimson washes, 7/5 from lg', () => {
    expect(section).toMatch(/^<section aria-labelledby="home-library" class="home-cv home-cv-library relative isolate overflow-hidden bg-canvas-light bg-grid-architectural /);
    expect(section).toContain('<div aria-hidden="true" class="aud-washes pointer-events-none absolute inset-0 -z-10"></div>');
    expect(section).toContain('grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12');
    // The 7/5 split sits on the ScrollReveal wrappers (the grid items); the cards fill them.
    expect(section).toContain('<div data-reveal="fade-up" class="scroll-reveal flex min-w-0 lg:col-span-7"><article data-accent="crimson" class="glass-card-light flex w-full min-w-0 flex-col ');
    expect(section).toContain('<div data-reveal="fade-up" class="scroll-reveal flex min-w-0 lg:col-span-5" style="--sr-delay:120ms"><article data-accent="navy" class="glass-card-light relative isolate flex w-full min-w-0 flex-col ');
    expect(right).toContain('class="dl-warm pointer-events-none absolute inset-x-0 top-0 -z-10 h-64"');
  });

  it('keeps the copy verbatim: eyebrows, headings with italic crimson tails, bodies and labels', () => {
    expect(library.heading).toBe('Legal document formats ready to prepare.');
    expect(meesevaHub.heading).toBe('MeeSeva guidance and support.');
    expect(left).toContain(`${library.eyebrow}</p>`);
    expect(left).toContain('<h2 id="home-library" class="');
    expect(left).toContain('Legal document formats <em class="text-brand-crimson italic">ready to prepare.</em></h2>');
    expect(right).toContain('MeeSeva guidance <em class="text-brand-crimson italic">and support.</em></h2>');
    expect(right).toContain(`${meesevaHub.eyebrow}</p>`);
    for (const s of [library.body, meesevaHub.body, ...library.kinds.flatMap((k) => [k.label, k.detail]), library.cta.label, meesevaHub.demo.caption, meesevaHub.demo.helpNote, meesevaHub.departmentsLabel, meesevaHub.cta.label, meeseva.checklist.heading]) {
      expect(words, s).toContain(s);
    }
    expect(section.match(/<span aria-hidden="true" class="block h-3\.5 w-0\.5 shrink-0 bg-brand-crimson"><\/span>/g)).toHaveLength(2);
    // No counts anywhere in the section (owner decision 2026-12-23).
    expect(words).not.toMatch(/\d/);
  });

  it('keeps every existing link', () => {
    for (const k of kinds) expect(left).toContain(`href="${k.href}"`);
    expect(left).toContain(`href="${library.cta.href}"`);
    for (const d of meesevaHub.departments) expect(right).toContain(`href="/meeseva-checklist/${d.id}"`);
    expect(right).toContain(`href="${meesevaHub.cta.href}"`);
  });

  it('draws navy icons in neutral slate squares (no mint icon tiles left)', () => {
    expect(section).not.toMatch(/bg-teal-50|ring-teal-700\/15|from-teal-50/);
    expect(section.match(/class="dl-icon /g)).toHaveLength(kinds.length + meesevaHub.departments.length + 1);
    expect(section.match(/class="dl-tile /g)).toHaveLength(kinds.length + meesevaHub.departments.length);
    const css = read('src/styles/home.css');
    expect(css).toMatch(/\.dl-icon \.duo \{\s*--duo-back: rgb\(15 41 66 \/ 0\.07\);\s*--duo-line: var\(--color-brand-navy\);\s*--duo-accent: var\(--color-brand-navy\);/);
  });

  it('renders the reel stage with two silent, unloaded video slots, the overlays and the toggle', () => {
    const stage = left.slice(left.indexOf('<div class="dl-stage'), left.indexOf('<h2'));
    expect(stage).toMatch(/^<div class="dl-stage relative isolate h-\[190px\] overflow-hidden rounded-xl sm:h-\[225px\] lg:h-\[236px\]">/);
    const videos = stage.match(/<video[^>]*>/g) ?? [];
    expect(videos).toHaveLength(2);
    for (const v of videos) {
      expect(v).toContain('class="dl-clip absolute inset-0 size-full object-cover"');
      expect(v).toContain('preload="none"');
      expect(v).toContain('playsInline=""');
      expect(v).toContain('tabindex="-1"');
      expect(v).not.toMatch(/\ssrc=|autoplay|controls|loop/i); // sources attach only near the viewport
    }
    expect(videos[0]).toContain('data-front=""');
    expect(videos[1]).not.toContain('data-front');
    expect(stage).toContain('<div aria-hidden="true" class="absolute inset-0"><video');
    expect(stage).toContain('<span class="dl-shade absolute inset-0"></span>');
    expect(stage).toMatch(/<span aria-hidden="true" class="dl-smoke absolute top-3 left-3 [^"]*"><span class="size-2 shrink-0 rounded-full bg-teal-300 ring-2 ring-brand-teal\/40"><\/span>Format checked before filing<\/span>/);
    expect(stage.match(/data-on=""/g)).toHaveLength(1);
    expect(stage.match(/class="h-1 w-6 rounded-full /g)).toHaveLength(DOCUMENT_REEL.length);
    expect(stage).toMatch(/<button type="button" class="dl-smoke inline-flex size-11 [^"]*" aria-label="Pause document preparation video" aria-pressed="false" title="Pause document preparation video">/);
    expect(stage).toContain('data-clip="1"');
  });

  it('plays the three local clips in order, served as-is from public/video', () => {
    expect(DOCUMENT_REEL).toEqual(['/video/vv1.mp4', '/video/vv2.mp4', '/video/vv3.mp4']);
    for (const clip of DOCUMENT_REEL) {
      const file = join(process.cwd(), 'public', clip);
      expect(existsSync(file), clip).toBe(true);
      expect(readFileSync(file).length, clip).toBeLessThan(300 * 1024);
    }
  });

  it('keeps the cards on the server: the reel island is the only client module and lives on the home page only', () => {
    expect(read('src/components/home/library-hub.tsx')).not.toContain('"use client"');
    const player = read('src/components/home/document-reel-player.tsx');
    expect(player.startsWith('"use client";')).toBe(true);
    expect(player).toContain('new IntersectionObserver(');
    expect(player).toContain('{ rootMargin: "250px 0px" }');
    expect(player).toContain('matchMedia(REDUCE)');
    expect(player).toContain('const REDUCE = "(prefers-reduced-motion: reduce)";');
    expect(player).toContain('const FADE = 0.45;');
    expect(player).not.toMatch(/requestAnimationFrame|addEventListener\("scroll"|\bloop\b=|autoPlay/);
    expect(read('src/styles/home.css')).toMatch(/\.dl-clip \{\s*opacity: 0;\s*transition: opacity 450ms ease;\s*\}\s*\.dl-clip\[data-front\] \{\s*opacity: 1;/);
    // Imported by the library hub only, which only the home view renders.
    const users = ['src/views/home.tsx', 'src/components/home/library-hub.tsx'].filter((f) => read(f).includes('document-reel-player'));
    expect(users).toEqual(['src/components/home/library-hub.tsx']);
    expect(read('src/views/home.tsx')).toContain('<LibraryHub ');
  });

  it('shades only the bottom of the stage and keeps the smoky glass legible without blur', () => {
    const css = read('src/styles/home.css');
    expect(css).toContain('linear-gradient(to top, rgb(8 20 34 / 0.62) 0%, rgb(8 20 34 / 0.14) 45%, transparent 100%)');
    expect(css).toMatch(/\.dl-smoke \{\s*border: 1px solid rgb\(255 255 255 \/ 0\.2\);\s*background-color: rgb\(8 20 34 \/ 0\.65\);/);
    expect(css).toMatch(/@media \(hover: none\) \{\s*\.dl-smoke,\s*\.dl-tile \{\s*-webkit-backdrop-filter: none;\s*backdrop-filter: none;/);
  });
});
describe('Home FAQ: light architectural glass (owner 2026-12)', () => {
  const { faq } = home;
  const hours = { label: common.footer.hoursLabel, value: common.footer.hoursValue };
  const section = html(<HomeFaq faq={faq} hours={hours} email={SITE.email.support} />);
  const panels = section.match(/<details[\s\S]*?<\/details>/g) ?? [];
  const rail = section.slice(section.lastIndexOf('<div', section.indexOf('scroll-reveal min-w-0 lg:sticky')), section.indexOf('<details'));
  const words = text(section);
  const css = read('src/styles/home.css').replace(/\/\*[\s\S]*?\*\//g, '');
  const faqCss = css.slice(css.indexOf('.faq-fade-b {'));

  it('continues the light canvas: 48 px grid faded at the bottom, both washes, hairlines at both seams', () => {
    expect(section).toMatch(/^<section aria-labelledby="home-faq" class="relative isolate z-1 overflow-x-clip bg-canvas-light py-20 sm:py-24 lg:py-28">/);
    expect(section).toContain('<div aria-hidden="true" class="faq-fade-b pointer-events-none absolute inset-0 -z-10 bg-grid-architectural"></div>');
    expect(section).toContain('<div aria-hidden="true" class="aud-washes seam-fade-y pointer-events-none absolute inset-0 -z-10"></div>');
    expect(section).toContain('<div aria-hidden="true" class="faq-ember pointer-events-none absolute inset-x-0 top-0 -z-10 h-44"></div>');
    expect(section).toContain('<span aria-hidden="true" class="faq-divider pointer-events-none absolute inset-x-0 top-0 mx-auto h-px max-w-5xl"></span>');
    expect(section).toContain('<span aria-hidden="true" class="faq-specular pointer-events-none absolute inset-x-0 -bottom-px mx-auto h-px max-w-5xl"></span>');
    expect(faqCss).toMatch(/\.faq-fade-b \{\s*mask-image: linear-gradient\(#000 calc\(100% - 12rem\), transparent\);/);
    expect(section).toContain(' grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16">');
    // Both columns are ScrollReveal wrappers; the left one is the sticky rail.
    expect(section).toContain('<div data-reveal="fade-up" class="scroll-reveal min-w-0 lg:sticky lg:top-28 lg:col-span-5 lg:self-start">');
    expect(section).toContain('<div data-reveal="fade-up" class="scroll-reveal min-w-0 space-y-4 lg:col-span-7" style="--sr-delay:100ms">');
    expect(read('src/components/home/home-faq.tsx')).not.toContain('"use client"');
  });

  it('keeps every question, answer, support detail and the CTA verbatim', () => {
    expect(faq.items).toHaveLength(6);
    for (const item of faq.items) {
      expect(words, item.question).toContain(esc(item.question));
      expect(words, item.answer).toContain(esc(item.answer));
    }
    expect(hours.value).toBe('Monday to Saturday, 10:00 AM to 9:00 PM IST');
    expect(SITE.email.support).toBe('support@telanganaenotary.com');
    expect(faq.cta).toEqual({ label: 'Start a request', href: '/services' });
    expect(faq.intro).toBe('Still unsure? Write to us, or start a request and we will call you back.');
  });

  it('left rail: crimson-bar eyebrow, H2 with the italic crimson tail, and the frosted concierge card', () => {
    expect(rail).toMatch(/^<div data-reveal="fade-up" class="scroll-reveal min-w-0 lg:sticky[^"]*"><p class="inline-flex items-center gap-2\.5 [^"]*text-brand-navy"><span aria-hidden="true" class="block h-3\.5 w-0\.5 shrink-0 bg-brand-crimson"><\/span>Answers &amp; support<\/p>/);
    expect(rail).toContain('<h2 id="home-faq" class="text-h2 font-medium mt-5 text-balance text-brand-navy">Common <em class="text-brand-crimson italic">questions.</em></h2>');
    expect(rail).toContain(`<p class="mt-5 max-w-[54ch] leading-relaxed text-pretty text-brand-navy-muted">${faq.intro}</p>`);
    expect(rail).toContain('<div data-accent="crimson" class="glass-card-light mt-10 rounded-3xl p-6 sm:p-7 lg:p-8">');
    expect(rail).toMatch(/<dd class="mt-1 font-semibold text-brand-navy tabular-nums">Monday to Saturday, 10:00 AM to 9:00 PM IST<\/dd>/);
    expect(rail).toMatch(/<a href="mailto:support@telanganaenotary\.com" class="[^"]*text-brand-teal-dark [^"]*hover:text-brand-teal-deep[^"]*">support@telanganaenotary\.com<\/a>/);
    // The CTA is the design-system primary button (teal-dark, teal-deep hover, action glow).
    expect(rail).toContain(`<a href="/services" class="${buttonPrimary} group w-full">Start a request<svg`);
    expect(buttonPrimary).toMatch(/bg-brand-teal-dark .*shadow-action-glow hover:bg-brand-teal-deep/);
    // Navy glyphs in neutral slate squares; no mint icon tiles or circles left in the section.
    expect(rail.match(/<span aria-hidden="true" class="dl-icon absolute top-0 left-0 flex size-11 /g)).toHaveLength(2);
    expect(section).not.toMatch(/bg-teal-50|ring-teal-700\/15|bg-surface-alt|text-teal-700/);
  });

  it('renders six closed native disclosure panels with a decorative index and orb', () => {
    expect(panels).toHaveLength(6);
    panels.forEach((panel, i) => {
      expect(panel).toMatch(/^<details class="faq-item glass-card-light rounded-2xl">/);
      expect(panel).not.toMatch(/^<details[^>]*\sopen/);
      const index = String(i + 1).padStart(2, '0');
      expect(panel).toContain(`<span aria-hidden="true" class="faq-index font-mono text-small tabular-nums">${index}</span>`);
      expect(panel).toMatch(/<summary class="grid min-h-16 cursor-pointer list-none grid-cols-\[1\.5rem_minmax\(0,1fr\)_2\.25rem\] [^"]*\[&amp;::-webkit-details-marker\]:hidden">/);
      expect(panel).toContain(`<span class="leading-snug font-semibold text-pretty text-brand-navy">${esc(faq.items[i]?.question ?? '')}</span>`);
      expect(panel).toContain('<span aria-hidden="true" class="dl-orb flex size-9 items-center justify-center rounded-full"><svg');
      expect(panel).toMatch(/<div class="px-6 pb-6 sm:pl-16 lg:px-7 lg:pb-7 lg:pl-\[4\.25rem\]"><p class="max-w-prose border-t border-navy-900\/8 pt-5 leading-relaxed text-pretty text-brand-navy-muted">/);
    });
  });

  it('styles the open state from [open]: crimson edge and index, teal orb turned 180deg', () => {
    expect(faqCss).toMatch(/\.faq-item\[open\] \{\s*box-shadow:\s*inset 2px 0 0 var\(--color-brand-crimson\),/);
    expect(faqCss).toMatch(/\.faq-index \{\s*color: var\(--color-border-control\);/);
    expect(faqCss).toMatch(/\.faq-item\[open\] \.faq-index \{\s*color: var\(--color-brand-crimson\);/);
    expect(faqCss).toMatch(/\.faq-item\[open\] \.dl-orb \{\s*border-color: var\(--color-brand-teal-dark\);\s*background-color: var\(--color-brand-teal-dark\);\s*color: var\(--color-white\);\s*rotate: 180deg;/);
  });

  it('moves only when motion is allowed, and never transitions box-shadow', () => {
    const [before] = faqCss.split('@media (prefers-reduced-motion: no-preference)');
    expect(before).not.toMatch(/\btransition\b|\banimation\b/);
    expect(faqCss).not.toMatch(/transition:[^;]*box-shadow/);
    expect(faqCss).toMatch(/@media \(prefers-reduced-motion: no-preference\) \{[^@]*@media \(hover: hover\) \{\s*\.faq-item:hover \{\s*translate: 0 -2px;/);
    // The FAQ rules sit after the first no-preference block, so the hero gating above is untouched.
    expect(css.indexOf('.faq-fade-b {')).toBeGreaterThan(css.indexOf('@media (prefers-reduced-motion: no-preference)'));
  });
});