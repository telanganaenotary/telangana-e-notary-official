import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

// Brand entry loader, route loader and ScrollReveal on the home page (docs/plans/screens/
// 24-polish-spacing-motion-loader). Run against a production build: `E2E_BASE_URL=http://localhost:3100`.

const SEEN_KEY = 'ten_entry_seen';

/**
 * Scrolls top to bottom at reading speed (40 px per frame), so every observer and every
 * content-visibility section gets frames to react. Teleporting in big jumps can skip a section
 * between two frames; a reader never does, and a skipped block still reveals when scrolled back.
 */
async function scrollThrough(page: Page) {
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        const tick = () => {
          window.scrollBy({ top: 40, behavior: 'instant' });
          if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2) setTimeout(resolve, 1000);
          else requestAnimationFrame(tick);
        };
        tick();
      }),
  );
}
test.describe('brand entry loader', () => {
  test('plays on a fresh tab session, is decorative, then lifts and records the visit', async ({ page }) => {
    // Sample the first frame inside the page, so a slow runner cannot miss the 1.5 s window.
    await page.addInitScript(() => {
      document.addEventListener('DOMContentLoaded', () => {
        requestAnimationFrame(() => {
          const el = document.querySelector('.brand-entry-loader');
          const rect = el?.getBoundingClientRect();
          const style = el ? getComputedStyle(el) : undefined;
          (window as unknown as Record<string, unknown>).__firstFrame = {
            display: style?.display,
            position: style?.position,
            visibility: style?.visibility,
            width: rect?.width,
            height: rect?.height,
            ariaHidden: el?.getAttribute('aria-hidden'),
            entrySeen: document.documentElement.dataset.entrySeen ?? null,
            stored: sessionStorage.getItem('ten_entry_seen'),
          };
        });
      });
    });
    await page.goto('/', { waitUntil: 'load' });
    const frame = await page.evaluate(() => (window as unknown as Record<string, unknown>).__firstFrame as Record<string, unknown>);
    const viewport = page.viewportSize();
    expect(frame).toMatchObject({
      display: 'grid',
      position: 'fixed',
      visibility: 'visible',
      width: viewport?.width,
      height: viewport?.height,
      ariaHidden: 'true',
      entrySeen: null,
      stored: null,
    });

    // The script records the visit once the 1.5 s entry has run, and the curtain then lifts.
    await expect.poll(() => page.evaluate((k) => sessionStorage.getItem(k), SEEN_KEY), { timeout: 4_000 }).toBe('1');
    await expect(page.locator('.brand-entry-loader')).toBeHidden({ timeout: 4_000 });
    await expect(page.getByRole('link', { name: /^services$/i }).first()).toBeVisible();
  });
  test('stays out of the way on a reload or back navigation in the same tab', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect.poll(() => page.evaluate((k) => sessionStorage.getItem(k), SEEN_KEY), { timeout: 4_000 }).toBe('1');
    await page.reload({ waitUntil: 'domcontentloaded' });
    // Set by the inline <head> script before the first paint.
    expect(await page.evaluate(() => document.documentElement.dataset.entrySeen)).toBe('1');
    await expect(page.locator('.brand-entry-loader')).toHaveCSS('display', 'none');
  });

  test('never plays under reduced motion', async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: 'reduce' });
    const page = await context.newPage();
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.brand-entry-loader')).toHaveCSS('display', 'none');
    await context.close();
  });

  test('puts the inline script in <head> and the loader first in <body>', async ({ request }) => {
    const html = await (await request.get('/')).text();
    const head = html.slice(0, html.indexOf('</head>'));
    expect(head).toMatch(/<script>try\{[^<]*ten_entry_seen[^<]*\}<\/script>/);
    expect(html.slice(html.indexOf('<body'))).toMatch(/^<body[^>]*>(?:<div hidden="">.*?<\/div>)?(?:<!--&-->)?<div class="brand-entry-loader" aria-hidden="true">/);
  });
});

test.describe('route loader', () => {
  test('shows an accessible status while a client navigation is pending', async ({ page }) => {
    // Static routes are prefetched, so a click normally lands at once and the loader never shows.
    // Keep the route-tree prefetch (it carries the loading boundary), drop the page-segment prefetch
    // and hold the navigation request, as on a slow phone that never finished prefetching.
    await page.route(/_rsc=/, async (route) => {
      const headers = route.request().headers();
      if (headers['next-router-prefetch'] && headers['next-router-segment-prefetch'] !== '/_tree') return route.abort();
      await new Promise((resolve) => setTimeout(resolve, 2_500));
      return route.continue();
    });
    await page.addInitScript((k) => sessionStorage.setItem(k, '1'), SEEN_KEY);
    await page.goto('/', { waitUntil: 'networkidle' });
    await page.evaluate(() => {
      const link = [...document.querySelectorAll<HTMLAnchorElement>('header a')].find((a) => a.getAttribute('href') === '/documents');
      link?.click();
    });
    const status = page.locator('.route-loader[role="status"]');
    await expect(status).toBeAttached({ timeout: 4_000 });
    await expect(status).toHaveAttribute('aria-live', 'polite');
    await expect(status.locator('.sr-only')).not.toBeEmpty();
    await expect(page).toHaveURL(/\/documents$/, { timeout: 8_000 });
    await expect(page.locator('.route-loader')).toHaveCount(0);
  });
});

