import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

// Home FAQ (light architectural glass, 2026-12): six native <details> panels. Click, Enter and
// Space all toggle a panel, the open state turns the index crimson and the orb teal, the section
// passes axe (WCAG 2.1 AA) closed and open, and nothing overflows sideways at 360 px.

const SECTION = 'section[aria-labelledby="home-faq"]';

async function openSection(page: Page, width: number) {
  await page.setViewportSize({ width, height: width < 1024 ? 800 : 900 });
  await page.goto('/', { waitUntil: 'networkidle' });
  const section = page.locator(SECTION);
  await section.scrollIntoViewIfNeeded();
  await page.evaluate(() => document.fonts.ready);
  return section;
}

const axe = (page: Page) => new AxeBuilder({ page }).include(SECTION).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();

test.describe('home FAQ: disclosure panels', () => {
  test.use({ reducedMotion: 'reduce' });

  test('six closed panels; a click opens and closes one', async ({ page }) => {
    const section = await openSection(page, 1440);
    const panels = section.locator('details.faq-item');
    await expect(panels).toHaveCount(6);
    for (const panel of await panels.all()) await expect(panel).not.toHaveAttribute('open', '');

    const first = panels.first();
    const summary = first.locator('summary');
    await expect(summary).toHaveAccessibleName('Is this a government website?');
    const box = await summary.boundingBox();
    expect(box?.height).toBeGreaterThanOrEqual(48);

    await summary.click();
    await expect(first).toHaveAttribute('open', '');
    await expect(first.locator('p')).toBeVisible();
    await summary.click();
    await expect(first).not.toHaveAttribute('open', '');
  });

  test('Enter and Space toggle a focused summary', async ({ page }) => {
    const section = await openSection(page, 1440);
    const panel = section.locator('details.faq-item').nth(2);
    const summary = panel.locator('summary');
    await summary.focus();
    await expect(summary).toBeFocused();

    await page.keyboard.press('Enter');
    await expect(panel).toHaveAttribute('open', '');
    await page.keyboard.press('Enter');
    await expect(panel).not.toHaveAttribute('open', '');

    await page.keyboard.press('Space');
    await expect(panel).toHaveAttribute('open', '');
    await page.keyboard.press('Space');
    await expect(panel).not.toHaveAttribute('open', '');
  });

  test('the open state turns the index crimson and fills the orb with teal-dark', async ({ page }) => {
    const section = await openSection(page, 1440);
    const panel = section.locator('details.faq-item').first();
    const style = () =>
      panel.evaluate((el) => {
        const index = el.querySelector('.faq-index');
        const orb = el.querySelector('.dl-orb');
        return {
          index: index ? getComputedStyle(index).color : '',
          orb: orb ? getComputedStyle(orb).backgroundColor : '',
          chevron: orb ? getComputedStyle(orb).color : '',
          rotate: orb ? getComputedStyle(orb).rotate : '',
        };
      });
    expect(await style()).toEqual({ index: 'rgb(100, 116, 139)', orb: 'rgba(241, 245, 249, 0.9)', chevron: 'rgb(15, 41, 66)', rotate: 'none' });
    await panel.locator('summary').click();
    await expect.poll(style).toEqual({ index: 'rgb(185, 28, 28)', orb: 'rgb(15, 118, 110)', chevron: 'rgb(255, 255, 255)', rotate: '180deg' });
  });
});

test.describe('home FAQ: layout and accessibility', () => {
  test.use({ reducedMotion: 'reduce' });

  for (const width of [1440, 360]) {
    test(`passes axe closed and with a panel open at ${width} px`, async ({ page }) => {
      const section = await openSection(page, width);
      expect((await axe(page)).violations).toEqual([]);
      await section.locator('details.faq-item summary').first().click();
      await expect(section.locator('details.faq-item').first()).toHaveAttribute('open', '');
      expect((await axe(page)).violations).toEqual([]);
    });
  }

  test('no horizontal overflow at 360 px, one column with the rail above the panels', async ({ page }) => {
    const section = await openSection(page, 360);
    await section.locator('details.faq-item summary').first().click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBe(0);
    const rail = await section.locator('.glass-card-light[data-accent="crimson"]').boundingBox();
    const first = await section.locator('details.faq-item').first().boundingBox();
    expect(rail && first && first.y > rail.y + rail.height).toBe(true);
  });
});
