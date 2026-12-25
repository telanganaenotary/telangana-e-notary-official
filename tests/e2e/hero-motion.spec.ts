import { expect, test, type Page } from '@playwright/test';

// Hero motion (docs/11 Amendment A11): the one-off CSS load sequence (underline, glass cards, the
// workflow wire and its nodes), the loop video with its Pause/Play toggle, off-screen and
// hidden-tab pausing, reduced motion (poster frame), and no layout shift. The H1, lead and actions
// never animate.

const style = (page: Page, selector: string, prop: string) =>
  page.evaluate(([sel, p]) => {
    const el = document.querySelector(sel ?? '');
    return el ? getComputedStyle(el).getPropertyValue(p ?? '') : 'missing';
  }, [selector, prop]);

const settle = (page: Page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
const paused = (page: Page) => page.locator('.hg-video').evaluate((el: HTMLVideoElement) => el.paused);

test.describe('hero motion under reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });
  for (const width of [360, 1440]) {
    test(`everything renders finished, nothing animates and the video holds its poster at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: width < 1024 ? 740 : 900 });
      await page.goto('/', { waitUntil: 'networkidle' });
      await settle(page);
      const result = await page.evaluate(() => {
        const hero = document.querySelector('section[aria-labelledby="home-hero"]');
        const stage = document.querySelector<HTMLElement>('.hg-stage');
        const video = document.querySelector('video');
        const css = (s: string, p: string) => getComputedStyle(document.querySelector(s) ?? document.body).getPropertyValue(p);
        return {
          animations: hero?.getAnimations({ subtree: true }).length ?? -1,
          live: stage?.hasAttribute('data-live') ?? true,
          toggle: css('.hg-toggle', 'visibility'),
          strokes: [...document.querySelectorAll('.hg-underline path')].map((p) => parseFloat(getComputedStyle(p).strokeDashoffset)),
          cards: [...document.querySelectorAll('.hg-card')].map((c) => getComputedStyle(c).opacity),
          nodes: [...document.querySelectorAll('.hg-node')].map((n) => getComputedStyle(n, '::after').opacity),
          wire: css('.hg-wire-fill', 'transform'),
          video: video ? { paused: video.paused, time: video.currentTime } : null,
        };
      });
      expect(result.animations).toBe(0);
      expect(result.live).toBe(false);
      expect(result.toggle).toBe('hidden');
      expect(result.strokes).toEqual([0]);
      expect(result.cards).toEqual(['1', '1', '1']);
      expect(result.nodes).toEqual(['1', '1', '1', '1']);
      expect(result.wire).toBe('none');
      expect(result.video).toEqual({ paused: true, time: 0 });
    });
  }
});

test.describe('hero motion', () => {
  test.use({ reducedMotion: 'no-preference' });

  test('the load sequence plays in order and ends in the finished pose; the H1 never animates', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => getComputedStyle(document.querySelector('.hg-card') ?? document.body).animationName === 'hg-rise');
    const name = (s: string) => page.evaluate((sel) => getComputedStyle(document.querySelector(sel) ?? document.body).animationName, s);
    const delay = (s: string) => page.evaluate((sel) => getComputedStyle(document.querySelector(sel) ?? document.body).animationDelay, s);
    const after = (s: string, p: 'animationName' | 'animationDelay') => page.evaluate(([sel, prop]) => getComputedStyle(document.querySelector(sel ?? '') ?? document.body, '::after')[prop as 'animationName'], [s, p]);
    expect(await name('.hg-underline path')).toBe('ink-in');
    expect(await name('.hg-wire-fill')).toBe('hg-wire');
    expect(await after('.hg-step:nth-child(1) .hg-node', 'animationName')).toBe('hg-node');
    expect(await name('h1')).toBe('none');
    expect(await name('.hg-video')).toBe('none');
    expect(await delay('.hg-underline path')).toBe('0.08s');
    expect(await delay('.hg-pos-file')).toBe('0.4s');
    expect(await delay('.hg-pos-stamp')).toBe('0.48s');
    expect(await delay('.hg-pos-nri')).toBe('0.56s');
    expect(await delay('.hg-wire-fill')).toBe('0.55s');
    expect(await after('.hg-step:nth-child(1) .hg-node', 'animationDelay')).toBe('0.55s');
    expect(await after('.hg-step:nth-child(4) .hg-node', 'animationDelay')).toBe('1.15s');
    // By 2 s every entrance has finished and the pose is final.
    await page.waitForTimeout(2000);
    expect(await style(page, '.hg-wire-fill', 'transform')).toBe('none');
    expect(parseFloat(await style(page, '.hg-underline path', 'stroke-dashoffset'))).toBe(0);
    for (const c of ['.hg-pos-file', '.hg-pos-stamp', '.hg-pos-nri']) expect(await style(page, c, 'opacity'), c).toBe('1');
    for (let i = 1; i <= 4; i++) expect(await page.evaluate((n) => getComputedStyle(document.querySelector(`.hg-step:nth-child(${n}) .hg-node`) ?? document.body, '::after').opacity, i)).toBe('1');
  });

  test('the video pauses off screen and in a hidden tab, and resumes after', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/', { waitUntil: 'networkidle' });
    const stage = page.locator('.hg-stage');
    await expect(stage).toHaveAttribute('data-live', '');
    await expect.poll(() => paused(page)).toBe(false);

    await page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
    await expect(stage).toHaveAttribute('data-off', '');
    await expect.poll(() => paused(page)).toBe(true);
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
    await expect(stage).not.toHaveAttribute('data-off', '');
    await expect.poll(() => paused(page)).toBe(false);

    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await expect(stage).toHaveAttribute('data-off', '');
    await expect.poll(() => paused(page)).toBe(true);
    await page.evaluate(() => {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await expect(stage).not.toHaveAttribute('data-off', '');
    await expect.poll(() => paused(page)).toBe(false);
  });

  test('a paused video stays paused when it scrolls back on screen', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/', { waitUntil: 'networkidle' });
    await page.locator('section[aria-labelledby="home-hero"]').getByRole('button', { name: 'Pause animation' }).click();
    await expect.poll(() => paused(page)).toBe(true);
    await page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
    await expect(page.locator('.hg-stage')).toHaveAttribute('data-off', '');
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
    await expect(page.locator('.hg-stage')).not.toHaveAttribute('data-off', '');
    await page.waitForTimeout(300);
    expect(await paused(page)).toBe(true);
  });

  test('no live blur on a touch phone', async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'no-preference' });
    const page = await ctx.newPage();
    await page.goto('/', { waitUntil: 'networkidle' });
    await expect(page.locator('.hg-stage')).toHaveAttribute('data-live', '');
    expect(await page.evaluate(() => matchMedia('(hover: none)').matches)).toBe(true);
    expect(await style(page, '.hg-card', 'backdrop-filter')).toBe('none');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    await ctx.close();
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
      await expect(page.locator('.hg-stage')).toHaveAttribute('data-live', '');
      await page.waitForTimeout(2200);
      for (let y = 0; y <= 2400; y += 300) {
        await page.evaluate((top) => scrollTo({ top, behavior: 'instant' }), y);
        await settle(page);
      }
      await page.waitForTimeout(300);
      expect(await page.evaluate(() => (window as unknown as { __cls: number }).__cls)).toBe(0);
    });
  }

  for (const width of [320, 360]) {
    test(`no horizontal scroll at ${width}px during the load sequence`, async ({ page }) => {
      await page.setViewportSize({ width, height: 740 });
      await page.goto('/', { waitUntil: 'commit' });
      for (const t of [200, 800, 1400, 2200]) {
        await page.waitForTimeout(t === 200 ? 200 : 600);
        expect(await page.evaluate(() => document.documentElement.scrollWidth), `${t} ms`).toBeLessThanOrEqual(width);
      }
    });
  }
});
