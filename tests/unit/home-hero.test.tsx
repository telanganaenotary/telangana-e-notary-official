import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { DeskScene, FormatLibraryScene, MeridianScene } from '@/components/home/editorial-scenes';
import { HomeHero, splitTitle } from '@/components/home/hero';
import { HeroSheet } from '@/components/home/hero-sheet';
import { HomeIcon } from '@/components/home/home-icons';
import { MediaFrame } from '@/components/home/media-frame';
import { ProcessFlow } from '@/components/home/process-flow';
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

describe('home hero, "one line, one object, one action" (docs/plans/HOME-REDESIGN-2026-12.md)', () => {
  it('renders one H1 with the teal highlight phrase and a decorative signature stroke', () => {
    expect(out.match(/<h1[ >]/g)).toHaveLength(1);
    expect(hero.title).toContain(hero.titleHighlight);
    const [before, highlight, after] = splitTitle(hero.title, hero.titleHighlight);
    expect(`${before}${highlight}${after}`).toBe(hero.title);
    // Fraunces 500 at the fitted display size, tight tracking.
    expect(out).toMatch(/<h1 id="home-hero" class="mt-5 [^"]*lg:text-\[clamp\(3\.5rem,[^"]*leading-\[1\.02\] font-medium tracking-\[-0\.02em\] text-navy-900[^"]*">/);
    expect(out).toMatch(new RegExp(`<span class="relative inline-block whitespace-nowrap text-teal-700">${esc(hero.titleHighlight)}<svg [^>]*aria-hidden="true"[^>]*class="hero-sign `));
    // The H1's accessible text is exactly the title (the stroke has no text).
    const h1 = /<h1[^>]*>([\s\S]*?)<\/h1>/.exec(out)?.[1] ?? '';
    expect(h1.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, '')).toBe(esc(hero.title).replace(/&#x27;/g, "'"));
  });

  it('uses the client-confirmed H1 in sentence case, with the dash and the teal phrase held in place', () => {
    // Client-confirmed H1 (docs/11 Amendment A9). U+00A0 before the en dash keeps it off the start
    // of a line; `whitespace-nowrap` keeps "at your doorstep." on one line.
    expect(hero.title).toBe('Telangana legal paperwork\u00a0\u2013 at your doorstep.');
    expect(hero.titleHighlight).toBe('at your doorstep.');
    expect(hero.title).toContain(`\u00a0\u2013 ${hero.titleHighlight}`);
    expect(JSON.stringify(hero)).not.toMatch(/remotely/i);
  });

  it('falls back to the plain title when the highlight is missing', () => {
    expect(splitTitle('Plain title', 'absent')).toEqual(['Plain title', '', '']);
    expect(splitTitle('Plain title', '')).toEqual(['Plain title', '', '']);
  });

  it('keeps the first screen to five items: eyebrow, H1, lead, one button plus a text link, the note', () => {
    const first = out.slice(0, out.indexOf('</div></div></div>') + 1);
    expect(first).toMatch(new RegExp(`<p class="text-xs font-semibold tracking-widest uppercase[^"]*text-teal-700">${esc(hero.eyebrow)}</p>`));
    expect(first).toContain(`<p class="max-w-[34rem] text-body text-text-secondary sm:text-body-lg lg:col-span-6">${esc(hero.subline)}</p>`);
    expect(hero.subline.split(/(?<=\.)\s+/)).toHaveLength(1);
    // One filled button; "Browse documents" is a quieter underlined text link, both 48 px tall.
    expect(first).toMatch(new RegExp(`<a href="${hero.primaryCta.href}" class="[^"]*min-h-12[^"]*bg-teal-700[^"]*btn-ink[^"]*">${esc(hero.primaryCta.label)}<svg`));
    expect(first).toMatch(new RegExp(`<a href="${hero.secondaryCta.href}" class="[^"]*min-h-12[^"]*underline[^"]*">${esc(hero.secondaryCta.label)}</a>`));
    expect(first.match(/bg-teal-700/g)).toHaveLength(1);
    expect(first).not.toMatch(/btn-draw|rounded-xl border/);
    // docs/05: the in-person note sits right under the actions.
    const note = first.indexOf(`<span class="text-balance">${esc(hero.notarisationNote)}</span>`);
    expect(note).toBeGreaterThan(first.indexOf(`href="${hero.secondaryCta.href}"`));
    expect(first).toMatch(/<p class="flex items-start gap-2 text-body text-text-secondary"><svg [^>]*aria-hidden="true"/);
    // Nothing else on the first screen: no assurances, facts, art or lifecycle note.
    expect(first).not.toMatch(/trust-item|hero-stage|facts-band|doc-|<img/);
    // Four text sizes: 12 px caps label, the display H1, the 18 px lead, 16 px UI text.
    const sizes = new Set([...first.matchAll(/\btext-(body-lg|body|xs|small|h[1-3]|display)\b/g)].map((m) => m[1]));
    expect([...sizes].sort()).toEqual(['body', 'body-lg', 'xs']);
  });

  it('is one full-width column (no split layout, no pleading margin)', () => {
    const first = out.slice(0, out.indexOf('</div></div></div>') + 1);
    expect(out).toMatch(/^<section aria-labelledby="home-hero" class="hero overflow-clip bg-white">/);
    expect(first).not.toMatch(/pleading-margin|hero-bleed|lg:grid-cols-\[minmax\(28rem,6fr\)_6fr\]|hero-copy/);
    expect(out).toMatch(/<div class="mx-auto w-full max-w-\[1200px\] px-4 md:px-6 hero-first flex flex-col /);
  });

  it('crimson stays on the sheet artwork and never colours text (docs/11 D6)', () => {
    expect(out).not.toMatch(/\b(?:bg|text|border|fill|stroke)-seal\b/);
    const sheet = out.slice(out.indexOf('class="hero-sheet '));
    expect(sheet).toMatch(/\b(?:fill|stroke|bg|border)-crimson-700\b/);
    expect(out.slice(0, out.indexOf('class="hero-sheet '))).not.toMatch(/crimson/);
    // Text utilities never use crimson. The guilloche band's mask takes its colour from
    // `currentColor` (artwork, not text), and the stamp's SVG text is a fill.
    expect(out.replace(/class="doc-band [^"]*"/g, '')).not.toMatch(/\btext-crimson-/);
  });

  it('shows the three assurances with dual-tone icons', () => {
    expect(hero.assurances).toHaveLength(3);
    for (const item of hero.assurances) {
      expect(out).toContain(esc(item.label));
      expect(out).toContain(`data-icon="${item.icon}"`);
    }
    // "call-back" never breaks across lines: a non-breaking hyphen in the copy.
    expect(hero.assurances[0]?.label).toContain('call\u2011back');
  });

  it('backs the doorstep promise with how delivery works (delivery only, hard copy within India)', () => {
    // docs/11 A9: the lead and one assurance name the carrier and the extra charge.
    expect(hero.subline).toMatch(/Speed Post or courier/);
    // The client removed the "price confirmed before you pay" ending (docs/11 A9).
    expect(hero.subline).toMatch(/Speed Post or courier\.$/);
    expect(hero.subline).not.toMatch(/price confirmed/i);
    const delivery = hero.assurances.find((item) => item.icon === 'delivery');
    expect(delivery?.label).toMatch(/charged extra/);
    // "How it works" no longer repeats the H1.
    expect(home.howItWorks.heading).not.toMatch(/doorstep/i);
    // Hard copies go to an address in India; nothing promises delivery abroad.
    expect(home.audiences.nri.points.some((p) => /in India/.test(p))).toBe(true);
    const copy = JSON.stringify([hero, home.audiences.nri]);
    expect(copy).not.toMatch(/international courier|delivered abroad|worldwide delivery|deliver(?:y|ed)? overseas/i);
    // Notarisation is never offered at the doorstep.
    expect(copy).not.toMatch(/(?:home|doorstep) (?:visit|notari)/i);
  });

  it('keeps the first screen free of motion classes and inline styles (LCP stays static text)', () => {
    const first = out.slice(0, out.indexOf('</div></div></div>') + 1);
    expect(first).toContain('<h1');
    const classes = [...first.matchAll(/class="([^"]*)"/g)].map((m) => m[1]).join(' ');
    expect(classes).not.toMatch(/\b(?:reveal|reveal-stagger|doc-line|doc-sign|doc-tick|doc-sheet|doc-stamp|stamp)\b/);
    expect(first).not.toMatch(/style="/);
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
});

// Content guard for the whole redesign (Hard requirement 1): every visible hero string still
// renders on the home page, whatever the composition.
describe('hero content guard (docs/plans/HOME-REDESIGN-2026-12.md)', () => {
  const text = out.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  const { lifecycle } = hero;
  const first = DENOMINATIONS[0];
  const last = DENOMINATIONS.at(-1) ?? first;
  const strings = [
    hero.eyebrow,
    hero.subline,
    hero.notarisationNote,
    hero.primaryCta.label,
    hero.secondaryCta.label,
    ...hero.assurances.map((a) => a.label),
    lifecycle.label,
    lifecycle.caption,
    ...lifecycle.steps,
    lifecycle.art.refChip,
    lifecycle.facts.stampPaper.label,
    lifecycle.facts.stampPaper.unit,
    lifecycle.facts.stampPaper.note,
    `${first.label}\u2013${last.label}`,
    lifecycle.facts.nriDesk.label,
    ...lifecycle.facts.nriDesk.countries,
    lifecycle.facts.nriDesk.link.label,
  ];

  it.each(strings)('renders "%s"', (s) => {
    expect(text).toContain(esc(s));
  });

  it('renders the title and keeps both hero links', () => {
    for (const part of splitTitle(hero.title, hero.titleHighlight).filter(Boolean)) expect(out).toContain(esc(part));
    expect(out).toContain(`href="${hero.primaryCta.href}"`);
    expect(out).toContain(`href="${hero.secondaryCta.href}"`);
    expect(out).toContain(`href="${lifecycle.facts.nriDesk.link.href}"`);
  });

  it('keeps the decorative art words in use', () => {
    const { art } = lifecycle;
    for (const word of [art.sheetTitle, art.affidavitTitle, art.stampText, art.stampPaper.band, art.stampPaper.words, ...art.deskStamp]) {
      expect(out).toContain(esc(word));
    }
  });
});

describe('hero sheet, the one object (docs/plans/HOME-REDESIGN-2026-12.md, Task 5)', () => {
  const sheet = html(<HeroSheet hero={hero} />);
  const at = (s: string) => sheet.indexOf(s);

  it('carries the four content blocks as real HTML in DOM order', () => {
    const order = ['class="sheet-denomination ', 'class="sheet-clauses ', 'class="sheet-airmail ', 'class="sheet-register '];
    const positions = order.map(at);
    expect(positions.every((p) => p > 0)).toBe(true);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
    // Clauses: the three assurances as an ordered list; the register: the 4 steps, labelled by its caption.
    const clauses = sheet.slice(at('class="sheet-clauses '), at('class="sheet-airmail '));
    expect(clauses.match(/<li /g)).toHaveLength(3);
    expect(sheet).toContain('<ol aria-labelledby="hero-register-caption"');
    const register = sheet.slice(at('class="sheet-register '));
    const steps = hero.lifecycle.steps.map((s) => register.indexOf(esc(s)));
    expect(steps.every((p) => p > 0)).toBe(true);
    expect([...steps].sort((a, b) => a - b)).toEqual(steps);
    expect(register.match(/class="reg-tick /g)).toHaveLength(4);
    // The denomination box is a definition list with the range from the stamp data.
    expect(sheet).toMatch(/<dl class="sheet-denomination [^"]*"><dt /);
  });

  it('keeps every SVG and every art word decorative', () => {
    for (const tag of sheet.match(/<svg[^>]*>/g) ?? []) expect(tag).toContain('aria-hidden="true"');
    const { art } = hero.lifecycle;
    const band = /<div aria-hidden="true" class="sheet-band [^"]*">([\s\S]*?)<\/div>/.exec(sheet)?.[1] ?? '';
    for (const word of [art.stampPaper.band, art.stampPaper.words, ...art.deskStamp]) expect(band, word).toContain(esc(word));
    expect(sheet).toMatch(new RegExp(`<p aria-hidden="true" class="[^"]*">${esc(art.sheetTitle)}</p>`));
    expect(sheet).toMatch(new RegExp(`<div aria-hidden="true" class="sheet-back [^"]*"><span [^>]*>${esc(art.affidavitTitle)}</span></div>`));
    expect(sheet).toMatch(/<div aria-hidden="true" class="sheet-signoff relative flex [^"]*"><svg[\s\S]*class="sheet-stamp /);
    // The reference chip is decorative too (the format, not a number).
    for (const m of sheet.matchAll(new RegExp(`<p ([^>]*)>${esc(art.refChip)}</p>`, 'g'))) expect(m[1]).toContain('aria-hidden="true"');
  });

  it('follows D8: no emblem, state words, script, serials or codes; SVG art within 10 KB', () => {
    expect(sheet).not.toMatch(/emblem|ashoka|lion|\bindia\b|bharat|government|revenue|serial|hologram|barcode|\bqr\b|e-stamp/i);
    expect(sheet).not.toMatch(/[\u0900-\u097F\u0C00-\u0C7F]/);
    expect(sheet).not.toMatch(/<img|<image|\/_next\/image/);
    const svgBytes = (sheet.match(/<svg[\s\S]*?<\/svg>/g) ?? []).reduce((n, s) => n + Buffer.byteLength(s), 0);
    expect(svgBytes).toBeGreaterThan(0);
    expect(svgBytes).toBeLessThanOrEqual(10 * 1024);
    expect(['DRAFT PREPARED', 'READY FOR NOTARY']).toContain(hero.lifecycle.art.stampText);
  });

  it('shows the reference chip as the placeholder format only', () => {
    expect(hero.lifecycle.art.refChip).toBe('Ref \u00b7 TEN-YYMMDD-XXXXX');
    expect(sheet).toContain(esc(hero.lifecycle.art.refChip));
  });

  it('renders the control slot inside the register header', () => {
    const withControl = html(<HeroSheet hero={hero} control={<button type="button">x</button>} />);
    const register = withControl.slice(withControl.indexOf('class="sheet-register '));
    expect(register.indexOf('<button type="button">x</button>')).toBeLessThan(register.indexOf('<ol '));
  });

  it('keeps the sheet unchanged', () => {
    expect(sheet).toMatchSnapshot();
  });

  it('clips the paper without making it a scroll container, so its view timelines track the page', () => {
    // `overflow: hidden` makes a scroll container; a view timeline inside it would never move.
    expect(sheet).toMatch(/<div class="sheet-paper relative overflow-clip /);
    expect(sheet).not.toMatch(/class="sheet-paper [^"]*overflow-hidden/);
    // The motion hooks Task 6 animates are all in the markup.
    for (const hook of ['sheet-back', 'sheet-signoff', 'sheet-sign', 'sheet-stamp', 'sheet-press', 'sheet-ripple', 'sheet-register', 'reg-step', 'reg-tick']) {
      expect(sheet, hook).toMatch(new RegExp(`class="${hook}[ "]`));
    }
  });
});

describe('hero stage control (docs/11 D7; docs/plans/HOME-REDESIGN-2026-12.md, Task 6)', () => {
  const source = read('src/components/home/hero-stage.tsx');

  it('puts one Pause/Play toggle in the register header of the hero stage', () => {
    expect(out).toMatch(/<div class="hero-stage sheet-track [^"]*"><div class="hero-sheet /);
    const register = out.slice(out.indexOf('class="sheet-register '));
    const toggle = /<button type="button" class="hero-toggle [^"]*size-11[^"]*" aria-label="([^"]+)" aria-pressed="false" title="([^"]+)">/.exec(register);
    expect(toggle?.[1]).toBe(hero.lifecycle.motion.pause);
    expect(toggle?.[2]).toBe(hero.lifecycle.motion.pause);
    expect(register.indexOf('class="hero-toggle ')).toBeLessThan(register.indexOf('<ol '));
    expect(out.match(/class="hero-toggle /g)).toHaveLength(1);
  });

  it('is a small client island: live only without reduced motion, paused off screen and in hidden tabs', () => {
    expect(source.startsWith('"use client";')).toBe(true);
    expect(source).toContain('closest<HTMLElement>(".hero-stage")');
    expect(source).toContain('"(prefers-reduced-motion: reduce)"');
    expect(source).toMatch(/flag\(el, "live", !reduce\.matches\)/);
    expect(source).toMatch(/flag\(el, "off", document\.hidden \|\| !visible\)/);
    expect(source).toContain('new IntersectionObserver');
    expect(source).toContain('"visibilitychange"');
    expect(source).toMatch(/flag\(el, "paused", !paused\)/);
    // The old intro hold, restart and tap-to-replay logic is gone.
    expect(source).not.toMatch(/dataset\.(?:hold|reset|tap)|"hold"|offsetWidth|addEventListener\("click"/);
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

  it('draws only generic SVG art; the one raster is the stamp-paper sample image', () => {
    // The back sheet is the owner's sample image; every other sheet stays generic SVG.
    expect(art.match(/<img /g)).toHaveLength(1);
    expect(art).not.toMatch(/<image|qr|barcode/i);
    const svgArt = art.replace(/<img [^>]*>/, '');
    const texts = [...svgArt.matchAll(/<(?:text|tspan)[^>]*>([^<]*)</g)].map((m) => m[1]).filter((t) => t?.trim());
    expect(texts.join(' ')).not.toMatch(/\d{2,}|\u20b9/);
    // No emblem, script, state words or certificate features in the drawn sheets (prompt 03 §3).
    expect(svgArt).not.toMatch(/emblem|ashoka|lion|india|bharat|government|revenue|serial|hologram|e-stamp/i);
    expect(svgArt).not.toMatch(/[\u0900-\u097F\u0C00-\u0C7F]/);
    expect(texts.join(' ')).not.toMatch(/official|government|department|notarised|certified|approved|verified/i);
    expect(hero.lifecycle.art.stampText).not.toMatch(/notari|approved|verified|official|certified/i);
    // Two static SVG filters: the ink stamp's bleed and the desk impression's ink bleed.
    expect(art.match(/<filter /g)).toHaveLength(2);
    expect(art).toMatch(/<filter id="hero-doc-stamp-bleed"[^>]*><feTurbulence [^>]*><\/feTurbulence><feDisplacementMap /);
    expect(art).toMatch(/<filter id="desk-ink-bleed"[^>]*><feTurbulence [^>]*><\/feTurbulence><feDisplacementMap /);
    expect(art).not.toMatch(/<animate/);
  });

  it('prints only service words on the desk rubber stamp: no government, department or place name', () => {
    const words = hero.lifecycle.art.deskStamp;
    expect(words.length).toBeGreaterThan(0);
    for (const word of words) expect(art).toContain(esc(word));
    expect(words.join(' ')).not.toMatch(/govern|govt|official|department|telangana|india|state|\d/i);
  });

  it('shows the stamp paper as a plain, decorative local image that fills the sheet', () => {
    const img = /<div class="doc-stamppaper [^"]*">(<img [^>]*>)<\/div>/.exec(doc)?.[1] ?? '';
    expect(img).toMatch(/^<img src="\/stamp-paper-sample\.webp" srcSet="\/stamp-paper-sample-840\.webp 840w, \/stamp-paper-sample\.webp 1686w" sizes="\(min-width: 64rem\) 50vw, [^"]+" width="1686" height="2368" alt="" decoding="async" fetchPriority="low" draggable="false" class="[^"]*h-full w-full object-cover[^"]*"\/?>$/);
    // PAGE_PLAN-09 I2: the phone copy exists and keeps the sheet's proportions.
    expect(existsSync(join(process.cwd(), 'public', 'stamp-paper-sample-840.webp'))).toBe(true);
    expect(existsSync(join(process.cwd(), 'public', 'stamp-paper-sample.webp'))).toBe(true);
    // Close to the sheet's 210 × 297 box, so object-cover crops under 1 %.
    expect(1686 / 2368).toBeCloseTo(210 / 297, 2);
    expect(doc).not.toContain('paper-seal');
    expect(doc).not.toContain('/_next/image');
    expect(out).not.toMatch(/<link rel="preload" as="image"/);
  });
  it('puts the crimson stamp fully inside the agreement, over the signature line', () => {
    const stamp = /<div class="(doc-stamp [^"]*)">/.exec(doc)?.[1] ?? '';
    const pct = (key: string) => Number(new RegExp(`${key}-\\[([\\d.]+)%\\]`).exec(stamp)?.[1] ?? NaN);
    const [top, left, width] = [pct('top'), pct('left'), pct('w')];
    // Width is a share of the sheet's width; the sheet is 210 × 297, so height share = w × 210 / 297.
    const height = (width * 210) / 297;
    for (const scale of [1, 1.15]) {
      const growX = (width * (scale - 1)) / 2;
      const growY = (height * (scale - 1)) / 2;
      expect(left - growX).toBeGreaterThan(0);
      expect(left + width + growX).toBeLessThan(100);
      expect(top - growY).toBeGreaterThan(0);
      expect(top + height + growY).toBeLessThan(100);
    }
    // Over the signature line (y = 258 of 297).
    expect(top).toBeLessThan((258 / 297) * 100);
    expect(top + height).toBeGreaterThan((258 / 297) * 100);
    // Inside the agreement's loop layer, so it moves with the sheet.
    const sheetLayer = doc.slice(doc.indexOf('class="loop-sheet '));
    expect(sheetLayer.indexOf('class="doc-stamp ')).toBeGreaterThan(sheetLayer.indexOf('class="doc-sheet '));
    expect(doc).toMatch(/class="stage-bookmark [^"]*bg-crimson-700"/);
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
    expect(facts).toMatch(/<dl class="grid [^"]*md:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">/);
    expect(facts).toMatch(/class="[^"]*border-t border-navy-900\/10[^"]*md:border-l[^"]*"/);
    // SD-8: decorative serials 01 / 02 and one drawn hairline per fact.
    expect([...facts.matchAll(/<span aria-hidden="true" class="text-small [^"]*text-teal-700[^"]*">(\d\d)<\/span>/g)].map((m) => m[1])).toEqual(['01', '02']);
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

  it('opens the desk panel at the bottom, bleeds it from lg and holds the § 01 numeral and guilloche field', () => {
    const panel = /<div aria-hidden="true" class="(doc-panel [^"]*)"/.exec(doc)?.[1] ?? '';
    expect(panel).toContain('rounded-t-2xl');
    expect(panel).toContain('border-b-0');
    expect(panel).toContain('lg:right-[calc(var(--hero-bleed,0px)*-1)]');
    expect(panel).not.toMatch(/(?:^| )rounded-2xl(?: |$)/);
    expect(doc).toMatch(/<span class="stage-numeral [^"]*text-navy-100[^"]*">§ 01<\/span>/);
    expect(doc).toContain('class="guilloche-field ');
    expect(doc.match(/class="doc-band /g)).toHaveLength(1);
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

  it('keeps the scene (paper stack, stamp, ribbon, clip and note) unchanged', () => {
    // Guard for layout work around the art: the desk panel is excluded on purpose.
    const scene = doc.slice(doc.indexOf('class="doc-stack '));
    expect(scene.length).toBeGreaterThan(1000);
    expect(scene).toMatchSnapshot();
  });

  it('layers the stack: scroll > intro settle > loop > sheets, each on its own element, stamp paper on top', () => {
    const order = [
      'class="doc-stack ', 'class="doc-settle ', 'class="doc-affidavit ', 'class="loop-sheet ', 'class="doc-agreement ', 'class="doc-sheet ',
      'class="doc-stamp ', 'class="loop-ripple ', 'class="stamp-press ', 'class="loop-paper ', 'class="paper-lift ', 'class="doc-stamppaper ',
    ];
    const at = order.map((s) => doc.indexOf(s));
    expect(at.every((i) => i > 0)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
    expect(art).toContain(esc(hero.lifecycle.art.affidavitTitle));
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

describe('home.css gating (docs/11 §4, §5, Amendment A2)', () => {
  const css = read('src/styles/home.css').replace(/\/\*[\s\S]*?\*\//g, '');
  const motion = css.indexOf('@media (prefers-reduced-motion: no-preference)');

  it('is imported by globals.css after motion.css, with the icon colours', () => {
    const globals = read('src/app/(site)/globals.css');
    expect(globals.indexOf('styles/home.css')).toBeGreaterThan(globals.indexOf('styles/motion.css'));
    expect(globals).toContain('styles/duo-icons.css');
    expect(globals).not.toContain('styles/hero.css');
  });

  it('animates only inside no-preference; the How it works desk also needs animation-timeline support', () => {
    expect(motion).toBeGreaterThan(0);
    expect(css.slice(0, motion)).not.toMatch(/\banimation\s*:/);
    const supports = css.indexOf('@supports (animation-timeline: view())');
    expect(supports).toBeGreaterThan(motion);
    expect(css.slice(supports)).toContain('.journey-cord');
    // The hero document plays on load in every browser: its rules sit before the @supports block.
    expect(css.slice(motion, supports)).toMatch(/\.doc-line \{[^}]*animation:/);
  });

  it('uses no CSS filters and animates only compositor properties', () => {
    expect(css).not.toMatch(/filter\s*:/);
    const keyframes = [...css.matchAll(/@keyframes [\w-]+ \{([\s\S]*?)\n\}/g)].map((m) => m[1] ?? '');
    expect(keyframes.length).toBeGreaterThan(0);
    const allowed = ['transform', 'translate', 'rotate', 'scale', 'opacity', 'stroke-dashoffset', 'animation-timing-function'];
    for (const body of keyframes) {
      for (const [, prop] of body.matchAll(/([a-z-]+)\s*:/g)) expect(allowed).toContain(prop);
    }
  });

  it('plays the intro once in story order, ends by 3.2 s, and fills backwards only', () => {
    const block = css.slice(motion);
    const intro = block.slice(0, block.indexOf('.hero-sign path {'));
    expect(intro).not.toMatch(/\binfinite\b|animation-iteration-count/);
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
    expect(css.slice(0, motion)).toMatch(/\.hero-toggle \{\s*visibility: hidden;/);
    expect(css.slice(0, motion)).toMatch(/\.hero-stage\[data-live\] \.hero-toggle \{\s*visibility: visible;/);
  });

  it('runs the stamp re-press loop only while live, with >= 5 s of stillness and no fade (docs/11 D7)', () => {
    const block = css.slice(motion);
    // The owner's dial (6-10 s) and a negative delay: the first press comes 4 s after the loop starts.
    expect(css.slice(0, motion)).toMatch(/\.hero-stage \{\s*--loop-period: 8s;\s*--loop-delay: -2\.4s;\s*\}/);
    const loops = [...block.matchAll(/\.hero-stage\[data-live\] \.([\w-]+) \{\s*animation: ([\w-]+) var\(--loop-period\) linear var\(--loop-delay\) infinite;/g)].map((m) => [m[1], m[2]]);
    expect(Object.fromEntries(loops)).toEqual({ 'sheet-press': 'sheet-repress', 'sheet-ripple': 'sheet-ripple' });
    // The only infinite animations on the page: the hero loop (2) and the NRI scene loop (4).
    expect(block.match(/\binfinite;/g)).toHaveLength(6);
    const kf = (name: string) => new RegExp(`@keyframes ${name} \\{([\\s\\S]*?)\\n\\}`).exec(css)?.[1] ?? '';
    const press = kf('sheet-repress');
    // 0 % and 100 % are the rest pose; the stamp never fades or disappears (no hard reset).
    expect(press).toMatch(/^\s*0%,\s*80% \{\s*scale: 1;\s*rotate: 0deg;/);
    expect(press).toMatch(/86%,\s*100% \{\s*scale: 1;\s*rotate: 0deg;\s*\}\s*$/);
    expect(press).not.toContain('opacity');
    // Stillness between presses: 80 % before the act and 14 % after it, of the 8 s period.
    const stops = [...press.matchAll(/(\d+(?:\.\d+)?)%/g)].map((m) => Number(m[1]));
    const moveStart = stops.find((p) => p > 0) ?? 0;
    const moveEnd = stops.filter((p) => p < 100).at(-1) ?? 100;
    expect(((moveStart + (100 - moveEnd)) / 100) * 8).toBeGreaterThanOrEqual(5);
    expect(kf('sheet-ripple')).toMatch(/^\s*0%,\s*83\.5% \{\s*opacity: 0;[\s\S]*90%,\s*100% \{\s*opacity: 0;/);
    // Paused (toggle) and off (off screen or hidden tab) hold only the loop layers.
    expect(block).toMatch(/\.hero-stage:is\(\[data-paused\], \[data-off\]\) :is\(\.sheet-press, \.sheet-ripple\) \{\s*animation-play-state: paused !important;/);
    // will-change only on the live loop layer.
    expect(block).toMatch(/\.hero-stage\[data-live\] \.sheet-press \{[^}]*will-change: transform;/);
    // The old intro hold, restart and tap hooks and the old shuffle loop are gone.
    expect(css).not.toMatch(/data-hold|data-reset|data-tap|@keyframes (?:paper-out|sheet-nudge|lift-shadow|stamp-press|ripple-loop|desk-glow|desk-turn)\b/);
    expect(css).not.toMatch(/seal-pulse|paper-seal|desk-sweep/);
  });

  it('draws the H1 stroke once on load and moves the sheet only with the scroll', () => {
    const block = css.slice(motion);
    // The top-level @supports block (a nested one for the old ledger rules comes earlier).
    const supports = block.indexOf('\n  @supports (animation-timeline: view()) {');
    expect(supports).toBeGreaterThan(0);
    // The stroke under "at your doorstep." draws once (no timeline needed); the H1 text never animates.
    expect(block.slice(0, supports)).toMatch(/\.hero-sign path \{\s*animation: ink-in 900ms var\(--ease-in-out\) 350ms backwards;\s*\}/);
    expect(css).not.toMatch(/(?:#home-hero|\.hero h1|\.hero-first)[^{]*\{[^}]*animation/);
    // Every scroll-linked sheet layer sits inside @supports, so without it the sheet is static.
    const view = block.slice(supports);
    const rule = (sel: string) => {
      const at = view.indexOf(`\n    ${sel} {`);
      return at < 0 ? '' : view.slice(at, view.indexOf('}', at));
    };
    expect(rule('.hero-sheet')).toMatch(/view-timeline: --sheet block;\s*animation: sheet-rise var\(--ease-out\) both;\s*animation-timeline: --sheet;\s*animation-range: entry 0% entry 60vh;/);
    expect(rule('.sheet-back')).toMatch(/animation: back-fan var\(--ease-out\) both;\s*animation-timeline: --sheet;/);
    expect(rule('.sheet-sign')).toMatch(/animation: ink-in linear both;\s*animation-timeline: --sign;\s*animation-range: cover 10% cover 30%;/);
    expect(rule('.sheet-stamp')).toMatch(/animation: stamp-land var\(--ease-out\) both;\s*animation-timeline: --sign;\s*animation-range: cover 30% cover 40%;/);
    expect(rule('.reg-tick')).toMatch(/animation: ink-in linear both;\s*animation-timeline: --reg;/);
    expect(rule('.sheet-signoff')).toContain('view-timeline: --sign block;');
    expect(rule('.sheet-register')).toContain('view-timeline: --reg block;');
    // The sheet only rises into place from below: it never moves up over the CTAs, and nothing pins.
    const kf = (name: string) => new RegExp(`@keyframes ${name} \\{([\\s\\S]*?)\\n\\}`).exec(css)?.[1] ?? '';
    expect(kf('sheet-rise')).toMatch(/^\s*from \{\s*translate: 0 var\(--rise, 40px\);\s*rotate: 1\.2deg;\s*scale: 0\.97;\s*\}\s*$/);
    expect(kf('back-fan')).toMatch(/^\s*from \{\s*translate: 0 14px;\s*rotate: 0deg;\s*\}\s*$/);
    expect(css).not.toMatch(/--rise:\s*-/);
    expect(view.slice(0, view.indexOf('.journey {'))).not.toMatch(/sticky|position:/);
    // Print shows the finished sheet.
    const print = css.slice(css.indexOf('@media print'));
    for (const sel of ['.hero-sign path', '.hero-sheet', '.sheet-back', '.sheet-sign', '.sheet-stamp', '.sheet-press', '.sheet-ripple', '.reg-tick']) {
      expect(print, sel).toMatch(new RegExp(`\\n  ${sel.replace(/[.]/g, '\\.')}(?:,| \\{)`));
    }
  });

  it('limits the scroll exit to desktop hover devices and has no pointer-driven motion', () => {
    const scroll = css.slice(css.indexOf('@supports (animation-timeline: scroll())'));
    expect(scroll).toMatch(/^@supports \(animation-timeline: scroll\(\)\) \{\s*@media \(hover: hover\) and \(min-width: 64rem\) \{\s*\.doc-stack \{/);
    const exit = scroll.slice(0, scroll.indexOf('@supports (animation-timeline: view())'));
    expect(exit.match(/animation-timeline: scroll\(root\)/g)).toHaveLength(3);
    expect(exit.match(/animation-range: 0 70vh/g)).toHaveLength(3);
    // The scroll exit moves only the outer layers, never a loop element (prompt 03 §5 layering).
    expect(exit).not.toMatch(/loop-|stamp-press|paper-|doc-stamppaper|doc-stamp\b/);
    expect(css).toMatch(/@keyframes lift \{\s*to \{\s*translate: 0 -60px;/);
    expect(css).not.toMatch(/@keyframes (?:spread-l|spread-r|stamp-turn)/);
    // No pointer tilt, depth or parallax (owner, 2026-12).
    expect(css).not.toContain('@media (hover: hover) and (pointer: fine)');
    expect(css).not.toMatch(/--lx|--ly|perspective|preserve-3d|translateZ|doc-tilt|doc-sheen|pointer-tilt/);
    expect(css.match(/will-change/g)).toHaveLength(1);
  });

  it('keeps content-visibility off the sticky sections', () => {
    const view = read('src/views/home.tsx');
    const services = view.slice(view.indexOf('aria-labelledby="home-services"'));
    expect(services.slice(0, services.indexOf('>'))).not.toContain('home-cv');
    expect(read('src/components/home/home-faq.tsx')).not.toContain('home-cv');
  });
});
