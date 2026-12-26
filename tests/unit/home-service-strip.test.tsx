// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ServiceStrip } from '@/components/home/service-strip';
import { ServiceStripMotion, ServiceStripToggle } from '@/components/home/service-strip-motion';
import { home } from '@/content/en/home';
import { SERVICE_STRIP_THUMBS } from '@/data/service-media';
import { SERVICES_FALLBACK } from '@/data/services-fallback';
import { DENOMINATIONS } from '@/data/stamp/denominations';
import { SERVICE_KEYS } from '@/lib/domain/services/keys';

// Home "All 9 services" strip (Stitch "All 9 Services 3D Glass Strip", 2026-12): two tracks of
// glass capsules in right-aligned train carriages, each list rendered 3 times (2 clones, then the
// real list) for a seamless loop, a one-shot train surge on entry, and one tiny client island for
// the entry flag and the Pause/Play state. See src/components/home/service-strip.tsx and
// src/styles/service-strip.css.

vi.mock('next/link', () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

const read = (file: string) => readFileSync(join(process.cwd(), file), 'utf8');
const strip = home.serviceStrip;
const services = SERVICE_KEYS.map((key) => SERVICES_FALLBACK[key]);

function mount() {
  const host = document.createElement('div');
  host.innerHTML = renderToStaticMarkup(<ServiceStrip strip={strip} services={services} />);
  return host;
}

describe('service strip markup', () => {
  const host = mount();
  const section = host.querySelector('section[aria-labelledby="home-service-strip"]');
  const tracks = [...host.querySelectorAll('.svs-track')];
  const realLinks = [...host.querySelectorAll<HTMLAnchorElement>('.svs-set:not(.svs-clone) a')];

  it('is a dark band with the eyebrow, the two-part H2 and the compare link', () => {
    expect(section?.getAttribute('data-surface')).toBe('dark');
    expect(section?.querySelector('p')?.textContent).toBe(strip.eyebrow);
    const h2 = section?.querySelector('h2#home-service-strip');
    expect(h2?.textContent).toBe(`${strip.heading} ${strip.headingHighlight}`);
    expect(h2?.querySelector('em')?.className).toContain('text-crimson-on-dark');
    const compare = [...(section?.querySelectorAll('a') ?? [])].find((a) => a.getAttribute('href') === '/services');
    expect(compare?.textContent).toBe(strip.compare.label);
  });

  it('links each of the 9 services exactly once in reading order: 5 in tier 1, 4 in tier 2', () => {
    expect(tracks.map((t) => t.className)).toEqual(['svs-track svs-t1', 'svs-track svs-t2']);
    expect(realLinks.map((a) => a.getAttribute('href'))).toEqual(SERVICE_KEYS.map((key) => `/services/${key}`));
    const tierKeys = tracks.map((t) => [...t.querySelectorAll('.svs-set:not(.svs-clone) a')].map((a) => a.getAttribute('data-service')));
    expect(tierKeys).toEqual([SERVICE_KEYS.slice(0, 5), SERVICE_KEYS.slice(5)]);
    for (const [i, a] of realLinks.entries()) {
      const key = SERVICE_KEYS[i] ?? 'e-bond-paper';
      expect(a.querySelector('.svs-title')?.textContent).toBe(SERVICES_FALLBACK[key].title);
    }
  });

  it('gives every capsule a 64 px eager WebP medallion from SERVICE_STRIP_THUMBS (at most 4 KB) that exists on disk', () => {
    for (const [i, a] of realLinks.entries()) {
      const key = SERVICE_KEYS[i] ?? 'e-bond-paper';
      const img = a.querySelector('.svs-medal img');
      expect(img?.getAttribute('src')).toBe(SERVICE_STRIP_THUMBS[key]);
      expect([img?.getAttribute('width'), img?.getAttribute('height')]).toEqual(['64', '64']);
      expect([img?.getAttribute('loading'), img?.getAttribute('decoding'), img?.getAttribute('alt')]).toEqual([null, 'async', '']);
      const bytes = readFileSync(join(process.cwd(), 'public', SERVICE_STRIP_THUMBS[key]));
      expect(bytes.subarray(0, 4).toString('ascii')).toBe('RIFF');
      expect(bytes.subarray(8, 12).toString('ascii')).toBe('WEBP');
      expect(bytes.length).toBeLessThanOrEqual(4096);
    }
  });

  it('renders clone set B (2 aria-hidden clones, links tabIndex -1) before original set A (the real list, last)', () => {
    for (const track of tracks) {
      const sets = [...track.querySelectorAll('.svs-set')];
      expect(sets).toHaveLength(3);
      const real = sets.at(-1);
      const clones = sets.slice(0, -1);
      // The real list is last, so it is the one flush with the carriage's right edge: the train's nose.
      expect(real?.className).toBe('svs-set');
      expect(clones.map((s) => s.className)).toEqual(['svs-set svs-clone', 'svs-set svs-clone']);
      expect(real?.hasAttribute('aria-hidden')).toBe(false);
      expect([...(real?.querySelectorAll('a') ?? [])].every((a) => !a.hasAttribute('tabindex'))).toBe(true);
      for (const clone of clones) {
        expect(clone.getAttribute('aria-hidden')).toBe('true');
        expect(clone.querySelectorAll('a')).toHaveLength(real?.querySelectorAll('a').length ?? -1);
        expect([...clone.querySelectorAll('a')].every((a) => a.getAttribute('tabindex') === '-1')).toBe(true);
      }
    }
    // Tab stops in the band: the 9 capsules and the compare link (the toggle is a button).
    expect(host.querySelectorAll('a:not([tabindex="-1"])')).toHaveLength(10);
  });

  it('sets the stamp face-value range from DENOMINATIONS in JetBrains Mono and the other tags verbatim', () => {
    const [first] = DENOMINATIONS;
    const last = DENOMINATIONS.at(-1) ?? first;
    const tag = realLinks[0]?.querySelector('.svs-tag');
    expect(tag?.querySelector('.font-mono')?.textContent).toBe(`${first.label}\u2013${last.label}`);
    expect(tag?.textContent).toBe(`${first.label}\u2013${last.label} \u00b7 Licensed vendor`);
    for (const [i, a] of realLinks.entries()) {
      const key = SERVICE_KEYS[i] ?? 'e-bond-paper';
      if (key !== 'e-bond-paper') expect(a.querySelector('.svs-tag')?.textContent).toBe(strip.tags[key]);
    }
  });

  it('hides the arrow orb and the wash from assistive technology', () => {
    expect([...host.querySelectorAll('.svs-orb')].every((o) => o.getAttribute('aria-hidden') === 'true')).toBe(true);
    const wash = host.querySelector<HTMLElement>('.svs-wash');
    expect(wash?.getAttribute('aria-hidden')).toBe('true');
    expect(wash?.style.backgroundImage).toContain('radial-gradient');
  });

  it('nests each infinite track in its own train carriage, with no generic reveal around the tracks', () => {
    const viewport = host.querySelector('.svs-viewport');
    const stage = viewport?.firstElementChild;
    expect(stage?.className).toContain('svs-stage');
    const carriages = [...(stage?.children ?? [])];
    expect(carriages.map((e) => e.className)).toEqual(['svs-carriage svs-carriage-t1', 'svs-carriage svs-carriage-t2']);
    expect(carriages.map((e) => [...e.children].map((c) => c.className))).toEqual([['svs-track svs-t1'], ['svs-track svs-t2']]);
    // The header row keeps its ScrollReveal; the capsule viewport does not sit inside one.
    expect(viewport?.closest('.scroll-reveal')).toBeNull();
    expect(viewport?.querySelector('.scroll-reveal')).toBeNull();
    expect(host.querySelector('.svs-motion > .scroll-reveal h2#home-service-strip')).not.toBeNull();
    // Server markup starts before entry; the island flips it once on intersection.
    expect(host.querySelector('.svs-motion')?.getAttribute('data-entered')).toBe('false');
  });

  it('passes each carriage its train timing, bounce and glide start inline, and tier 2 its recessed glass on the track', () => {
    const style = (selector: string) => (host.querySelector(selector) as HTMLElement | null)?.style;
    const props = ['--svs-dur', '--svs-delay', '--svs-hit', '--svs-rebound', '--svs-settle', '--svs-glide-delay'];
    const entry = (selector: string) => props.map((p) => style(selector)?.getPropertyValue(p));
    // Tier 1 hits the right edge first; tier 2 leaves 160 ms later, runs longer and bounces less.
    expect(entry('.svs-carriage-t1')).toEqual(['1050ms', '0ms', '18px', '-28px', '8px', '1.05s']);
    expect(entry('.svs-carriage-t2')).toEqual(['1200ms', '160ms', '14px', '-20px', '6px', '1.36s']);
    expect(host.querySelector('.svs-t1')?.hasAttribute('style')).toBe(false);
    expect(style('.svs-t2')?.getPropertyValue('--gap')).toBe('1.125rem');
    expect(style('.svs-t2')?.getPropertyValue('--cap-scale')).toBe('0.93');
    expect(style('.svs-t2')?.getPropertyValue('--cap-bg')).toBe('linear-gradient(135deg, rgb(255 255 255 / 0.08), rgb(15 41 66 / 0.44))');
  });
});

describe('service strip motion islands', () => {
  let root: ReturnType<typeof createRoot> | null = null;
  afterEach(() => {
    act(() => root?.unmount());
    root = null;
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    MockObserver.instances = [];
  });

  /** Minimal IntersectionObserver double: records options, targets and disconnects. */
  class MockObserver {
    static instances: MockObserver[] = [];
    readonly targets = new Set<Element>();
    disconnected = 0;
    constructor(
      readonly callback: IntersectionObserverCallback,
      readonly options: IntersectionObserverInit | undefined,
    ) {
      MockObserver.instances.push(this);
    }
    observe(target: Element) {
      this.targets.add(target);
    }
    unobserve(target: Element) {
      this.targets.delete(target);
    }
    disconnect() {
      this.disconnected += 1;
      this.targets.clear();
    }
    /** One observer report; `top` is the target's top edge relative to the screen. */
    fire(target: Element, isIntersecting: boolean, top: number) {
      const entry = { isIntersecting, target, boundingClientRect: { top } } as unknown as IntersectionObserverEntry;
      act(() => this.callback([entry], this as unknown as IntersectionObserver));
    }
  }

  /** Places the capsule viewport's top edge `top` px from the top of the screen on mount. */
  function placeViewport(top: number) {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ top } as DOMRect);
  }

  function renderIslands(top = window.innerHeight + 900) {
    placeViewport(top);
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    const host = document.createElement('div');
    document.body.append(host);
    root = createRoot(host);
    act(() =>
      root?.render(
        <ServiceStripMotion>
          <div className="header">
            <ServiceStripToggle labels={strip.motion} />
          </div>
          <div className="svs-viewport">
            <div className="svs-stage">
              <div className="svs-carriage svs-carriage-t1">
                <div className="svs-track svs-t1" />
              </div>
              <div className="svs-carriage svs-carriage-t2">
                <div className="svs-track svs-t2" />
              </div>
            </div>
          </div>
        </ServiceStripMotion>,
      ),
    );
    const viewport = host.querySelector('.svs-viewport');
    if (!viewport) throw new Error('viewport missing');
    return { host, wrapper: host.querySelector('.svs-motion'), button: host.querySelector('button'), viewport, observer: MockObserver.instances[0] };
  }

  it('toggles data-paused, aria-pressed and the accessible name', () => {
    vi.stubGlobal('IntersectionObserver', MockObserver);
    const { wrapper, button } = renderIslands();
    expect(wrapper?.getAttribute('data-paused')).toBe('false');
    expect(button?.getAttribute('aria-pressed')).toBe('false');
    expect(button?.getAttribute('aria-label')).toBe('Pause service strip animation');

    act(() => button?.click());
    expect(wrapper?.getAttribute('data-paused')).toBe('true');
    expect(button?.getAttribute('aria-pressed')).toBe('true');
    expect(button?.getAttribute('aria-label')).toBe('Play service strip animation');

    act(() => button?.click());
    expect(wrapper?.getAttribute('data-paused')).toBe('false');
    expect(button?.getAttribute('aria-pressed')).toBe('false');
  });

  it('observes only the capsule viewport (the last child), with threshold 0.2 and a 60 px bottom inset', () => {
    vi.stubGlobal('IntersectionObserver', MockObserver);
    const { viewport, observer } = renderIslands();
    expect(MockObserver.instances).toHaveLength(1);
    expect(observer?.options).toEqual({ threshold: 0.2, rootMargin: '0px 0px -60px 0px' });
    expect([...(observer?.targets ?? [])]).toEqual([viewport]);
  });

  it('sets data-entered="true" once on the first intersection, then stops observing', () => {
    vi.stubGlobal('IntersectionObserver', MockObserver);
    const { wrapper, viewport, observer } = renderIslands();
    expect(wrapper?.getAttribute('data-entered')).toBe('false');

    // The initial report below the fold changes nothing.
    observer?.fire(viewport, false, 1400);
    expect(wrapper?.getAttribute('data-entered')).toBe('false');
    expect(observer?.targets.size).toBe(1);

    observer?.fire(viewport, true, 600);
    expect(wrapper?.getAttribute('data-entered')).toBe('true');
    // Unobserved at once.
    expect(observer?.targets.size).toBe(0);

    // Scrolling away and back without a reload never replays it, and no second observer appears.
    observer?.fire(viewport, false, 1400);
    observer?.fire(viewport, true, 600);
    expect(wrapper?.getAttribute('data-entered')).toBe('true');
    expect(MockObserver.instances).toHaveLength(1);
    // Nothing is persisted, so a reload starts from "false" again.
    expect(sessionStorage.length).toBe(0);
    expect(read('src/components/home/service-strip-motion.tsx').replace(/^\s*\/\/.*$/gm, '')).not.toMatch(/sessionStorage|localStorage/);
  });

  it('enters when the observer first reports the viewport above the screen (safety fallback)', () => {
    vi.stubGlobal('IntersectionObserver', MockObserver);
    const { wrapper, viewport, observer } = renderIslands();
    observer?.fire(viewport, false, -900);
    expect(wrapper?.getAttribute('data-entered')).toBe('true');
    expect(observer?.targets.size).toBe(0);
  });

  it.each([
    ['already scrolled past the strip', -900],
    ['with the strip on screen', 200],
  ])('enters at once on mount when the page loads %s (top < innerHeight), with no observer', (_, top) => {
    vi.stubGlobal('IntersectionObserver', MockObserver);
    const { wrapper } = renderIslands(top);
    expect(wrapper?.getAttribute('data-entered')).toBe('true');
    expect(MockObserver.instances).toHaveLength(0);
  });

  it('stays empty on mount while the strip is still below the screen', () => {
    vi.stubGlobal('IntersectionObserver', MockObserver);
    const { wrapper } = renderIslands(window.innerHeight + 1);
    expect(wrapper?.getAttribute('data-entered')).toBe('false');
    expect(MockObserver.instances).toHaveLength(1);
  });

  it('keeps data-entered while Pause/Play toggles, and both tiers stay mounted', () => {
    vi.stubGlobal('IntersectionObserver', MockObserver);
    const { host, wrapper, button, viewport, observer } = renderIslands();
    observer?.fire(viewport, true, 600);
    act(() => button?.click());
    expect([wrapper?.getAttribute('data-paused'), wrapper?.getAttribute('data-entered')]).toEqual(['true', 'true']);
    act(() => button?.click());
    expect([wrapper?.getAttribute('data-paused'), wrapper?.getAttribute('data-entered')]).toEqual(['false', 'true']);
    expect(host.querySelectorAll('.svs-carriage > .svs-track')).toHaveLength(2);
  });

  it('a pause made before entry survives the entry re-render', () => {
    vi.stubGlobal('IntersectionObserver', MockObserver);
    const { wrapper, button, viewport, observer } = renderIslands();
    act(() => button?.click());
    observer?.fire(viewport, true, 600);
    expect([wrapper?.getAttribute('data-paused'), wrapper?.getAttribute('data-entered')]).toEqual(['true', 'true']);
  });

  it('does not throw without IntersectionObserver (old browsers, which also never hide the tiers)', () => {
    vi.stubGlobal('IntersectionObserver', undefined);
    const { wrapper } = renderIslands();
    expect(wrapper?.getAttribute('data-entered')).toBe('false');
  });

  it('is the only client module of the strip; the strip itself is a Server Component', () => {
    expect(read('src/components/home/service-strip-motion.tsx').startsWith('"use client";')).toBe(true);
    expect(read('src/components/home/service-strip.tsx')).not.toMatch(/["']use client["']/);
    const island = read('src/components/home/service-strip-motion.tsx');
    expect(island).not.toMatch(/requestAnimationFrame\(|addEventListener\(|onScroll|matchMedia/);
  });
});
describe('service strip CSS and placement', () => {
  const css = read('src/styles/service-strip.css');
  const noPref = css.slice(css.indexOf('@media (prefers-reduced-motion: no-preference)'));
  const reduce = css.slice(css.indexOf('@media (prefers-reduced-motion: reduce)'), css.indexOf('@keyframes svs-glide'));

  it('is imported by globals.css', () => {
    expect(read('src/app/(site)/globals.css')).toContain('@import "../../styles/service-strip.css";');
  });

  it('glides left to right by one list (a third of the track) on transform only: 36 s in front, 52 s behind', () => {
    expect(css).toMatch(/@keyframes svs-glide \{\s*from \{\s*transform: translate3d\(0, 0, 0\);\s*\}\s*to \{\s*transform: translate3d\(calc\(100% \/ 3\), 0, 0\);\s*\}\s*\}/);
    expect(noPref).toContain('animation: svs-glide 36s linear var(--svs-glide-delay, 0s) infinite;');
    expect(noPref).toMatch(/\.svs-t2 \{\s*animation-duration: 52s;\s*\}/);
    // The glide exists only when motion is allowed.
    expect(css.slice(0, css.indexOf('@media (prefers-reduced-motion: no-preference)'))).not.toMatch(/animation:\s*svs-glide/);
  });

  it('pauses on hover and focus, and both tracks while data-paused="true"', () => {
    expect(noPref).toMatch(/\.svs-track:is\(:hover, :focus-within\),\s*\.svs-motion\[data-paused="true"\] \.svs-track \{\s*animation-play-state: paused;/);
  });

  it('under reduced motion drops the clones and lets the viewport scroll sideways', () => {
    expect(reduce).toMatch(/\.svs-clone \{\s*display: none;/);
    expect(reduce).toMatch(/\.svs-viewport \{\s*overflow-x: auto;/);
  });

  it('clips the viewport (no scroll container, no scrollbar); only a carriage holding keyboard focus scrolls', () => {
    expect(css).toMatch(/\.svs-viewport \{\s*overflow: clip;/);
    // Focus: the track stops, the clones drop out, the real list aligns left in a hidden scroll
    // container, so the browser can scroll the focused capsule into view; the edge fade lifts.
    expect(noPref).toMatch(/\.svs-track:has\(:focus-visible\) \{\s*animation: none;/);
    expect(noPref).toMatch(/\.svs-carriage:has\(:focus-visible\) \{\s*justify-content: flex-start;\s*overflow-x: hidden;/);
    expect(noPref).toMatch(/\.svs-carriage:has\(:focus-visible\) \.svs-clone \{\s*display: none;/);
    expect(css).toMatch(/\.svs-viewport:has\(:focus-visible\) \{\s*-webkit-mask-image: none;\s*mask-image: none;/);
  });

  it('anchors each track to the right edge of a full-width carriage clipped only sideways', () => {
    const carriage = /\n  \.svs-carriage \{([^}]*)\}/.exec(css)?.[1] ?? '';
    for (const decl of ['display: flex;', 'justify-content: flex-end;', 'width: 100%;', 'overflow-x: clip;', 'padding-block: 1rem;', 'margin-block: -1rem;', 'perspective: 1200px;']) {
      expect(carriage).toContain(decl);
    }
    // Clipped sideways only, so the 3D hover lift and its shadow are never cut off.
    expect(carriage).not.toMatch(/overflow(?:-y)?:\s*(?:hidden|clip|auto)/);
    // Each list opens with its gap, so the real list's last capsule is flush with the right edge.
    expect(css).toMatch(/\.svs-set \{[^}]*padding-inline-start: var\(--gap\);/);
    expect(css).not.toMatch(/padding-inline-end: var\(--gap\)/);
    expect(css).toMatch(/\.svs-track \{[^}]*display: flex;\s*width: max-content;/);
  });

  describe('one-shot train surge', () => {
    const gate = '@media (scripting: enabled) and (prefers-reduced-motion: no-preference) {';
    const entry = css.slice(css.indexOf(gate), css.indexOf('@keyframes svs-train'));
    const train = css.slice(css.indexOf('@keyframes svs-train {'));
    const uncommented = css.replace(/\/\*[\s\S]*?\*\//g, '');

    it('starts empty: both carriages wait off-screen at -105 % with their glides paused, only with scripts and motion allowed', () => {
      expect(entry).toMatch(/\.svs-motion\[data-entered="false"\] \.svs-carriage \{\s*transform: translate3d\(-105%, 0, 0\);\s*\}/);
      expect(entry).toMatch(/\.svs-motion\[data-entered="false"\] \.svs-track \{\s*animation-play-state: paused;\s*\}/);
      // Every data-entered rule sits inside the gate, so no-JS and reduced-motion readers always get
      // the carriages in place.
      expect(uncommented.match(/data-entered/g)).toHaveLength(3);
      expect(entry.match(/data-entered/g)).toHaveLength(3);
      expect(reduce).not.toMatch(/data-entered|svs-train|-105%/);
    });

    it('renders both carriages in place under reduced motion: no clones, real list first, sideways scroll', () => {
      expect(reduce).toMatch(/\.svs-stage \{\s*width: max-content;\s*padding-inline: 8%;/);
      expect(reduce).toMatch(/\.svs-carriage \{\s*justify-content: flex-start;\s*width: auto;\s*overflow: visible;/);
      // Neither the glide nor the train exists outside the no-preference media queries.
      const outside = uncommented.slice(0, uncommented.indexOf('@media (prefers-reduced-motion: no-preference)'));
      expect(outside).not.toMatch(/animation\s*:|translate3d\(-105%/);
    });

    it('fires once on the carriages, timed by the inline tier values; fill both holds tier 2 off-screen through its delay', () => {
      expect(entry).toMatch(/\.svs-motion\[data-entered="true"\] \.svs-carriage \{\s*animation: svs-train var\(--svs-dur\) var\(--ease-out\) var\(--svs-delay\) both;/);
      expect(uncommented).not.toMatch(/svs-train[^;]*infinite/);
      expect(train).not.toMatch(/\.svs-track|svs-glide/);
    });

    it('sweeps in from the left edge, hits the right edge, rebounds, settles and rests at 0', () => {
      const frame = (pct: number) => new RegExp(`\\n  ${pct}% \\{\\s*([^}]*)\\}`).exec(train)?.[1] ?? '';
      expect(frame(0)).toMatch(/^transform: translate3d\(-105%, 0, 0\);/);
      // A sweep still moving when it hits; --ease-in-out for the damped forward settle; the rest --ease-out.
      expect(frame(0)).toMatch(/animation-timing-function: cubic-bezier\([^)]+\);/);
      expect(frame(74)).toContain('animation-timing-function: var(--ease-in-out);');
      expect(frame(58)).toMatch(/^transform: translate3d\(var\(--svs-hit\), 0, 0\);/);
      expect(frame(74)).toMatch(/^transform: translate3d\(var\(--svs-rebound\), 0, 0\);/);
      expect(frame(88)).toMatch(/^transform: translate3d\(var\(--svs-settle\), 0, 0\);/);
      expect(frame(100)).toMatch(/^transform: translate3d\(0, 0, 0\);\s*$/);
      // Compositor-only: nothing but transform and per-segment easing.
      const props = [...train.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/^\s+([a-z-]+):/gm)].map((m) => m[1]);
      expect(new Set(props)).toEqual(new Set(['transform', 'animation-timing-function']));
    });

    it('hands over to the glide as each carriage settles, and keeps the distinct tier speeds', () => {
      expect(noPref).toContain('animation: svs-glide 36s linear var(--svs-glide-delay, 0s) infinite;');
      expect(noPref).toMatch(/\.svs-t2 \{\s*animation-duration: 52s;\s*\}/);
      // The glide starts are the inline --svs-glide-delay values (1.05 s, 1.36 s), checked with the markup.
    });

    it('keeps the 3D lift: the carriage carries the perspective for its preserve-3d track', () => {
      expect(css).toMatch(/\.svs-carriage \{[^}]*perspective: 1200px;/);
      expect(css).toMatch(/\.svs-track \{[^}]*transform-style: preserve-3d;/);
    });

    it('never pauses or hides the carriages from the Pause toggle or hover; a focused capsule shows its carriage at rest', () => {
      expect(uncommented).not.toMatch(/data-paused="true"\][^{]*\.svs-carriage/);
      expect(uncommented).not.toMatch(/:hover[^{]*\.svs-carriage|\.svs-carriage[^{]*:hover/);
      expect(entry).toMatch(/\.svs-motion \.svs-carriage:has\(:focus-visible\) \{\s*transform: none;\s*animation: none;/);
      // Declared after the entry rules at equal specificity, so it wins before and during entry.
      expect(entry.indexOf(':has(:focus-visible)')).toBeGreaterThan(entry.indexOf('[data-entered="true"]'));
    });
  });  it('fades only the outer 7 % of each edge', () => {
    expect(css).toContain('mask-image: linear-gradient(to right, transparent 0%, #000 7%, #000 93%, transparent 100%);');
  });

  it('sits between Who we work with and the document library on the home page', () => {
    const view = read('src/views/home.tsx');
    const at = (s: string) => view.indexOf(s);
    expect(at('<AudienceShowcase')).toBeGreaterThan(0);
    expect(at('<ServiceStrip')).toBeGreaterThan(at('<AudienceShowcase'));
    expect(at('<LibraryHub')).toBeGreaterThan(at('<ServiceStrip'));
  });
});
