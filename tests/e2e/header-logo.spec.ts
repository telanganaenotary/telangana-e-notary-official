import { expect, test } from '@playwright/test';

// Header logo (docs/plans/HOME-REDESIGN-2026-12.md, Task 3): the supplied lockup at every width, at
// least 140 px wide (docs/02 §3), never overlapping the menu button or CTA, and no page overflow.

for (const width of [320, 360, 1440] as const) {
  test(`header logo fits at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/', { waitUntil: 'networkidle' });
    const m = await page.evaluate(() => {
      const header = document.querySelector('header.site-header');
      const logo = header?.querySelector('a[aria-label] > svg');
      const right = [...(header?.querySelectorAll('button, a') ?? [])]
        .filter((el) => !el.contains(logo ?? null) && el.getBoundingClientRect().width > 0)
        .map((el) => el.getBoundingClientRect().left);
      const r = logo?.getBoundingClientRect();
      return {
        found: Boolean(logo),
        width: r?.width ?? 0,
        right: r?.right ?? 0,
        nextLeft: right.length ? Math.min(...right) : Infinity,
        scrollWidth: document.documentElement.scrollWidth,
        vw: document.documentElement.clientWidth,
      };
    });
    expect(m.found).toBe(true);
    expect(m.width).toBeGreaterThanOrEqual(140);
    expect(m.right).toBeLessThan(m.nextLeft);
    expect(m.scrollWidth).toBeLessThanOrEqual(m.vw);
  });
}
