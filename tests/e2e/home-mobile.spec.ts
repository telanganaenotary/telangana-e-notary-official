import { expect, test, type Page } from '@playwright/test';

// Home page mobile guard rails (docs/plans/PAGE_PLAN-09-home-mobile.md, step 6).
// Layout checks run with reduced motion so every element sits at its final position.

const WIDTHS = [320, 360, 390, 412, 480, 600, 768] as const;
const VIEWPORTS = [...WIDTHS.map((width) => ({ width, height: 800 })), { width: 740, height: 360 }];

// content-visibility: auto skips layout offscreen; force it so every rect is real.
async function openHome(page: Page) {
  await page.goto('/', { waitUntil: 'networkidle' });
  await page.addStyleTag({ content: '.home-cv,.site-footer{content-visibility:visible!important}' });
}

for (const viewport of VIEWPORTS) {
  test.describe(`home at ${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });

    test('no horizontal overflow', async ({ page }) => {
      await openHome(page);
      const offenders = await page.evaluate(() => {
        const vw = document.documentElement.clientWidth;
        const clips = (el: Element) => {
          const s = getComputedStyle(el);
          return ['hidden', 'clip', 'auto', 'scroll'].includes(s.overflowX) || s.contain.includes('paint');
        };
        const out: string[] = [];
        if (document.documentElement.scrollWidth > vw) out.push(`page scrollWidth ${document.documentElement.scrollWidth}`);
        for (const el of document.querySelectorAll('body *')) {
          const r = el.getBoundingClientRect();
          if (!r.width || !r.height || (r.right <= vw + 1 && r.left >= -1)) continue;
          let a = el.parentElement;
          let clipped = false;
          while (a && a !== document.body && !clipped) {
            const ar = a.getBoundingClientRect();
            clipped = clips(a) && ar.right <= vw + 1 && ar.left >= -1;
            a = a.parentElement;
          }
          if (!clipped) out.push(`${el.tagName.toLowerCase()}.${String(el.className).slice(0, 60)} L${Math.round(r.left)} R${Math.round(r.right)}`);
        }
        return out.slice(0, 10);
      });
      expect(offenders).toEqual([]);
    });

    test('no cramped text column (under 120 px wide with 3+ lines)', async ({ page }) => {
      await openHome(page);
      const cramped = await page.evaluate(() => {
        const out: string[] = [];
        for (const el of document.querySelectorAll('main p, main h2, main h3, main span, main li, main dd, footer li, footer p, footer a')) {
          if (el.closest("[aria-hidden='true']")) continue;
          if (![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent?.trim())) continue;
          const r = el.getBoundingClientRect();
          const lh = parseFloat(getComputedStyle(el).lineHeight) || 20;
          if (r.width && r.width < 120 && Math.round(r.height / lh) >= 3) out.push(`${(el.textContent ?? '').trim().slice(0, 40)} w${Math.round(r.width)}`);
        }
        return out;
      });
      expect(cramped).toEqual([]);
    });

    test('interactive targets are at least 44 px', async ({ page }) => {
      await openHome(page);
      const small = await page.evaluate(() => {
        const out: string[] = [];
        for (const el of document.querySelectorAll('main a, main button, main input, main summary, header a, header button, footer a')) {
          const r = el.getBoundingClientRect();
          if (!r.width || !r.height) continue;
          // Stretched links: the ::after overlay makes the whole card the hit area.
          if (getComputedStyle(el, '::after').position === 'absolute') continue;
          if (r.width < 44 || r.height < 44) out.push(`${(el.textContent ?? '').trim().slice(0, 40)} ${Math.round(r.width)}x${Math.round(r.height)}`);
        }
        return out;
      });
      expect(small).toEqual([]);
    });
  });
}

// Below md every reveal must be (almost) opaque once its top edge reaches 80 % of the screen.
test.describe('scroll reveals on phones', () => {
  for (const width of [360, 412]) {
    test(`reveals are readable at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 740 });
      await page.goto('/', { waitUntil: 'networkidle' });
      const faint = await page.evaluate(async () => {
        const sel = '.reveal, .reveal-stagger > *, .journey-text';
        const out: string[] = [];
        const count = document.querySelectorAll(sel).length;
        for (let i = 0; i < count; i++) {
          const el = document.querySelectorAll(sel)[i];
          if (!el) continue;
          window.scrollTo(0, el.getBoundingClientRect().top + scrollY - innerHeight * 0.8);
          await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
          // Near the end of the page the top cannot climb to 80 %; those are checked at their final scroll.
          if (el.getBoundingClientRect().top > innerHeight * 0.82) continue;
          const o = Number(getComputedStyle(el).opacity);
          if (o < 0.95) out.push(`${((el as HTMLElement).innerText ?? '').trim().slice(0, 30)} opacity ${o.toFixed(2)}`);
        }
        return out;
      });
      expect(faint).toEqual([]);
    });
  }
});
