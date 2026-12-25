import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

// All 9 services strip (Stitch "All 9 Services 3D Glass Strip", 2026-12): two tracks of glass
// capsules that glide left to right in CSS. Hover/focus pauses a track, the Pause/Play island sets
// data-paused on both, reduced motion stops everything and lets the viewport scroll, and the band
// passes axe (WCAG 2.1 AA) with no horizontal page overflow.

const SECTION = 'section[aria-labelledby="home-service-strip"]';
const KEYS = [
  'e-bond-paper',
  'notarise-now',
  'document-drafting',
  'affidavit',
  'meeseva-application',
  'legal-suggestion',
  'hire-an-advocate',
  'advocate-notice',
  'pan-card',
];

async function openStrip(page: Page, width: number) {
  await page.setViewportSize({ width, height: width < 1024 ? 800 : 900 });
  await page.goto('/', { waitUntil: 'networkidle' });
  const section = page.locator(SECTION);
  await section.scrollIntoViewIfNeeded();
  await page.evaluate(() => document.fonts.ready);
  return section;
}

/** Play state of each track's glide ("none" when it has no animation). */
const trackStates = (page: Page) =>
  page.locator(`${SECTION} .svs-track`).evaluateAll((tracks) => tracks.map((t) => t.getAnimations()[0]?.playState ?? 'none'));

test.describe('service strip: motion', () => {
  test.use({ reducedMotion: 'no-preference' });

  test('both tracks glide; hovering one pauses only that one; the toggle pauses both', async ({ page }) => {
    await openStrip(page, 1440);
    await expect.poll(() => trackStates(page)).toEqual(['running', 'running']);
    const durations = await page.locator(`${SECTION} .svs-track`).evaluateAll((ts) => ts.map((t) => getComputedStyle(t).animationDuration));
    expect(durations).toEqual(['36s', '52s']);

    // The capsules move, so hover by coordinates (Playwright's stability wait would never settle).
    const row = await page.locator(`${SECTION} .svs-t1`).evaluate((t) => {
      const b = t.getBoundingClientRect();
      return { y: b.top + b.height / 2 };
    });
    await page.mouse.move(720, row.y);
    await expect.poll(() => trackStates(page)).toEqual(['paused', 'running']);
    await page.mouse.move(5, 5);

    const toggle = page.getByRole('button', { name: 'Pause service strip animation' });
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    const box = await toggle.boundingBox();
    expect(box?.width).toBeGreaterThanOrEqual(44);
    expect(box?.height).toBeGreaterThanOrEqual(44);
    await toggle.click();
    await page.mouse.move(5, 5);
    await expect(page.locator(`${SECTION} .svs-motion`)).toHaveAttribute('data-paused', 'true');
    const play = page.getByRole('button', { name: 'Play service strip animation' });
    await expect(play).toHaveAttribute('aria-pressed', 'true');
    await expect.poll(() => trackStates(page)).toEqual(['paused', 'paused']);

    await play.click();
    await page.mouse.move(5, 5);
    await expect(page.locator(`${SECTION} .svs-motion`)).toHaveAttribute('data-paused', 'false');
    await expect.poll(() => trackStates(page)).toEqual(['running', 'running']);
  });

  test('keyboard meets each service once, and every focused capsule is on screen', async ({ page }) => {
    await openStrip(page, 1440);
    await page.locator(SECTION).getByRole('link', { name: /Compare all 9 services/ }).focus();
    const seen: { service: string | null; inside: boolean }[] = [];
    for (let i = 0; i < KEYS.length; i += 1) {
      await page.keyboard.press('Tab');
      // Let the hover/focus transition settle before measuring.
      await page.waitForTimeout(260);
      seen.push(
        await page.evaluate(() => {
          const el = document.activeElement as HTMLElement | null;
          const r = el?.getBoundingClientRect() ?? new DOMRect();
          const viewport = el?.closest('.svs-viewport');
          // While a capsule has keyboard focus the edge fade is lifted, so the whole window counts.
          const unmasked = viewport ? getComputedStyle(viewport).maskImage === 'none' : false;
          return { service: el?.getAttribute('data-service') ?? null, inside: unmasked && r.left >= 0 && r.right <= window.innerWidth };
        }),
      );
    }
    expect(seen.map((s) => s.service)).toEqual(KEYS);
    expect(seen.filter((s) => !s.inside)).toEqual([]);
  });
});

