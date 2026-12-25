// @vitest-environment jsdom
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import Loading from '@/app/(site)/loading';
import { BrandEntryLoader } from '@/components/ui/BrandEntryLoader';
import { ScrollReveal } from '@/components/ui/ScrollReveal';
import { common } from '@/content/en/common';

// Brand entry loader, route loader and ScrollReveal (src/styles/motion-and-loader.css), and how the
// (site) layout, globals.css and the home page wire them in. Contrast and axe checks run in
// tests/e2e/entry-loader-reveal.spec.ts, where the real CSS exists.

const read = (file: string) => readFileSync(join(process.cwd(), file), 'utf8');
const html = renderToStaticMarkup;

describe('BrandEntryLoader', () => {
  const markup = html(<BrandEntryLoader />);

  it('is decorative: the root is aria-hidden and nothing inside is focusable or announced', () => {
    const host = document.createElement('div');
    host.innerHTML = markup;
    const root = host.firstElementChild;
    expect(root?.className).toBe('brand-entry-loader');
    expect(root?.getAttribute('aria-hidden')).toBe('true');
    expect(host.querySelector('a, button, input, [tabindex], [role]')).toBeNull();
  });

  it('draws the brand seal and the wordmark', () => {
    expect(markup).toContain('bel-seal');
    expect(markup).toContain('TELANGANA');
    expect(markup).toContain('e-NOTARY');
  });

  it('is a Server Component with no client JS', () => {
    expect(read('src/components/ui/BrandEntryLoader.tsx')).not.toMatch(/^['"]use client['"]/m);
  });
});

describe('route loading.tsx', () => {
  it('renders an accessible polite status with the dictionary label', () => {
    const host = document.createElement('div');
    host.innerHTML = html(<Loading />);
    const status = host.querySelector('[role="status"]');
    expect(status?.getAttribute('aria-live')).toBe('polite');
    expect(status?.querySelector('.sr-only')?.textContent).toBe(common.pageLoading);
    // Everything else is decorative.
    expect(host.querySelector('.route-loader-overlay')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('lives once, in (site), and no nested segment overrides it', () => {
    const found: string[] = [];
    const walk = (dir: string) => {
      for (const entry of readdirSync(join(process.cwd(), dir), { withFileTypes: true })) {
        const rel = `${dir}/${entry.name}`;
        if (entry.isDirectory()) walk(rel);
        else if (/^loading\.(t|j)sx?$/.test(entry.name)) found.push(rel);
      }
    };
    walk('src/app');
    expect(found).toEqual(['src/app/(site)/loading.tsx']);
    expect(read('src/app/(site)/loading.tsx')).not.toMatch(/^['"]use client['"]/m);
  });
});

describe('ScrollReveal markup', () => {
  it('server-renders its children in place with the reveal hooks', () => {
    const out = html(
      <ScrollReveal variant="scale-subtle" delayMs={100} className="grid">
        <p>Copy</p>
      </ScrollReveal>,
    );
    expect(out).toBe('<div data-reveal="scale-subtle" class="scroll-reveal grid" style="--sr-delay:100ms"><p>Copy</p></div>');
  });

  it('clamps the delay to 0-400 ms and omits the style at 0', () => {
    expect(html(<ScrollReveal delayMs={9000}>x</ScrollReveal>)).toContain('--sr-delay:400ms');
    expect(html(<ScrollReveal delayMs={-50}>x</ScrollReveal>)).not.toContain('style=');
  });
});

describe('ScrollReveal behaviour', () => {
  const originalObserver = globalThis.IntersectionObserver;
  afterEach(() => {
    globalThis.IntersectionObserver = originalObserver;
    document.body.innerHTML = '';
    vi.restoreAllMocks();
  });

  async function mount(top: number) {
    const host = document.createElement('div');
    document.body.append(host);
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ top } as DOMRect);
    await act(async () => {
      createRoot(host).render(
        <ScrollReveal>
          <p>Copy</p>
        </ScrollReveal>,
      );
    });
    return host.querySelector<HTMLElement>('.scroll-reveal');
  }

  it('reveals at once when it is already inside the viewport, so it can never stay hidden', async () => {
    const el = await mount(100);
    expect(el?.getAttribute('data-revealed')).toBe('true');
  });

  it('reveals at once when IntersectionObserver is unavailable', async () => {
    // @ts-expect-error simulate a browser without the API
    delete globalThis.IntersectionObserver;
    const el = await mount(5000);
    expect(el?.getAttribute('data-revealed')).toBe('true');
  });

  it('waits below the fold, reveals once on intersection, then stops observing (forward only)', async () => {
    const observed = new Set<Element>();
    let callback: IntersectionObserverCallback = () => undefined;
    class FakeObserver {
      constructor(cb: IntersectionObserverCallback) {
        callback = cb;
      }
      observe = (el: Element) => observed.add(el);
      unobserve = (el: Element) => observed.delete(el);
      disconnect = () => observed.clear();
    }
    globalThis.IntersectionObserver = FakeObserver as unknown as typeof IntersectionObserver;

    const el = await mount(5000);
    expect(el?.hasAttribute('data-revealed')).toBe(false);
    expect(observed.size).toBe(1);

    const observer = { unobserve: (target: Element) => observed.delete(target) } as unknown as IntersectionObserver;
    act(() => callback([{ isIntersecting: false, target: el as Element } as IntersectionObserverEntry], observer));
    expect(el?.hasAttribute('data-revealed')).toBe(false);

    act(() => callback([{ isIntersecting: true, target: el as Element } as IntersectionObserverEntry], observer));
    expect(el?.getAttribute('data-revealed')).toBe('true');
    expect(observed.size).toBe(0);
  });
});

describe('motion-and-loader.css', () => {
  const css = read('src/styles/motion-and-loader.css');

  it('hides ScrollReveal content only when scripts run and motion is allowed', () => {
    const gate = css.indexOf('@media (scripting: enabled) and (prefers-reduced-motion: no-preference)');
    expect(gate).toBeGreaterThan(-1);
    // Every opacity: 0 for .scroll-reveal sits inside that gate (no-JS and reduced-motion readers see it).
    const before = css.slice(0, gate);
    expect(before).not.toMatch(/\.scroll-reveal[^{]*\{[^}]*opacity:\s*0/);
    expect(css.slice(gate)).toMatch(/\.scroll-reveal\s*\{[^}]*opacity:\s*0/);
  });

  it('ends revealed with no transform and never animates layout properties', () => {
    expect(css).toMatch(/\.scroll-reveal\[data-revealed="true"\]\s*\{\s*opacity:\s*1;\s*transform:\s*none;/);
    expect(css).not.toMatch(/transition:[^;]*\b(width|height|top|left|margin)\b/);
  });

  it('turns sideways variants into a vertical fade on phones (no horizontal overflow)', () => {
    expect(css).toMatch(/max-width:\s*47\.99rem\)\s*\{[^}]*fade-left[^}]*fade-right[^}]*--sr-from:\s*translate3d\(0,\s*24px,\s*0\)/s);
  });

  it('never shows the entry curtain under reduced motion or once the tab has seen it', () => {
    expect(css).toMatch(/html\[data-entry-seen="1"\]\s+\.brand-entry-loader\s*\{\s*display:\s*none\s*!important;/);
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\)\s*\{\s*\.brand-entry-loader\s*\{\s*display:\s*none\s*!important;/);
  });

  it('keeps the curtain 1.5 s long before it lifts', () => {
    expect(css).toMatch(/animation:\s*bel-curtain 450ms var\(--bel-ease\) 1500ms forwards/);
  });

  it('has a page mode for internal pages: ready fade-out, a 1.2 s CSS fail-safe, no click blocking', () => {
    const base = /\[data-entry-mode\] \.brand-entry-loader \{([^}]*)\}/.exec(css)?.[1] ?? '';
    // Fail-safe: the home curtain's 450 ms lift (bel-curtain) starts at 700 ms, so it is gone by 1.15 s (under the 1.2 s cap) with no JS.
    expect(base).toContain('animation-delay: 700ms');
    // The ready fade-out is done by the inline head script, not by CSS (the stylesheet is at its budget).
    expect(read('src/app/(site)/layout.tsx')).toContain('opacity:0;pointer-events:none;transition:opacity .25s');
    // Page mode reuses the normal one-shot entry of the arc and the filament (about 1.1 s, inside the cap).
    expect(css).not.toMatch(/html\[data-entry-mode="page"\] \.bel-orbit-arc/);
    // Page mode never overrides `display`, so the reduced-motion rule still hides the curtain.
    expect(base).not.toContain('display');
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\)\s*\{\s*\.brand-entry-loader\s*\{\s*display:\s*none\s*!important;/);
  });

  it('paints a fully opaque Deep Heritage Navy backdrop, with the 48 px grid and the teal / crimson washes', () => {
    const rule = /\n\.brand-entry-loader \{([^}]*)\}/.exec(css)?.[1] ?? '';
    // The base layer is solid #081422: nothing of the hero shows through behind the seal.
    expect(rule).toMatch(/background:\s*radial-gradient\([^;]*rgb\(13 148 136 \/ 0\.22\)[^;]*radial-gradient\([^;]*rgb\(185 28 28 \/ 0\.2\)[^;]*,\s*#081422;/);
    expect(rule).not.toMatch(/rgb\(8 20 34 \//);
    expect(css).toMatch(/\.brand-entry-loader::before \{[^}]*background-size: 48px 48px;/);
    // The loader itself never fades in: it is opaque from the first frame until the curtain lifts.
    expect(css).toMatch(/@keyframes bel-curtain \{\s*to \{\s*transform: translate3d\(0, -100%, 0\);\s*opacity: 0;\s*visibility: hidden;/);
  });
});

describe('wiring', () => {
  const layout = read('src/app/(site)/layout.tsx');
  const globals = read('src/app/(site)/globals.css');

  it('imports the loader CSS once, in globals.css, and not from the components', () => {
    expect(globals).toContain('@import "../../styles/motion-and-loader.css";');
    for (const file of ['src/components/ui/BrandEntryLoader.tsx', 'src/components/ui/ScrollReveal.tsx', 'src/app/(site)/loading.tsx']) {
      expect(read(file)).not.toContain('motion-and-loader.css";');
    }
  });

  it('enables smooth scrolling only for readers who allow motion', () => {
    expect(globals).toMatch(/@media \(prefers-reduced-motion: no-preference\)\s*\{\s*html\s*\{\s*scroll-behavior:\s*smooth;/);
    expect(globals.match(/scroll-behavior:\s*smooth/g)).toHaveLength(1);
    expect(layout).toContain('data-scroll-behavior="smooth"');
  });

  it('mounts the loader first in <body> and the entry-seen script in <head>', () => {
    const body = layout.slice(layout.indexOf('<body'));
    expect(body.indexOf('<BrandEntryLoader />')).toBeGreaterThan(-1);
    expect(body.indexOf('<BrandEntryLoader />')).toBeLessThan(body.indexOf('<GaConsentDefault'));
    expect(body.indexOf('<BrandEntryLoader />')).toBeLessThan(body.indexOf('<SiteShell'));
    const script = layout.indexOf('<script>{ENTRY_SEEN_SCRIPT}</script>');
    expect(script).toBeGreaterThan(layout.indexOf('<head>'));
    expect(script).toBeLessThan(layout.indexOf('<body'));
    // Not next/script: its beforeInteractive queue runs after first paint.
    expect(layout).not.toMatch(/from "next\/script"/);
    expect(layout).not.toMatch(/dangerouslySetInnerHTML=/);
  });

  it('ships a small inline entry-seen script that reads and writes ten_entry_seen', () => {
    const source = /const ENTRY_SEEN_SCRIPT =\s*'([^']+)'/.exec(layout)?.[1] ?? '';
    expect(source.length).toBeGreaterThan(0);
    expect(source.length).toBeLessThanOrEqual(560);
    expect(source).toContain('getItem(`ten_entry_seen`)');
    expect(source).toContain('document.documentElement.dataset');
    expect(source).toContain('entrySeen=`1`');
    expect(source).toContain('setItem(`ten_entry_seen`,`1`)');
    // React escapes these characters in script text, so none may appear.
    expect(source).not.toMatch(/["'&<>]/);
    // Only a value that is already "1" marks the tab as seen.
    expect(source).toContain('getItem(`ten_entry_seen`)==`1`?');
    expect(source).toMatch(/^try\{.*\}catch\(e\)\{\}$/);
  });

  it('runs the entry-seen script: a fresh tab plays the curtain, a seen tab skips it', () => {
    const source = /const ENTRY_SEEN_SCRIPT =\s*'([^']+)'/.exec(layout)?.[1] ?? '';
    const root = document.documentElement;
    vi.useFakeTimers();
    try {
      sessionStorage.clear();
      delete root.dataset.entrySeen;
      delete root.dataset.entryDone;

      // Fresh tab: the visit is recorded at once, but this document is NOT marked, so the 1.5 s
      // curtain and the delayed hero entrance both play.
      new Function(source)();
      expect(sessionStorage.getItem('ten_entry_seen')).toBe('1');
      expect(root.dataset.entrySeen).toBeUndefined();
      expect(root.dataset.entryDone).toBeUndefined();
      // After the whole hero choreography (about 3 s), data-entry-done zeroes the delay for a hero
      // mounted later by a client-side navigation. It never sets data-entry-seen.
      vi.advanceTimersByTime(3199);
      expect(root.dataset.entryDone).toBeUndefined();
      vi.advanceTimersByTime(1);
      expect(root.dataset.entryDone).toBe('1');
      expect(root.dataset.entrySeen).toBeUndefined();

      // The next page load in the same tab: the stored "1" marks it as seen at once.
      delete root.dataset.entryDone;
      new Function(source)();
      expect(root.dataset.entrySeen).toBe('1');
      vi.advanceTimersByTime(5000);
      expect(root.dataset.entryDone).toBeUndefined();

      // Any other stored value is not "seen".
      delete root.dataset.entrySeen;
      sessionStorage.setItem('ten_entry_seen', 'x');
      new Function(source)();
      expect(root.dataset.entrySeen).toBeUndefined();
      expect(sessionStorage.getItem('ten_entry_seen')).toBe('1');
    } finally {
      vi.useRealTimers();
      sessionStorage.clear();
      delete root.dataset.entrySeen;
      delete root.dataset.entryDone;
    }
  });

  it('does not throw when sessionStorage is blocked (the curtain then plays every time)', () => {
    const source = /const ENTRY_SEEN_SCRIPT =\s*'([^']+)'/.exec(layout)?.[1] ?? '';
    const spy = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError');
    });
    try {
      expect(() => new Function(source)()).not.toThrow();
      expect(document.documentElement.dataset.entrySeen).toBeUndefined();
    } finally {
      spy.mockRestore();
    }
  });

  it('runs page mode on internal paths: marks the page, never touches sessionStorage, flags ready after DOMContentLoaded', () => {
    const source = /const ENTRY_SEEN_SCRIPT =\s*'([^']+)'/.exec(layout)?.[1] ?? '';
    const root = document.documentElement;
    const reset = () => {
      delete root.dataset.entryMode;
      delete root.dataset.entrySeen;
      delete root.dataset.entryDone;
      delete root.dataset.pageReady;
    };
    const getItem = vi.spyOn(Storage.prototype, 'getItem');
    const setItem = vi.spyOn(Storage.prototype, 'setItem');
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
      cb(0);
      return 0;
    });
    try {
      reset();
      sessionStorage.clear();
      window.history.pushState({}, '', '/services');

      // Document still loading: ready only after DOMContentLoaded.
      Object.defineProperty(document, 'readyState', { configurable: true, get: () => 'loading' });
      new Function(source)();
      expect(root.dataset.entryMode).toBe('page');
      expect(root.dataset.entryDone).toBe('1');
      expect(root.dataset.entrySeen).toBeUndefined();
      expect(root.dataset.pageReady).toBeUndefined();
      window.dispatchEvent(new Event('DOMContentLoaded'));
      expect(root.dataset.pageReady).toBe('1');
      expect(getItem).not.toHaveBeenCalled();
      expect(setItem).not.toHaveBeenCalled();

      // Document already parsed: ready at once.
      reset();
      Object.defineProperty(document, 'readyState', { configurable: true, get: () => 'complete' });
      new Function(source)();
      expect(root.dataset.entryMode).toBe('page');
      expect(root.dataset.pageReady).toBe('1');

      // The home page does not enter page mode.
      reset();
      window.history.pushState({}, '', '/');
      new Function(source)();
      expect(root.dataset.entryMode).toBeUndefined();
      expect(root.dataset.pageReady).toBeUndefined();
    } finally {
      delete (document as unknown as Record<string, unknown>).readyState;
      vi.unstubAllGlobals();
      getItem.mockRestore();
      setItem.mockRestore();
      window.history.pushState({}, '', '/');
      sessionStorage.clear();
      reset();
    }
  });

  it('keeps the hero out of ScrollReveal (LCP) and reveals the six below-the-fold sections', () => {
    expect(read('src/components/home/hero.tsx')).not.toContain('ScrollReveal');
    for (const file of [
      'src/views/home.tsx',
      'src/components/home/process-flow.tsx',
      'src/components/home/audience-showcase.tsx',
      'src/components/home/service-strip.tsx',
      'src/components/home/library-hub.tsx',
      'src/components/home/home-faq.tsx',
    ]) {
      expect(read(file), file).toContain('<ScrollReveal');
    }
    // The capsule tracks use their own one-shot kinetic entry instead of a generic reveal; only the
    // strip's header row keeps ScrollReveal.
    expect(read('src/components/home/service-strip.tsx').match(/<ScrollReveal\b/g)).toHaveLength(1);
  });

  it('does not stack the old scroll-timeline reveal on top of ScrollReveal', () => {
    for (const file of ['src/components/home/audience-showcase.tsx', 'src/components/home/library-hub.tsx']) {
      expect(read(file), file).not.toMatch(/className="[^"]*\breveal\b/);
    }
    expect(read('src/views/home.tsx')).not.toContain('reveal-stagger');
  });

  it('staggers the 4 featured cards at 80, 140, 200 and 260 ms', () => {
    expect(read('src/views/home.tsx')).toContain('CARD_REVEAL_DELAYS_MS = [80, 140, 200, 260]');
  });
});
