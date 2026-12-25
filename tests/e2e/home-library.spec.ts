import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

// Document library & MeeSeva (Stitch "Document Library & MeeSeva", 2026-12): two frosted glass
// cards, 7/5 from lg. The left card's inset stage plays the 3-clip reel (vv1 -> vv2 -> vv3 -> vv1)
// in the DocumentReelPlayer island: two stacked video slots crossfade, the reel loads only near the
// viewport, the Pause/Play toggle carries aria-pressed, and reduced motion shows the first frame
// with the toggle ready to play. The section passes axe (WCAG 2.1 AA) with no horizontal overflow.

const SECTION = 'section[aria-labelledby="home-library"]';
const STAGE = `${SECTION} .dl-stage`;
const PAUSE = 'Pause document preparation video';
const PLAY = 'Play document preparation video';

async function openSection(page: Page, width: number) {
  await page.setViewportSize({ width, height: width < 1024 ? 800 : 900 });
  await page.goto('/', { waitUntil: 'networkidle' });
  const section = page.locator(SECTION);
  await section.scrollIntoViewIfNeeded();
  await page.locator(STAGE).scrollIntoViewIfNeeded();
  await page.evaluate(() => document.fonts.ready);
  return section;
}

/** The front slot: its clip file name, whether it is playing, and how far it has decoded. */
const frontClip = (page: Page) =>
  page.locator(`${STAGE} video[data-front]`).evaluate((v: HTMLVideoElement) => ({
    clip: v.currentSrc.split('/').pop() ?? '',
    playing: !v.paused,
    ready: v.readyState,
  }));

/** Plays both slots 4x faster, so a full cycle fits in a test (load() resets playbackRate). */
const fastForward = (page: Page) =>
  page.locator(STAGE).evaluate((stage) => {
    for (const v of stage.querySelectorAll('video')) {
      v.defaultPlaybackRate = 4;
      v.playbackRate = 4;
    }
  });

test.describe('document library: reel', () => {
  test.use({ reducedMotion: 'no-preference' });

  test('waits for the viewport, then cycles vv1 -> vv2 -> vv3 -> vv1 with no errors', async ({ page }) => {
    const errors: string[] = [];
    const bad: string[] = [];
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('response', (r) => r.url().includes('/video/') && r.status() >= 400 && bad.push(`${r.status()} ${r.url()}`));
    const requested: string[] = [];
    page.on('request', (r) => r.url().includes('/video/') && requested.push(r.url()));

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/', { waitUntil: 'networkidle' });
    // Far above the stage: no clip requested yet, no sources attached.
    expect(requested).toEqual([]);
    expect(await page.locator(`${STAGE} video[src]`).count()).toBe(0);

    await page.locator(STAGE).scrollIntoViewIfNeeded();
    await expect.poll(async () => (await frontClip(page)).playing, { timeout: 15_000 }).toBe(true);
    expect((await frontClip(page)).clip).toBe('vv1.mp4');
    await fastForward(page);
    await expect(page.locator(STAGE).locator('[data-clip]')).toHaveAttribute('data-clip', '1');

    const order = ['vv2.mp4', 'vv3.mp4', 'vv1.mp4'];
    for (const [i, clip] of order.entries()) {
      await expect.poll(async () => (await frontClip(page)).clip, { timeout: 30_000 }).toBe(clip);
      await fastForward(page);
      await expect(page.locator(`${STAGE} [data-clip]`)).toHaveAttribute('data-clip', String(((i + 1) % 3) + 1));
      // Exactly one slot is in front, and it has a decoded frame (no blank frame on the swap).
      expect(await page.locator(`${STAGE} video[data-front]`).count()).toBe(1);
      expect((await frontClip(page)).ready).toBeGreaterThanOrEqual(2);
    }
    // The crossfade is opacity only, 450 ms.
    const fade = await page.locator(`${STAGE} video`).first().evaluate((v) => getComputedStyle(v).transition);
    expect(fade).toContain('opacity 0.45s');
    expect(bad).toEqual([]);
    expect(errors).toEqual([]);
  });

  test('the toggle pauses and resumes the reel with aria-pressed', async ({ page }) => {
    await openSection(page, 1440);
    await expect.poll(async () => (await frontClip(page)).playing, { timeout: 15_000 }).toBe(true);
    const toggle = page.locator(SECTION).getByRole('button', { name: PAUSE });
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    const box = await toggle.boundingBox();
    expect(box?.width).toBeGreaterThanOrEqual(44);
    expect(box?.height).toBeGreaterThanOrEqual(44);

    await toggle.click();
    const play = page.locator(SECTION).getByRole('button', { name: PLAY });
    await expect(play).toHaveAttribute('aria-pressed', 'true');
    await expect.poll(async () => (await frontClip(page)).playing).toBe(false);
    const at = await page.locator(`${STAGE} video[data-front]`).evaluate((v: HTMLVideoElement) => v.currentTime);
    await page.waitForTimeout(600);
    expect(await page.locator(`${STAGE} video[data-front]`).evaluate((v: HTMLVideoElement) => v.currentTime)).toBe(at);

    await play.click();
    await expect(page.locator(SECTION).getByRole('button', { name: PAUSE })).toHaveAttribute('aria-pressed', 'false');
    await expect.poll(async () => (await frontClip(page)).playing).toBe(true);
  });

  test('pauses once scrolled away', async ({ page }) => {
    await openSection(page, 1440);
    await expect.poll(async () => (await frontClip(page)).playing, { timeout: 15_000 }).toBe(true);
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect.poll(async () => (await frontClip(page)).playing).toBe(false);
  });
});

