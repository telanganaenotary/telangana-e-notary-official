import { expect, test, type Page } from '@playwright/test';

// Hero motion (docs/plans/HOME-REDESIGN-2026-12.md, Task 6; docs/11 D7): the sheet rises and
// settles on scroll, the register ticks draw, the H1 stroke draws once, and the stamp re-press loop
// has a working Pause/Play toggle, pauses off screen and in hidden tabs, and is off under reduced
// motion. No layout shift, and the sheet never covers the CTAs.

type AnimInfo = { name: string; state: string; time: number | null; scroll: boolean };

const anims = (page: Page, selector: string) =>
  page.evaluate((sel) => {
    const el = document.querySelector(sel);
    return (el?.getAnimations() ?? []).map((a) => ({
      name: a instanceof CSSAnimation ? a.animationName : '',
      state: a.playState,
      time: typeof a.currentTime === 'number' ? a.currentTime : null,
      scroll: !(a.timeline instanceof DocumentTimeline),
    }));
  }, selector) as Promise<AnimInfo[]>;

const style = (page: Page, selector: string, prop: string) =>
  page.evaluate(([sel, p]) => {
    const el = document.querySelector(sel ?? '');
    return el ? getComputedStyle(el).getPropertyValue(p ?? '') : 'missing';
  }, [selector, prop]);

/** Scrolls so the element's top sits `fromTop` px below the top of the viewport. */
const scrollToEl = (page: Page, selector: string, fromTop: number) =>
  page.evaluate(
    ([sel, offset]) => {
      const el = document.querySelector(String(sel));
      if (!el) return;
      const top = el.getBoundingClientRect().top + scrollY;
      scrollTo({ top: Math.max(0, top - Number(offset)), behavior: 'instant' });
    },
    [selector, fromTop],
  );

const settle = (page: Page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));

