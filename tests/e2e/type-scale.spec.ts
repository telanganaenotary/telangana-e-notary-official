import { expect, test } from '@playwright/test';

// Type scale guard (docs/plans/HOME-REDESIGN-2026-12.md, Task 2): the larger Fraunces headings must
// not push any page wider than the viewport. Reduced motion keeps every element at its final place.

const PAGES = ['/', '/services', '/services/e-bond-paper', '/documents', '/nri-services'] as const;
const WIDTHS = [320, 768, 1440] as const;

for (const width of WIDTHS) {
  test.describe(`type scale at ${width}px`, () => {
    test.use({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });

    for (const path of PAGES) {
      test(`${path} has no horizontal overflow`, async ({ page }) => {
        await page.goto(path, { waitUntil: 'networkidle' });
        await page.addStyleTag({ content: '.home-cv,.cv-auto,.site-footer{content-visibility:visible!important}' });
        await page.evaluate(() => document.fonts.ready);
        const result = await page.evaluate(() => {
          const vw = document.documentElement.clientWidth;
          const headings = [...document.querySelectorAll('h1, h2, h3')]
            .filter((el) => {
              const r = el.getBoundingClientRect();
              // Visually hidden headings (sr-only) are 1 px boxes by design.
              if (r.width <= 1 || r.height <= 1) return false;
              return r.right > vw + 1 || r.left < -1 || el.scrollWidth > el.clientWidth + 1;
            })
            .map((el) => (el.textContent ?? '').trim().slice(0, 40));
          return { scrollWidth: document.documentElement.scrollWidth, vw, headings };
        });
        expect(result.scrollWidth, `page scrollWidth at ${width}`).toBeLessThanOrEqual(result.vw);
        expect(result.headings).toEqual([]);
      });
    }
  });
}
