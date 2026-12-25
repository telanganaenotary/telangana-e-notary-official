import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

// Who we work with (Stitch "Who We Work With", 2026-12): the daylight / midnight glass diptych.
// The NRI globe loops inside the SceneLoop island with a Pause/Play toggle (WCAG 2.2.2), pauses
// itself under reduced motion, and the section passes axe (WCAG 2.1 AA) with no horizontal overflow.

const SECTION = 'section[aria-labelledby="home-audiences"]';

async function openSection(page: Page, width: number) {
  await page.setViewportSize({ width, height: width < 1024 ? 800 : 900 });
  await page.goto('/', { waitUntil: 'networkidle' });
  const section = page.locator(SECTION);
  await section.scrollIntoViewIfNeeded();
  await page.locator(`${SECTION} .scene-loop`).scrollIntoViewIfNeeded();
  await page.evaluate(() => document.fonts.ready);
  return section;
}

/** Play states of the globe's running animations. */
const globeStates = (page: Page) =>
  page.locator(`${SECTION} .scene-loop`).evaluate((el) => el.getAnimations({ subtree: true }).map((a) => a.playState));

test.describe('who we work with: globe motion', () => {
  test.use({ reducedMotion: 'no-preference' });

  test('the Pause/Play toggle pauses and resumes the routes and the beacon', async ({ page }) => {
    await openSection(page, 1440);
    const loop = page.locator(`${SECTION} .scene-loop`);
    await expect(loop).toHaveAttribute('data-live', '');
    const toggle = page.locator(SECTION).getByRole('button', { name: 'Pause animation' });
    await expect(toggle).toBeVisible();
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    const box = await toggle.boundingBox();
    expect(box?.width).toBeGreaterThanOrEqual(44);
    expect(box?.height).toBeGreaterThanOrEqual(44);
    await expect.poll(async () => (await globeStates(page)).filter((s) => s === 'running').length).toBeGreaterThan(0);

    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
    await expect(toggle).toHaveAttribute('title', 'Play animation');
    await expect(loop).toHaveAttribute('data-paused', '');
    await expect.poll(async () => (await globeStates(page)).every((s) => s === 'paused')).toBe(true);

    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await expect.poll(async () => (await globeStates(page)).some((s) => s === 'running')).toBe(true);
  });

  test('the call-back dot breathes only while the daylight card is hovered', async ({ page }) => {
    await openSection(page, 1440);
    const halo = () => page.locator(`${SECTION} .aud-breath`).evaluate((el) => getComputedStyle(el, '::before').animationName);
    expect(await halo()).toBe('none');
    await page.locator(`${SECTION} .aud-day`).hover();
    await expect.poll(halo).toBe('aud-breath');
  });
});

test.describe('who we work with: reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('the globe is the still picture, the toggle is hidden and nothing in the section animates', async ({ page }) => {
    await openSection(page, 1440);
    await page.locator(`${SECTION} .aud-day`).hover();
    const result = await page.evaluate((sel) => {
      const section = document.querySelector(sel);
      const loop = section?.querySelector<HTMLElement>('.scene-loop');
      const toggle = section?.querySelector('.scene-toggle');
      return {
        live: loop?.hasAttribute('data-live') ?? true,
        toggle: toggle ? getComputedStyle(toggle).visibility : 'missing',
        animations: (loop?.getAnimations({ subtree: true }) ?? []).length,
        breath: getComputedStyle(section?.querySelector('.aud-breath') ?? document.body, '::before').animationName,
      };
    }, SECTION);
    expect(result).toEqual({ live: false, toggle: 'hidden', animations: 0, breath: 'none' });
  });
});

test.describe('who we work with: layout and accessibility', () => {
  test.use({ reducedMotion: 'reduce' });

  for (const width of [1440, 1024, 360]) {
    test(`passes axe and fits the viewport at ${width}px`, async ({ page }) => {
      const section = await openSection(page, width);
      const axe = await new AxeBuilder({ page }).include(SECTION).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
      expect(axe.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);

      const m = await section.evaluate((root) => {
        const rect = (el: Element | null) => el?.getBoundingClientRect() ?? new DOMRect();
        const cards = [...root.querySelectorAll('article')].map((a) => rect(a));
        const ctas = [...root.querySelectorAll('article .mt-auto a')].map((a) => rect(a));
        const toggle = rect(root.querySelector('.scene-toggle'));
        const pill = [...root.querySelectorAll('.aud-smoke-lit')].map((p) => rect(p)).find((r) => r.width > 0) ?? new DOMRect();
        const gap = Math.max(toggle.left - pill.right, toggle.top - pill.bottom, pill.left - toggle.right, pill.top - toggle.bottom);
        return {
          overflow: document.documentElement.scrollWidth - window.innerWidth,
          cardsInside: cards.every((r) => r.left >= 0 && r.right <= window.innerWidth),
          heights: cards.map((r) => Math.round(r.height)),
          ctaBottoms: ctas.map((r) => Math.round(r.bottom)),
          sideBySide: cards.length === 2 && Math.abs((cards[0]?.top ?? 0) - (cards[1]?.top ?? 1)) < 1,
          pillToToggleGap: Math.round(gap),
        };
      });
      expect(m.overflow).toBe(0);
      expect(m.cardsInside).toBe(true);
      expect(m.pillToToggleGap).toBeGreaterThanOrEqual(8);
      if (width >= 1024) {
        expect(m.sideBySide).toBe(true);
        expect(m.heights[0]).toBe(m.heights[1]);
        expect(m.ctaBottoms[0]).toBe(m.ctaBottoms[1]);
      } else {
        expect(m.sideBySide).toBe(false);
      }
    });
  }
});