test.describe('hero motion under reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });
  for (const width of [360, 1440]) {
    test(`everything is visible and nothing animates at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: width < 1024 ? 740 : 900 });
      await page.goto('/', { waitUntil: 'networkidle' });
      await scrollToEl(page, '.sheet-register', 200);
      await settle(page);
      const result = await page.evaluate(() => {
        const hero = document.querySelector('section[aria-labelledby="home-hero"]');
        const stage = document.querySelector<HTMLElement>('.hero-stage');
        const ticks = [...document.querySelectorAll('.reg-tick, .sheet-sign, .hero-sign path')].map((p) => getComputedStyle(p).strokeDashoffset);
        const toggle = document.querySelector('.hero-toggle');
        return {
          animations: hero?.getAnimations({ subtree: true }).length ?? -1,
          live: stage?.hasAttribute('data-live') ?? true,
          toggle: toggle ? getComputedStyle(toggle).visibility : 'missing',
          ticks,
          sheet: getComputedStyle(document.querySelector('.hero-sheet') ?? document.body).translate,
          stamp: getComputedStyle(document.querySelector('.sheet-stamp') ?? document.body).opacity,
        };
      });
      expect(result.animations).toBe(0);
      expect(result.live).toBe(false);
      // No loop, so no control for it; its box is kept (visibility), so nothing moves.
      expect(result.toggle).toBe('hidden');
      expect(result.ticks).toHaveLength(6);
      for (const offset of result.ticks) expect(parseFloat(offset)).toBe(0);
      expect(['none', '0px']).toContain(result.sheet);
      expect(result.stamp).toBe('1');
    });
  }
});

test.describe('hero motion', () => {
  test.use({ reducedMotion: 'no-preference' });

  test('the H1 never animates; its signature stroke draws once on load', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/', { waitUntil: 'networkidle' });
    expect(await anims(page, '#home-hero')).toEqual([]);
    await page.waitForTimeout(1500);
    const stroke = await anims(page, '.hero-sign path');
    // A finished `backwards` animation is removed from getAnimations(); none may still run or repeat.
    for (const a of stroke) expect(a.state).toBe('finished');
    expect(parseFloat(await style(page, '.hero-sign path', 'stroke-dashoffset'))).toBe(0);
  });

  test('the sheet rises into place on scroll and the register ticks draw', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/', { waitUntil: 'networkidle' });
    const rise = await anims(page, '.hero-sheet');
    expect(rise.map((a) => [a.name, a.scroll])).toEqual([['sheet-rise', true]]);
    // At scroll 0 the peeking sheet is still lowered; the ticks below the fold are not drawn yet.
    expect(['none', '0px']).not.toContain(await style(page, '.hero-sheet', 'translate'));
    expect(parseFloat(await style(page, '.reg-step:nth-child(4) .reg-tick', 'stroke-dashoffset'))).toBeGreaterThan(0.5);
    // Sheet top near the top of the screen: at rest. Register in the upper half: every tick drawn.
    await scrollToEl(page, '.sheet-register', 150);
    await settle(page);
    expect(['none', '0px']).toContain(await style(page, '.hero-sheet', 'translate'));
    for (let i = 1; i <= 4; i++) expect(parseFloat(await style(page, `.reg-step:nth-child(${i}) .reg-tick`, 'stroke-dashoffset'))).toBe(0);
    expect(parseFloat(await style(page, '.sheet-sign', 'stroke-dashoffset'))).toBe(0);
    expect(await style(page, '.sheet-stamp', 'opacity')).toBe('1');
  });

  test('the Pause/Play toggle stops and restarts the stamp loop', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/', { waitUntil: 'networkidle' });
    const stage = page.locator('.hero-stage');
    await expect(stage).toHaveAttribute('data-live', '');
    await scrollToEl(page, '.sheet-signoff', 300);
    await expect(stage).not.toHaveAttribute('data-off', '');
    const loop = async () => (await anims(page, '.sheet-press')).find((a) => a.name === 'sheet-repress');
    expect((await loop())?.state).toBe('running');

    const toggle = stage.getByRole('button', { name: 'Pause animation' });
    await expect(toggle).toBeVisible();
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
    await expect(toggle).toHaveAttribute('title', 'Play animation');
    await expect(stage).toHaveAttribute('data-paused', '');
    const paused = await loop();
    expect(paused?.state).toBe('paused');
    await page.waitForTimeout(600);
    expect((await loop())?.time).toBe(paused?.time);
    // The scroll-linked sheet is not held by the toggle (past its range it reports "finished").
    expect((await anims(page, '.hero-sheet'))[0]?.state).not.toBe('paused');

    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await expect(stage).not.toHaveAttribute('data-paused', '');
    expect((await loop())?.state).toBe('running');
  });

  test('the loop pauses off screen and in a hidden tab, and resumes after', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/', { waitUntil: 'networkidle' });
    const stage = page.locator('.hero-stage');
    await expect(stage).toHaveAttribute('data-live', '');
    const state = async () => (await anims(page, '.sheet-press')).find((a) => a.name === 'sheet-repress')?.state;

    await page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
    await expect(stage).toHaveAttribute('data-off', '');
    expect(await state()).toBe('paused');
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
    await expect(stage).not.toHaveAttribute('data-off', '');
    expect(await state()).toBe('running');

    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await expect(stage).toHaveAttribute('data-off', '');
    expect(await state()).toBe('paused');
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await expect(stage).not.toHaveAttribute('data-off', '');
    expect(await state()).toBe('running');
  });

  test('the sheet never covers the CTAs or traps scrolling at 360 × 640', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 640 });
    await page.goto('/', { waitUntil: 'networkidle' });
    for (const y of [0, 120, 260, 420, 640]) {
      await page.evaluate((top) => scrollTo({ top, behavior: 'instant' }), y);
      await settle(page);
      const gap = await page.evaluate(() => {
        const note = document.querySelector('.hero-first > div:last-child')?.getBoundingClientRect();
        const tops = ['.hero-sheet', '.sheet-back'].map((s) => document.querySelector(s)?.getBoundingClientRect().top ?? -1e6);
        return Math.min(...tops) - (note?.bottom ?? 1e6);
      });
      expect(gap, `scrollY ${y}`).toBeGreaterThanOrEqual(0);
    }
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
    await page.mouse.move(180, 500);
    await page.mouse.wheel(0, 1600);
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(1000);
  });

  for (const [width, height] of [[360, 740], [1440, 900]] as const) {
    test(`no layout shift while the hero loads, hydrates and scrolls at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.addInitScript(() => {
        const w = window as unknown as { __cls: number };
        w.__cls = 0;
        new PerformanceObserver((list) => {
          for (const e of list.getEntries() as (PerformanceEntry & { value: number; hadRecentInput: boolean })[]) {
            if (!e.hadRecentInput) w.__cls += e.value;
          }
        }).observe({ type: 'layout-shift', buffered: true });
      });
      await page.goto('/', { waitUntil: 'networkidle' });
      await expect(page.locator('.hero-stage')).toHaveAttribute('data-live', '');
      for (let y = 0; y <= 2400; y += 300) {
        await page.evaluate((top) => scrollTo({ top, behavior: 'instant' }), y);
        await settle(page);
      }
      await page.waitForTimeout(300);
      expect(await page.evaluate(() => (window as unknown as { __cls: number }).__cls)).toBe(0);
    });
  }
});
