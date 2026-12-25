import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { DeskScene, FormatLibraryScene, MeridianScene } from '@/components/home/editorial-scenes';
import { HomeHero, splitTitle } from '@/components/home/hero';
import { HERO_VIDEO, HeroGlassStage, stepLines } from '@/components/home/hero-glass-stage';
import { HomeIcon } from '@/components/home/home-icons';
import { MediaFrame } from '@/components/home/media-frame';
import { ProcessFlow } from '@/components/home/process-flow';
import { ServiceIcon } from '@/components/services/service-icon';
import { CrimsonStamp } from '@/components/ui/crimson-stamp';
import { home } from '@/content/en/home';
import { ALL_CATALOGUE_ITEMS } from '@/data/catalogue';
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
    expect(hero.secondaryCta).toEqual({ label: 'Browse 650+ Documents', href: '/documents' });
    expect(hero.notarisationNote).toBe('Any notarisation is done in person before a Notary.');
    expect(hero.assurances).toEqual([
      { icon: 'callback', label: 'Phone & WhatsApp\nCall-Back' },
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

  it('keeps the "650+" document count true: the catalogue holds at least 650 titles', () => {
    expect(hero.secondaryCta.label).toMatch(/\b650\+/);
    expect(ALL_CATALOGUE_ITEMS.length).toBeGreaterThanOrEqual(650);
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
    expect(out).toMatch(/^(?:<link [^>]*\/>)?<section aria-labelledby="home-hero" data-surface="dark" class="hero hg-bg relative isolate -mt-16 overflow-clip border-b border-white\/10 lg:-mt-\[72px\]">/);
    expect(out).toMatch(/<div class="hg-copy lg:col-span-6">/);
    expect(out).toMatch(/<div class="lg:col-span-6"><div class="hg-stage">/);
    // Copy first in DOM order, so the actions come before the art for keyboard and screen readers.
    expect(out.indexOf('class="hg-copy ')).toBeLessThan(out.indexOf('class="hg-stage'));
  });

  it('renders one H1: white, with the highlight phrase in deep crimson italic, then the Brand Crimson underline', () => {
    expect(out.match(/<h1[ >]/g)).toHaveLength(1);
    const [before, highlight, after] = splitTitle(hero.title, hero.titleHighlight);
    expect(`${before}${highlight}${after}`).toBe(hero.title);
    expect(out).toMatch(/<h1 id="home-hero" class="mt-6 [^"]*lg:text-\[calc\([^"]*leading-\[1\.06\] font-medium tracking-\[-0\.025em\] text-white">/);
    // A plain inline <em> (not inline-block, not positioned): the phrase stays in the H1's own text
    // block, so the whole H1 is one LCP candidate.
    expect(out).toContain(`<em class="pr-[0.08em] whitespace-nowrap text-seal-bright italic">${esc(hero.titleHighlight)}</em>`);
    expect(out).not.toMatch(/<em [^>]*class="[^"]*\b(?:relative|inline-block)\b/);
    // The brushstroke is a normal-flow block BETWEEN the H1 and the lead, never inside the H1 and
    // never absolutely positioned (Firefox once dropped an abspos stroke onto the lead).
    expect(out).toMatch(/<\/h1><svg width="320" height="14" viewBox="0 0 320 14" preserveAspectRatio="none" aria-hidden="true" focusable="false" class="hg-underline pointer-events-none"><path d="[^"]+" fill="none" stroke="#b91c1c"[^>]*pathLength="1"><\/path><\/svg><p class="max-w-xl /);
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
    expect(copy).toMatch(new RegExp(`<p class="inline-flex [^"]*rounded-lg border border-seal bg-seal/70 px-4 py-1\\.5 text-\\[11px\\] [^"]*font-semibold [^"]*text-white uppercase[^"]*min-\\[25rem\\]:tracking-\\[0\\.12em\\][^"]*"><svg viewBox="0 0 12 12" aria-hidden="true" focusable="false" class="size-3 shrink-0 fill-white"><path [^>]*></path></svg>${esc(hero.eyebrow)}</p>`));
    expect(copy).toContain(`<p class="max-w-xl text-base leading-relaxed text-navy-100/90 sm:text-lg">${esc(hero.subline)}</p>`);
    expect(copy).toMatch(new RegExp(`<a href="${hero.primaryCta.href}" class="[^"]*min-h-12[^"]*rounded-xl[^"]*bg-teal-700 text-white shadow-\\[0_0_28px_rgb\\(13_148_136/0\\.45\\)\\] hover:bg-teal-800[^"]*">${esc(hero.primaryCta.label)}<svg`));
    expect(copy).toMatch(new RegExp(`<a href="${hero.secondaryCta.href}" class="[^"]*min-h-12[^"]*rounded-xl[^"]*border border-white/25 bg-white/\\[0\\.06\\] text-white backdrop-blur-md hover:bg-white/\\[0\\.12\\]">${esc(hero.secondaryCta.label).replace(/[+]/g, '\\+')}</a>`));
    expect(copy.match(/bg-teal-700/g)).toHaveLength(1);
    // docs/05: the in-person note sits right under the actions, with an info icon.
    const note = copy.indexOf(`<span>${esc(hero.notarisationNote)}</span>`);
    expect(note).toBeGreaterThan(copy.indexOf(`href="${hero.secondaryCta.href}"`));
    expect(copy).toMatch(/<p class="mt-3 flex items-start gap-2 text-xs leading-normal text-navy-100\/75[^"]*"><svg [^>]*aria-hidden="true"/);
  });

  it('lists the three assurances in a horizontal glass dock: icon tile left, two-line label right', () => {
    const dock = /<ul class="hg-dock duo-on-dark [^"]*">([\s\S]*?)<\/ul>/.exec(copy);
    expect(dock?.[0]).toMatch(/class="hg-dock duo-on-dark mt-8 flex flex-col gap-3 rounded-xl border border-white\/15 bg-white\/\[0\.05\] px-4 py-3 backdrop-blur-md sm:flex-row sm:items-center sm:gap-0 sm:divide-x sm:divide-white\/12"/);
    const items = dock?.[1]?.match(/<li [\s\S]*?<\/li>/g) ?? [];
    expect(items).toHaveLength(3);
    for (const [i, item] of hero.assurances.entries()) {
      expect(item.label.split('\n')).toHaveLength(2);
      const li = items[i] ?? '';
      // Icon first, then the label set with `whitespace-pre` (exactly the two authored lines).
      expect(li.indexOf(`data-icon="${item.icon}"`)).toBeGreaterThan(0);
      expect(li.indexOf(`data-icon="${item.icon}"`)).toBeLessThan(li.indexOf(esc(item.label)));
      expect(li).toMatch(/class="[^"]*whitespace-pre text-white[^"]*">/);
    }
  });

  it('keeps the copy column free of motion hooks and inline styles (the H1 stays static LCP text)', () => {
    const classes = [...copy.matchAll(/class="([^"]*)"/g)].map((m) => m[1]).join(' ');
    expect(classes).not.toMatch(/\b(?:reveal|reveal-stagger|hg-tray|hg-card|hg-stamp|hg-rise)\b/);
    expect(copy).not.toMatch(/style="/);
    expect(copy).not.toMatch(/<img/);
  });

  it('uses only Brand Crimson: #DC2626 text for the H1 phrase, #B91C1C artwork, never coral, never on a control', () => {
    for (const tag of out.match(/<(?:a|button)\b[^>]*>/g) ?? []) expect(tag).not.toMatch(/\b(?:bg|text|border)-seal/);
    // Crimson text: only the H1 phrase.
    const crimsonText = [...out.matchAll(/<(\w+) [^>]*class="[^"]*\btext-seal-bright\b[^"]*"[^>]*>([\s\S]*?)<\/\1>/g)].map((m) => (m[2] ?? '').replace(/<svg[\s\S]*?<\/svg>/g, ''));
    expect(crimsonText).toEqual([hero.titleHighlight]);
    expect(out).not.toMatch(/\btext-seal(?!-bright)\b/);
    // No coral or salmon anywhere in the hero, its styles or the tokens.
    for (const source of [out, read('src/styles/home.css'), read('src/app/(site)/globals.css'), read('src/components/home/hero.tsx'), read('src/components/home/hero-glass-stage.tsx')]) {
      expect(source).not.toMatch(/f87171|248 113 113|seal-light/i);
    }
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
    const foot = stage.slice(stage.lastIndexOf('<div class="hg-foot flex items-center justify-end gap-3">'));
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
    html(<MeridianScene {...home.audiences.nri.sceneLabels} />),
    html(<FormatLibraryScene labels={home.library.kinds.map((k) => k.label)} />),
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
    for (const sel of ['.hg-underline path', '.hg-card', '.hg-wire-fill', '.hg-node::after']) {
      expect(load, sel).toMatch(new RegExp(`\\n  ${sel.replace(/[.]/g, '\\.')} \\{\\s*animation:`));
    }
    expect(block.slice(supports)).not.toMatch(/\.hg-/);
  });

  it('plays the load sequence on the A11 timeline (0-1.2 s)', () => {
    const rule = (sel: string) => new RegExp(`\\n  ${sel.replace(/[.()]/g, '\\$&')} \\{\\s*([^}]*)\\}`).exec(block)?.[1] ?? '';
    expect(rule('.hg-underline path')).toMatch(/animation: ink-in 700ms var\(--ease-out\) 80ms backwards;/);
    expect(rule('.hg-card')).toMatch(/animation: hg-rise 600ms var\(--ease-out\) 400ms backwards;/);
    expect(rule('.hg-pos-stamp.hg-card')).toMatch(/animation-delay: 480ms;/);
    expect(rule('.hg-pos-nri.hg-card')).toMatch(/animation-delay: 560ms;/);
    // The wire draws left to right (550-1150 ms) and lights nodes 1 -> 4 as it reaches them.
    expect(rule('.hg-wire-fill')).toMatch(/animation: hg-wire 600ms linear 550ms backwards;/);
    expect(rule('.hg-node::after')).toMatch(/animation: hg-node 320ms var\(--ease-spring\) 550ms backwards;/);
    expect(rule('.hg-step:nth-child(2) .hg-node::after')).toMatch(/animation-delay: 750ms;/);
    expect(rule('.hg-step:nth-child(3) .hg-node::after')).toMatch(/animation-delay: 950ms;/);
    expect(rule('.hg-step:nth-child(4) .hg-node::after')).toMatch(/animation-delay: 1150ms;/);
    expect(kf('hg-wire')).toMatch(/from \{\s*transform: scaleX\(0\);\s*\}/);
    // The H1 text never animates, and the video is never faded or moved by CSS.
    expect(css).not.toMatch(/(?:#home-hero|\.hero h1|\.hg-copy|\.hg-video)[^{]*\{[^}]*animation/);
  });

  it('has no CSS loop left in the hero: only the NRI scene loops (the video loops on its own)', () => {
    expect(block.match(/\binfinite;/g)).toHaveLength(4);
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
    expect(print).toMatch(/\.hg-stage \*,\s*\.hg-node::after,\s*\.hg-underline path \{\s*animation: none !important;/);
    expect(print).toMatch(/\.j-ink,\s*\.hg-underline path \{\s*stroke-dashoffset: 0;/);
  });

  it('keeps content-visibility off the sticky sections', () => {
    const view = read('src/views/home.tsx');
    const services = view.slice(view.indexOf('aria-labelledby="home-services"'));
    expect(services.slice(0, services.indexOf('>'))).not.toContain('home-cv');
    expect(read('src/components/home/home-faq.tsx')).not.toContain('home-cv');
  });
});