test.describe('document library: reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('shows the first frame of vv1, does not autoplay, and plays on request', async ({ page }) => {
    await openSection(page, 1440);
    await expect.poll(async () => (await frontClip(page)).ready, { timeout: 15_000 }).toBeGreaterThanOrEqual(2);
    const first = await frontClip(page);
    expect(first.clip).toBe('vv1.mp4');
    expect(first.playing).toBe(false);
    // Only the first clip is attached until the visitor opts in.
    expect(await page.locator(`${STAGE} video[src]`).count()).toBe(1);
    const play = page.locator(SECTION).getByRole('button', { name: PLAY });
    await expect(play).toHaveAttribute('aria-pressed', 'true');
    await page.waitForTimeout(800);
    expect((await frontClip(page)).playing).toBe(false);

    await play.click();
    await expect(page.locator(SECTION).getByRole('button', { name: PAUSE })).toHaveAttribute('aria-pressed', 'false');
    await expect.poll(async () => (await frontClip(page)).playing).toBe(true);
  });
});

test.describe('document library: layout and accessibility', () => {
  test.use({ reducedMotion: 'reduce' });

  for (const width of [1440, 1024, 360]) {
    test(`passes axe and fits the viewport at ${width}px`, async ({ page }) => {
      const section = await openSection(page, width);
      await expect.poll(async () => (await frontClip(page)).ready, { timeout: 15_000 }).toBeGreaterThanOrEqual(2);
      const axe = await new AxeBuilder({ page }).include(SECTION).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
      expect(axe.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);

      const m = await section.evaluate((root) => {
        const rect = (el: Element | null) => el?.getBoundingClientRect() ?? new DOMRect();
        const cards = [...root.querySelectorAll('article')].map((a) => rect(a));
        const card = rect(root.querySelector('article'));
        const stage = rect(root.querySelector('.dl-stage'));
        return {
          overflow: document.documentElement.scrollWidth - window.innerWidth,
          cardsInside: cards.every((r) => r.left >= 0 && r.right <= window.innerWidth),
          heights: cards.map((r) => Math.round(r.height)),
          bottoms: cards.map((r) => Math.round(r.bottom)),
          sideBySide: cards.length === 2 && Math.abs((cards[0]?.top ?? 0) - (cards[1]?.top ?? 1)) < 1,
          stageInset: stage.left - card.left >= 12 && card.right - stage.right >= 12 && stage.top - card.top >= 12,
          stageH: Math.round(stage.height),
        };
      });
      expect(m.overflow).toBe(0);
      expect(m.cardsInside).toBe(true);
      expect(m.stageInset).toBe(true);
      if (width >= 1024) {
        expect(m.sideBySide).toBe(true);
        expect(m.heights[0]).toBe(m.heights[1]);
        expect(m.bottoms[0]).toBe(m.bottoms[1]);
        expect(m.stageH).toBeGreaterThanOrEqual(225);
        expect(m.stageH).toBeLessThanOrEqual(245);
      } else {
        expect(m.sideBySide).toBe(false);
        expect(m.stageH).toBe(190);
      }
    });
  }
});