test.describe('scroll reveal', () => {
  test('does not wrap the hero (LCP) and reveals every block once scrolled through', async ({ page }) => {
    await page.addInitScript((k) => sessionStorage.setItem(k, '1'), SEEN_KEY);
    await page.goto('/', { waitUntil: 'networkidle' });
    expect(await page.locator('h1').evaluate((h1) => h1.closest('.scroll-reveal') === null)).toBe(true);
    expect(await page.locator('.scroll-reveal').count()).toBeGreaterThanOrEqual(15);

    await scrollThrough(page);
    const stuck = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>('.scroll-reveal')]
        .filter((el) => el.getAttribute('data-revealed') !== 'true' || getComputedStyle(el).opacity !== '1')
        .map((el) => `${el.tagName.toLowerCase()}.${el.className.slice(0, 50)}`),
    );
    expect(stuck).toEqual([]);
    // Forward only: scrolling back to the top never hides anything again.
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await page.waitForTimeout(800);
    expect(await page.locator('.scroll-reveal:not([data-revealed="true"])').count()).toBe(0);
    // A revealed block holds no transform, so it creates no containing block for sticky children.
    expect(await page.locator('.scroll-reveal').first().evaluate((el) => getComputedStyle(el).transform)).toBe('none');
  });

  test('shows everything at once under reduced motion', async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: 'reduce' });
    const page = await context.newPage();
    await page.goto('/', { waitUntil: 'networkidle' });
    const hidden = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>('.scroll-reveal')].filter((el) => getComputedStyle(el).opacity !== '1').length,
    );
    expect(hidden).toBe(0);
    await context.close();
  });

  test('shows everything with scripts off', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    const hidden = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>('.scroll-reveal')].filter((el) => getComputedStyle(el).opacity !== '1').length,
    ).catch(() => 0);
    expect(hidden).toBe(0);
    await context.close();
  });

  for (const width of [360, 390]) {
    test(`no horizontal overflow at ${width}px, before and after the reveals`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.addInitScript((k) => sessionStorage.setItem(k, '1'), SEEN_KEY);
      await page.goto('/', { waitUntil: 'networkidle' });
      const overflow = () =>
        page.evaluate(() => ({ doc: document.documentElement.scrollWidth, body: document.body.scrollWidth, view: document.documentElement.clientWidth }));
      const before = await overflow();
      expect(before.doc).toBeLessThanOrEqual(before.view);
      await scrollThrough(page);
      const after = await overflow();
      expect(after.doc).toBeLessThanOrEqual(after.view);
      expect(after.body).toBeLessThanOrEqual(after.view);
    });
  }
});

test.describe('accessibility', () => {
  test('home passes axe WCAG 2 A/AA once the curtain has lifted and everything is revealed', async ({ page }) => {
    await page.addInitScript((k) => sessionStorage.setItem(k, '1'), SEEN_KEY);
    await page.goto('/', { waitUntil: 'networkidle' });
    await scrollThrough(page);
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(' | ')}`)).toEqual([]);
  });

  test('the loading status passes axe on its own', async ({ page }) => {
    await page.addInitScript((k) => sessionStorage.setItem(k, '1'), SEEN_KEY);
    await page.goto('/', { waitUntil: 'networkidle' });
    await page.evaluate(() => {
      const host = document.createElement('div');
      host.id = 'axe-host';
      host.innerHTML =
        '<div role="status" aria-live="polite" class="route-loader"><span class="sr-only">Loading the page…</span><div aria-hidden="true" class="route-loader-overlay"><div class="route-loader-medallion"><span class="route-loader-ring"></span></div></div></div>';
      document.body.append(host);
    });
    const results = await new AxeBuilder({ page }).include('#axe-host').withTags(['wcag2a', 'wcag2aa']).analyze();
    expect(results.violations).toEqual([]);
  });
});

test.describe('brand entry loader on internal pages (page mode)', () => {
  for (const path of ['/services', '/documents', '/legal/privacy']) {
    test(`${path}: covers the first frame in navy, keeps content in the DOM, then hides within 1.2 s`, async ({ page }) => {
      await page.addInitScript(() => {
        document.addEventListener('DOMContentLoaded', () => {
          requestAnimationFrame(() => {
            const el = document.querySelector('.brand-entry-loader');
            const style = el ? getComputedStyle(el) : undefined;
            (window as unknown as Record<string, unknown>).__firstFrame = {
              position: style?.position,
              ariaHidden: el?.getAttribute('aria-hidden'),
              mode: document.documentElement.dataset.entryMode ?? null,
              h1: document.querySelector('h1')?.textContent?.length ?? 0,
            };
          });
        });
      });
      await page.goto(path, { waitUntil: 'load' });
      const frame = await page.evaluate(() => (window as unknown as Record<string, unknown>).__firstFrame as Record<string, unknown>);
      expect(frame).toMatchObject({ position: 'fixed', ariaHidden: 'true', mode: 'page' });
      expect(Number(frame.h1)).toBeGreaterThan(0);
      await expect(page.locator('.brand-entry-loader')).toBeHidden({ timeout: 1_500 });
      // Page mode never records the visit, so the home page still plays its own sequence.
      expect(await page.evaluate((k) => sessionStorage.getItem(k), SEEN_KEY)).toBeNull();
    });
  }

  test('plays again on a reload of an internal page and marks the entry as done for a later hero', async ({ page }) => {
    await page.goto('/services', { waitUntil: 'domcontentloaded' });
    await page.reload({ waitUntil: 'domcontentloaded' });
    expect(await page.evaluate(() => document.documentElement.dataset.entryMode)).toBe('page');
    expect(await page.evaluate(() => document.documentElement.dataset.entryDone)).toBe('1');
  });

  test('is hidden by the CSS fail-safe alone when scripts are off', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto('/services', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.brand-entry-loader')).toBeHidden({ timeout: 4_000 });
    await context.close();
  });

  test('never plays under reduced motion', async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: 'reduce' });
    const page = await context.newPage();
    await page.goto('/services', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.brand-entry-loader')).toHaveCSS('display', 'none');
    await context.close();
  });
});