test.describe('service strip: reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('nothing glides, the clones and the toggle are gone, and the viewport scrolls to all 9', async ({ page }) => {
    await openStrip(page, 360);
    expect(await trackStates(page)).toEqual(['none', 'none']);
    await expect(page.locator(`${SECTION} button`)).toBeHidden();
    const clonesShown = await page.locator(`${SECTION} .svs-clone`).evaluateAll((cs) => cs.filter((c) => getComputedStyle(c).display !== 'none').length);
    expect(clonesShown).toBe(0);

    const viewport = page.locator(`${SECTION} .svs-viewport`);
    const scroll = await viewport.evaluate((el) => ({ overflowX: getComputedStyle(el).overflowX, scrollable: el.scrollWidth > el.clientWidth }));
    expect(scroll).toEqual({ overflowX: 'auto', scrollable: true });
    await viewport.evaluate((el) => el.scrollTo({ left: el.scrollWidth }));
    const last = page.locator(`${SECTION} .svs-set:not(.svs-clone) a[data-service="pan-card"]`);
    await expect(last).toBeInViewport();
  });
});

test.describe('service strip: layout, images and accessibility', () => {
  test.use({ reducedMotion: 'reduce' });

  for (const width of [1440, 1024, 360]) {
    test(`passes axe, loads all 9 WebP medallions and fits the viewport at ${width}px`, async ({ page }) => {
      const section = await openStrip(page, width);
      const axe = await new AxeBuilder({ page }).include(SECTION).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
      expect(axe.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);

      // Every real medallion decodes (forced eager, since off-screen capsules are lazy).
      const images = await section.evaluate(async (root) => {
        const imgs = [...root.querySelectorAll<HTMLImageElement>('.svs-set:not(.svs-clone) img')];
        for (const img of imgs) img.loading = 'eager';
        await Promise.all(imgs.map((img) => img.decode().catch(() => undefined)));
        return imgs.map((img) => ({ src: img.getAttribute('src'), ok: img.complete && img.naturalWidth > 0 }));
      });
      expect(images).toHaveLength(9);
      expect(images.filter((i) => !i.ok)).toEqual([]);
      for (const { src } of images) {
        const res = await page.request.get(src ?? '');
        expect(res.ok(), src ?? '').toBe(true);
        expect(res.headers()['content-type']).toBe('image/webp');
      }

      const m = await section.evaluate((root) => {
        const cs = getComputedStyle(root);
        const caps = [...root.querySelectorAll<HTMLElement>('.svs-t1 .svs-set:not(.svs-clone) .svs-cap')];
        return {
          overflow: document.documentElement.scrollWidth - window.innerWidth,
          padTop: parseFloat(cs.paddingTop),
          padBottom: parseFloat(cs.paddingBottom),
          capHeight: Math.round(caps[0]?.getBoundingClientRect().height ?? 0),
          capRadius: caps[0] ? getComputedStyle(caps[0]).borderTopLeftRadius : '',
        };
      });
      expect(m.overflow).toBe(0);
      expect(m.capRadius).toBe('9999px');
      if (width >= 1024) {
        // 48 / 56: the reeded veil above adds its dark half to the top; the viewport's own bottom
        // padding (shadow room) evens out the optical bottom gap.
        expect([m.padTop, m.padBottom]).toEqual([48, 56]);
        expect(m.capHeight).toBe(86);
      } else {
        expect([m.padTop, m.padBottom]).toEqual([32, 44]);
        expect(m.capHeight).toBe(74);
      }
    });
  }
});
