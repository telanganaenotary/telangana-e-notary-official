import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

// New home hero (docs/plans/HOME-REDESIGN-2026-12.md, Tasks 4–6): first-screen composition, LCP,
// accessibility. Layout checks run with reduced motion, so every element sits at its final place.

const lines = (page: Page, selector: string) =>
  page.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (!el) return 0;
    // Line boxes of the text only (the highlight span and the stroke SVG add element rects).
    const tops: number[] = [];
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (!node.textContent?.trim()) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      for (const r of range.getClientRects()) if (r.width > 1) tops.push(Math.round(r.top + r.height / 2));
    }
    return [...new Set(tops)].sort((a, b) => a - b).filter((t, i, all) => i === 0 || t - (all[i - 1] ?? 0) > 8).length;
  }, selector);

test.describe('hero first screen', () => {
  test.use({ reducedMotion: 'reduce' });

  test('one H1; the notarisation note is above the fold on a 360 × 740 phone', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto('/', { waitUntil: 'networkidle' });
    await expect(page.locator('h1')).toHaveCount(1);
    const note = page.getByText('Any notarisation is done in person before a Notary.').first();
    const box = await note.boundingBox();
    expect(box).not.toBeNull();
    expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(740);
  });

  for (const [width, max] of [[320, 4], [360, 4], [768, 4], [1024, 2], [1440, 2]] as const) {
    test(`H1 takes at most ${max} lines at ${width}px and never overflows`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/', { waitUntil: 'networkidle' });
      await page.evaluate(() => document.fonts.ready);
      const n = await lines(page, '#home-hero');
      expect(n).toBeGreaterThan(0);
      expect(n).toBeLessThanOrEqual(max);
      if (width >= 1024) expect(n).toBe(2);
      const overflow = await page.evaluate(() => {
        const h1 = document.querySelector('#home-hero');
        return h1 ? h1.scrollWidth - h1.clientWidth : 0;
      });
      expect(overflow).toBeLessThanOrEqual(1);
    });
  }

  test('axe finds no violations in the hero', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/', { waitUntil: 'networkidle' });
    const results = await new AxeBuilder({ page }).include('section[aria-labelledby="home-hero"]').analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
  });
});

test.describe('hero sheet layout', () => {
  test.use({ reducedMotion: 'reduce' });
  for (const width of [320, 360, 768, 1024, 1440]) {
    test(`sheet blocks never overlap and the page never overflows at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/', { waitUntil: 'networkidle' });
      await page.evaluate(() => document.fonts.ready);
      const result = await page.evaluate(() => {
        const sel = ['.sheet-denomination', '.sheet-clauses', '.sheet-airmail', '.sheet-register', '.sheet-stamp'];
        const boxes = sel.map((s) => ({ s, r: document.querySelector(s)?.getBoundingClientRect() }));
        const hits: string[] = [];
        for (const [i, a] of boxes.entries()) {
          if (!a.r?.width) hits.push(`${a.s} missing`);
          for (const b of boxes.slice(i + 1)) {
            if (!a.r || !b.r) continue;
            const x = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left);
            const y = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
            if (x > 1 && y > 1) hits.push(`${a.s} × ${b.s}`);
          }
        }
        const sheet = document.querySelector('.sheet-paper')?.getBoundingClientRect();
        return { hits, scrollWidth: document.documentElement.scrollWidth, vw: document.documentElement.clientWidth, sheetRight: sheet?.right ?? 0 };
      });
      expect(result.hits).toEqual([]);
      expect(result.scrollWidth).toBeLessThanOrEqual(result.vw);
      expect(result.sheetRight).toBeLessThanOrEqual(result.vw);
    });
  }
});

test.describe('hero LCP', () => {
  for (const width of [360, 1440]) {
    test(`the LCP element is the H1 at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: width < 1024 ? 740 : 900 });
      await page.goto('/', { waitUntil: 'load' });
      const lcp = await page.evaluate(
        () =>
          new Promise<string>((resolve) => {
            let last = '';
            new PerformanceObserver((list) => {
              for (const entry of list.getEntries() as (PerformanceEntry & { element?: Element | null })[]) {
                const el = entry.element;
                last = el ? (el.closest('h1') ? 'h1' : `${el.tagName.toLowerCase()}.${String(el.className).slice(0, 40)}`) : 'none';
              }
            }).observe({ type: 'largest-contentful-paint', buffered: true });
            setTimeout(() => resolve(last), 2500);
          }),
      );
      expect(lcp).toBe('h1');
    });
  }
});
