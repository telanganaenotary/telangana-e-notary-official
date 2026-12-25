import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { brand, fonts, glass, glow, grid, gridDark, neutral, ui } from '@/styles/tokens';

// Design system v2 (docs/02 §1.4): the CSS tokens and the TypeScript mirror must not drift, and every
// text pair the shared recipes produce must pass WCAG 2.1 AA (4.5:1 for normal text).

const read = (file: string) => readFileSync(join(process.cwd(), file), 'utf8');
const globals = read('src/app/(site)/globals.css');
const designSystem = read('src/styles/design-system.css');

const kebab = (key: string) => key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

/** Value of a `--name: value;` declaration in globals.css (first match). */
function cssToken(name: string): string | undefined {
  const match = new RegExp(`--${name}:\\s*([^;]+);`).exec(globals);
  return match?.[1]?.replace(/\/\*.*?\*\//g, '').trim().toLowerCase();
}

type Rgb = readonly [number, number, number];

function hexToRgb(hex: string): Rgb {
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  if (!m) throw new Error(`not a hex colour: ${hex}`);
  return [parseInt(m[1] ?? '0', 16), parseInt(m[2] ?? '0', 16), parseInt(m[3] ?? '0', 16)];
}

/** Composite a translucent colour over an opaque background (alpha 0..1). */
function over(fg: Rgb, alpha: number, bg: Rgb): Rgb {
  const mix = (f: number, b: number) => Math.round(f * alpha + b * (1 - alpha));
  return [mix(fg[0], bg[0]), mix(fg[1], bg[1]), mix(fg[2], bg[2])];
}

function luminance([r, g, b]: Rgb): number {
  const lin = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

function contrast(a: Rgb, b: Rgb): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

const WHITE: Rgb = [255, 255, 255];
const c = (hex: string) => hexToRgb(hex);
const canvas = c(neutral.canvasLight);

describe('design tokens: CSS and TypeScript agree', () => {
  it.each(Object.entries(brand))('brand.%s matches --color-brand-*', (key, hex) => {
    expect(cssToken(`color-brand-${kebab(key)}`)).toBe(hex);
  });

  it.each(Object.entries(neutral))('neutral.%s matches its --color-* token', (key, value) => {
    expect(cssToken(`color-${kebab(key)}`)).toBe(value);
  });

  it('keeps the legacy names on the brand values they share a role with', () => {
    const aliases: Record<string, string> = {
      'navy-950': brand.navyDark,
      'navy-900': brand.navy,
      text: brand.navy,
      'text-secondary': brand.navyMuted,
      seal: brand.crimson,
      'teal-brand': brand.teal,
      'teal-700': brand.tealDark,
      'teal-800': brand.tealDeep,
      'teal-50': brand.tealLight,
      focus: brand.tealDark,
    };
    for (const [legacy, value] of Object.entries(aliases)) expect(cssToken(`color-${legacy}`), legacy).toBe(value);
  });

  it('declares the glass shadows, blurs and font stacks the TypeScript side describes', () => {
    expect(cssToken('shadow-glass-light')).toBe(glass.light.shadow);
    expect(cssToken('shadow-glass-dark')).toBe(glass.dark.shadow);
    expect(glass.light.backdropFilter).toContain(cssToken('blur-glass-light') ?? 'missing');
    expect(glass.dark.backdropFilter).toContain(cssToken('blur-glass-dark') ?? 'missing');
    expect(cssToken('font-display')).toBe(fonts.display.toLowerCase());
    expect(cssToken('font-sans')).toBe(fonts.sans.toLowerCase());
    expect(cssToken('font-mono')).toBe(fonts.mono.toLowerCase());
  });

  it('imports the utilities and defines every class the recipes rely on', () => {
    expect(globals).toContain('@import "../../styles/design-system.css";');
    for (const name of ['glass-card-light', 'glass-card-dark', 'bg-glow-teal', 'bg-glow-crimson', 'bg-glow-ambient', 'bg-grid-architectural', 'bg-grid-architectural-dark', 'badge-crimson', 'badge-teal', 'badge-glass']) {
      expect(designSystem).toContain(`@utility ${name} {`);
    }
    expect(designSystem).toContain(glow.teal);
    expect(designSystem).toContain(glow.crimson);
    expect(designSystem).toContain('saturate(140%)');
    expect(designSystem).toContain('saturate(120%)');
    expect(designSystem).toContain(`linear-gradient(to right, ${grid.line} 1px, transparent 1px)`);
    expect(designSystem).toContain(`background-size: ${grid.size} ${grid.size};`);
    expect(designSystem).toContain(`linear-gradient(to bottom, ${gridDark.line} 1px, transparent 1px)`);
    expect(gridDark.size).toBe(grid.size);
    // Featured glass surfaces: the crimson top edge is nested in glass-card-light, so it always wins.
    expect(designSystem).toMatch(/&\[data-accent="crimson"\] \{\s*border-top: 2px solid var\(--color-brand-crimson\);/);
    // Guidance glass surfaces (the MeeSeva card): the same 2 px edge in Deep Navy.
    expect(designSystem).toMatch(/&\[data-accent="navy"\] \{\s*border-top: 2px solid var\(--color-brand-navy\);/);
  });

  it('builds the section transitions from the tokens, ending exactly on canvas-light and navy-dark', () => {
    for (const name of ['seam-fade-t', 'seam-fade-y']) expect(designSystem).toContain(`@utility ${name} {`);
    const st = designSystem.slice(designSystem.indexOf('@utility seam-fade-t')).replace(/\/\*[\s\S]*?\*\//g, '');
    expect(st).toMatch(/\.st \{\s*--st-light: var\(--color-canvas-light\);\s*--st-dark: var\(--color-brand-navy-dark\);/);
    expect(st).toContain('--st-mid: color-mix(in oklab, var(--st-from), var(--st-to));');
    // The two band ends are the same tokens the adjacent sections paint, so their text pairs hold.
    expect(cssToken('color-canvas-light')).toBe(neutral.canvasLight);
    expect(cssToken('color-brand-navy-dark')).toBe(brand.navyDark);
    // No hard-coded hex colours (the only hex is the opaque #000 of a mask). Alpha tints use the RGB
    // values of the tokens, as the glow utilities do; nothing else.
    expect([...new Set(st.match(/#[0-9a-f]{3,8}\b/gi) ?? [])]).toEqual(['#000']);
    const rgbOf = (hex: string) => hexToRgb(hex).join(' ');
    const tokenRgb = new Set([brand.navyDark, brand.navy, brand.teal, brand.crimson, neutral.canvasLight, neutral.inkOnDark, '#ffffff'].map(rgbOf));
    const tints = [...st.matchAll(/rgb\((\d+ \d+ \d+) \/ [\d.]+\)/g)].map((m) => m[1]);
    expect(tints.length).toBeGreaterThan(8);
    for (const rgb of tints) expect(tokenRgb, rgb).toContain(rgb);
    // The one transition, the Light -> Dark reeded veil, runs from the canvas token to the navy token
    // over a 48 px grid line module (the module of both section grids), with no other joint in the CSS.
    expect(st).toMatch(/\.st-veil \{[^}]*linear-gradient\(var\(--st-from\)[^}]*var\(--st-to\)\);/);
    expect(st).toContain(`linear-gradient(to right, var(--st-line) 1px, transparent 1px) 0 0 / ${grid.size} 100%`);
    expect(st).not.toMatch(/\.st-(?:horizon|prism|slab)/);
  });

  it('wires next/font variables that the font stacks reference', () => {
    const fontsTs = read('src/app/fonts.ts');
    for (const v of ['--font-fraunces', '--font-jakarta', '--font-jetbrains-mono']) expect(fontsTs).toContain(`variable: "${v}"`);
    // Only Fraunces and Plus Jakarta Sans are preloaded (docs/06 §6 font budget: 2 files).
    expect(fontsTs.match(/preload: true/g)).toHaveLength(2);
  });
});

describe('design tokens: teal is reserved for actions and never carries text at #0D9488', () => {
  it('brand teal fails AA with white, which is why text-bearing recipes use teal-dark', () => {
    expect(contrast(WHITE, c(brand.teal))).toBeLessThan(4.5);
    for (const recipe of [ui.button.primary, ui.button.search, ui.button.link]) {
      expect(recipe).not.toMatch(/(^|\s)(bg|text)-brand-teal(\s|$)/);
    }
  });

  it('no recipe paints teal onto a structural surface', () => {
    for (const recipe of Object.values(ui.surface)) expect(recipe).not.toMatch(/bg-brand-teal/);
  });
});

describe('design tokens: WCAG 2.1 AA for every recipe text pair', () => {
  const glassOnCanvas = over(WHITE, 0.72, canvas);
  const badgeGlassOnCanvas = over(WHITE, 0.7, canvas);

  it.each([
    ['primary action label', WHITE, c(brand.tealDark)],
    ['primary action hover', WHITE, c(brand.tealDeep)],
    ['search button label', WHITE, c(brand.tealDark)],
    ['search button hover', WHITE, c(brand.navy)],
    ['search button pressed', WHITE, c(brand.navyDark)],
    ['link on white', c(brand.tealDark), WHITE],
    ['link on canvas', c(brand.tealDark), canvas],
    ['link on light glass over canvas', c(brand.tealDark), glassOnCanvas],
    ['link hover on canvas', c(brand.tealDeep), canvas],
    ['badge-crimson', c(brand.crimson), c(brand.crimsonLight)],
    ['badge-teal', c(brand.tealDark), c(brand.tealLight)],
    ['badge-glass over canvas', c(brand.navy), badgeGlassOnCanvas],
    ['eyebrow on canvas', c(brand.crimson), canvas],
    ['eyebrow on light glass', c(brand.crimson), glassOnCanvas],
    ['eyebrow chip on navy', WHITE, c(brand.crimson)],
    ['body text on canvas', c(brand.navyMuted), canvas],
    ['secondary dark text on canvas', c(brand.navySlate), canvas],
    ['title on canvas', c(brand.navy), canvas],
    ['crimson heading tail on canvas', c(brand.crimson), canvas],
    ['white on the navy view-all pill', WHITE, c(brand.navy)],
    ['white on the navy pill hover', WHITE, c(brand.navySlate)],
    ['sub-label (text-muted) on light glass', c('#475569'), glassOnCanvas],
    ['white on deep crimson', WHITE, c(brand.crimsonDark)],
    ['white on dark glass over navy-dark', WHITE, over(c(brand.navy), 0.45, c(brand.navyDark))],
    ['ink heading on navy-dark', c(neutral.inkOnDark), c(brand.navyDark)],
    ['slate body copy on navy-dark', c(neutral.slateOnDark), c(brand.navyDark)],
    ['teal role pill on its teal/15 tint over navy-dark', c(neutral.tealOnDark), over(c(brand.teal), 0.15, c(brand.navyDark))],
    ['white on the crimson role pill', WHITE, c(brand.crimson)],
    ['ink dock label on white/5 over navy-dark', c(neutral.inkOnDark), over(WHITE, 0.05, c(brand.navyDark))],
    // Who we work with diptych.
    ['coral-crimson heading tail on navy-dark', c(neutral.crimsonOnDark), c(brand.navyDark)],
    ['coral-crimson tail over the 14 % crimson glow', c(neutral.crimsonOnDark), over(c(brand.crimson), 0.14, c(brand.navyDark))],
    ['slate body copy over the 14 % crimson glow', c(neutral.slateOnDark), over(c(brand.crimson), 0.14, c(brand.navyDark))],
    ['ink points over the 14 % crimson glow', c(neutral.inkOnDark), over(c(brand.crimson), 0.14, c(brand.navyDark))],
    ['white pill text on smoky glass over the dark stage', WHITE, over(c(brand.navy), 0.62, over(c(brand.navy), 0.45, c(brand.navyDark)))],
    ['white origin pill text on white/14 over the dark stage', WHITE, over(WHITE, 0.14, over(c(brand.navy), 0.45, c(brand.navyDark)))],
    ['navy action label on the white button', c(brand.navy), WHITE],
    // Document library reel: white on the smoky navy-dark/65 glass, even over a pure white frame.
    ['white reel pill and toggle on smoky glass over a white frame', WHITE, over(c(brand.navyDark), 0.65, WHITE)],
    // MeeSeva checklist mock-up.
    ['white on the teal-dark "I have it" pill', WHITE, c(brand.tealDark)],
    ['white on the navy-dark call-back strip', WHITE, c(brand.navyDark)],
    ['navy action label on the white button hover', c(brand.navy), c('#f1f5fa')],
    ['navy chip text on badge-glass over the daylight stage', c(brand.navy), over(WHITE, 0.7, c('#e6edf5'))],
    ['body text on light glass over canvas', c(brand.navyMuted), glassOnCanvas],
    ['crimson heading tail on light glass over canvas', c(brand.crimson), glassOnCanvas],
  ] as const)('%s passes 4.5:1', (_label, fg, bg) => {
    expect(contrast(fg, bg)).toBeGreaterThanOrEqual(4.5);
  });

  it('#DC2626 (seal-bright) clears the 3:1 large-text bar on navy-dark for the display headings', () => {
    expect(contrast(c('#dc2626'), c(brand.navyDark))).toBeGreaterThanOrEqual(3);
  });

  it('crimson is not a text colour on navy (the dark eyebrow is a chip instead)', () => {
    expect(contrast(c(brand.crimson), c(brand.navyDark))).toBeLessThan(4.5);
    expect(ui.type.eyebrowOnDark).toContain('bg-brand-crimson');
    expect(ui.type.eyebrowOnDark).toContain('text-white');
  });
});
