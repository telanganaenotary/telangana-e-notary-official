import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

// Home hero, "The Illuminated Pavilion" (docs/11 Amendment A11): first-screen composition, the
// in-flow crimson underline, the glass stage over the loop video (cards, poster, reduced motion,
// Pause/Play, seamless edges), LCP and accessibility. Layout checks run with reduced motion, so
// every element sits at its final place.

const COPY = {
  eyebrow: 'Across Telangana & for NRIs worldwide',
  title: 'Telangana legal paperwork\u00a0\u2013 at door step.',
  highlight: 'at door step.',
  lead: 'Stamp paper, affidavits, deeds and agreements, arranged over a call and sent to you by India Speed Post or courier.',
  note: 'Any notarisation is done in person before a Notary.',
};

const lines = (page: Page, selector: string) =>
  page.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (!el) return 0;
    // Line boxes of the text only (the highlight and the underline SVG add element rects).
    const tops: number[] = [];
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (!node.textContent?.trim()) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      for (const r of range.getClientRects()) if (r.width > 1) tops.push(Math.round(r.top + r.height / 2));
    }
    return [...new Set(tops)].sort((a, b) => a - b).filter((t, i, all) => i === 0 || t - (all[i - 1] ?? 0) > 8).length;
  }, selector);

test.describe('hero first screen', () => {
  test.use({ reducedMotion: 'reduce' });

  test('renders the client-approved copy verbatim', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    const hero = page.locator('section[aria-labelledby="home-hero"]');
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('h1')).toHaveText(COPY.title);
    await expect(page.locator('h1 em')).toHaveText(COPY.highlight);
    await expect(hero.getByText(COPY.eyebrow, { exact: true })).toBeVisible();
    await expect(hero.getByText(COPY.lead, { exact: true })).toBeVisible();
    await expect(hero.getByRole('link', { name: 'Explore Services' })).toHaveAttribute('href', '/services');
    await expect(hero.getByRole('link', { name: 'Browse Documents', exact: true })).toHaveAttribute('href', '/documents');
    await expect(hero.getByText(COPY.note, { exact: true })).toBeVisible();
    for (const s of ['Phone & WhatsApp Callback', 'Secure Razorpay Payment Link', 'Speed Post Doorstep Delivery']) {
      await expect(hero.getByText(s, { exact: true })).toBeVisible();
    }
    for (const s of ['Online Enquiry', 'Callback', 'Razorpay Link', 'Speed Post Delivery']) {
      await expect(hero.getByText(s, { exact: true })).toBeVisible();
    }
    const width = page.viewportSize()?.width ?? 1280;
    // Below sm (640 px) the face-value and NRI cards are hidden; the face value is in the dock instead.
    for (const s of ['\u20b910\u2013\u20b91,000', 'USA \u00b7 UAE \u00b7 UK \u00b7 Canada']) {
      const card = hero.locator('.hg-card').filter({ hasText: s });
      if (width < 640) await expect(card).toBeHidden();
      else await expect(card).toBeVisible();
    }
    // The caption and the Pause/Play toggle are hidden below md (768 px), shown from md.
    const caption = hero.getByText('Illustration only', { exact: true });
    if (width < 768) await expect(caption).toBeHidden();
    else await expect(caption).toBeVisible();
    // The card labels are uppercase by CSS only; the DOM keeps the approved wording.
    for (const s of ['4-step doorstep workflow', 'NRI desk']) await expect(hero.getByText(s, { exact: true })).toHaveCSS('text-transform', 'uppercase');
    await expect(hero.getByRole('list', { name: '4-step doorstep workflow' }).getByRole('listitem')).toHaveCount(4);
    await expect(hero.getByRole('link', { name: /NRI desk/ })).toHaveAttribute('href', '/nri-services');
    // The phrase is deep crimson (#DC2626) italic on navy; the underline and stamp are #B91C1C.
    await expect(page.locator('h1 em')).toHaveCSS('color', 'rgb(220, 38, 38)');
    await expect(page.locator('h1 em')).toHaveCSS('font-style', 'italic');
    await expect(page.locator('.hg-underline path')).toHaveAttribute('stroke', '#b91c1c');
  });

  for (const width of [360, 390, 768, 1024, 1280, 1440]) {
    test(`the crimson underline is an in-flow block under "at door step." that never touches the lead at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/', { waitUntil: 'networkidle' });
      await page.evaluate(() => document.fonts.ready);
      const m = await page.evaluate(() => {
        const svg = document.querySelector<SVGSVGElement>('.hg-underline');
        const ul = svg?.getBoundingClientRect();
        const h1 = document.querySelector('#home-hero')?.getBoundingClientRect();
        const lead = document.querySelector('.hg-copy h1 + svg + p')?.getBoundingClientRect();
        const range = document.createRange();
        const em = document.querySelector('h1 em');
        range.selectNodeContents(em?.lastChild ?? document.body);
        const phrase = range.getBoundingClientRect();
        const css = svg ? getComputedStyle(svg) : null;
        return {
          ul: ul?.toJSON(),
          h1: h1?.toJSON(),
          lead: lead?.toJSON(),
          phrase: phrase.toJSON(),
          position: css?.position,
          display: css?.display,
          attrs: [svg?.getAttribute('width'), svg?.getAttribute('height')],
          margins: [css?.marginTop, css?.marginBottom],
          between: svg?.previousElementSibling?.tagName === 'H1' && svg?.nextElementSibling?.tagName === 'P',
        };
      });
      // A normal-flow block between the H1 and the lead (never absolutely positioned).
      expect(m.position).toBe('static');
      expect(m.display).toBe('block');
      expect(m.between).toBe(true);
      expect(m.attrs).toEqual(['320', '14']);
      expect(m.margins).toEqual(['6px', '18px']);
      expect(m.ul.height).toBeCloseTo(14, 0);
      // Below the H1 box, hugging the phrase (within 0.4 em of its last line), and >= 14 px clear of the lead.
      expect(m.ul.top).toBeGreaterThanOrEqual(m.h1.bottom);
      expect(m.ul.top - m.phrase.bottom).toBeLessThanOrEqual(0.4 * m.phrase.height);
      expect(m.lead.top - m.ul.bottom).toBeGreaterThanOrEqual(14);
      // It starts under the phrase and stays within it: clamp(210px, 54 % of the column, 340px).
      expect(Math.abs(m.ul.left - m.phrase.left)).toBeLessThanOrEqual(4);
      expect(m.ul.right).toBeLessThanOrEqual(m.phrase.right + 2);
      expect(m.ul.width).toBeGreaterThanOrEqual(209.5);
      expect(m.ul.width).toBeLessThanOrEqual(340.5);
    });
  }

  for (const [width, height] of [[360, 740], [360, 780], [390, 844], [430, 932]] as const) {
    test(`eyebrow, H1, lead, both 48 px actions and the note fit the first screen at ${width}x${height}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.goto('/', { waitUntil: 'networkidle' });
      const boxes = await page.evaluate(() => {
        const hero = document.querySelector('.hg-copy');
        const get = (s: string) => hero?.querySelector(s)?.getBoundingClientRect();
        const ctas = [...(hero?.querySelectorAll('a') ?? [])].map((a) => a.getBoundingClientRect());
        return { h1: get('h1')?.bottom ?? 1e6, note: get('p.mt-3')?.bottom ?? 1e6, ctas: ctas.map((r) => ({ h: r.height, bottom: r.bottom })) };
      });
      expect(boxes.h1).toBeLessThanOrEqual(height);
      expect(boxes.ctas).toHaveLength(2);
      for (const c of boxes.ctas) {
        expect(c.h).toBeGreaterThanOrEqual(48);
        expect(c.bottom).toBeLessThanOrEqual(height);
      }
      expect(boxes.note).toBeLessThanOrEqual(height);
    });
  }

  for (const width of [320, 360, 768, 1024, 1440]) {
    test(`H1 sets in three lines at ${width}px and never overflows`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/', { waitUntil: 'networkidle' });
      await page.evaluate(() => document.fonts.ready);
      expect(await lines(page, '#home-hero')).toBe(3);
      const overflow = await page.evaluate(() => {
        const h1 = document.querySelector('#home-hero');
        return h1 ? h1.scrollWidth - h1.clientWidth : 0;
      });
      expect(overflow).toBeLessThanOrEqual(1);
    });
  }

  for (const width of [360, 1440]) {
    test(`axe finds no violations in the hero or the header at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/', { waitUntil: 'networkidle' });
      const results = await new AxeBuilder({ page }).include('section[aria-labelledby="home-hero"]').include('header.site-header').analyze();
      expect(results.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
    });
  }
});

test.describe('dark glass header', () => {
  test.use({ reducedMotion: 'reduce' });

  for (const width of [360, 1440]) {
    test(`is navy glass with a white wordmark and no overflow at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto('/', { waitUntil: 'networkidle' });
      const m = await page.evaluate(() => {
        const header = document.querySelector<HTMLElement>('header.site-header');
        const word = header?.querySelector('svg g.fill-white');
        return {
          height: header?.getBoundingClientRect().height ?? 0,
          bg: header ? getComputedStyle(header).backgroundColor : '',
          blur: header ? getComputedStyle(header).backdropFilter : '',
          word: word ? getComputedStyle(word).fill : 'missing',
          strip: document.querySelectorAll('[role="note"]').length,
          scrollWidth: document.documentElement.scrollWidth,
          vw: document.documentElement.clientWidth,
        };
      });
      expect(m.height).toBe(width >= 1024 ? 72 : 64);
      expect(m.bg).toMatch(/^(?:rgba\(10, 28, 46, 0\.88\)|oklab|color\()/);
      expect(m.blur).toContain('blur');
      expect(m.word).toBe('rgb(255, 255, 255)');
      expect(m.strip).toBe(0);
      expect(m.scrollWidth).toBeLessThanOrEqual(m.vw);
    });
  }

  test('the 44 px menu opens a dark drawer with 48 px rows at 320px', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto('/', { waitUntil: 'networkidle' });
    const button = page.getByRole('button', { name: 'Menu' });
    const box = await button.boundingBox();
    expect(box?.width).toBeGreaterThanOrEqual(44);
    expect(box?.height).toBeGreaterThanOrEqual(44);
    await button.click();
    await expect(button).toHaveAttribute('aria-expanded', 'true');
    const drawer = page.locator('header nav.nav-panel');
    await expect(drawer).toBeVisible();
    for (const link of await drawer.getByRole('link').all()) expect((await link.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(48);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    await page.keyboard.press('Escape');
    await expect(drawer).toBeHidden();
  });
});

test.describe('hero glass stage layout', () => {
  test.use({ reducedMotion: 'reduce' });
  for (const width of [320, 360, 390, 430, 768, 1024, 1280, 1440, 1920]) {
    test(`cards never cover the stamp-paper band, the crimson stamp or each other at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/', { waitUntil: 'networkidle' });
      await page.evaluate(() => document.fonts.ready);
      // Bring the whole stage on screen (phones stack it under the copy), then hit-test.
      await page.evaluate(() => document.querySelector('.hg-frame')?.scrollIntoView({ block: 'center' }));
      const result = await page.evaluate(() => {
        // Probes in the video's own pixels (1280x720; the box is exactly 16:9, so object-fit adds no
        // crop): inside the printed stamp-paper band, and on the crimson "DRAFT PREPARED" stamp.
        const video = document.querySelector('video');
        const cards = [...document.querySelectorAll<HTMLElement>('.hg-card')];
        const v = video?.getBoundingClientRect();
        const points: [string, number, number][] = [];
        if (v) {
          for (const [x, y] of [[640, 170], [760, 190], [700, 250], [820, 280], [620, 230], [900, 250]] as const) points.push([`band ${x},${y}`, v.left + (x / 1280) * v.width, v.top + (y / 720) * v.height]);
          for (const [x, y] of [[655, 450], [620, 450], [690, 450], [655, 415], [655, 485]] as const) points.push([`stamp ${x},${y}`, v.left + (x / 1280) * v.width, v.top + (y / 720) * v.height]);
        }
        const hits: string[] = [];
        let seen = 0;
        for (const [name, x, y] of points) {
          if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) continue;
          seen += 1;
          const top = document.elementFromPoint(x, y);
          if (top && cards.some((c) => c.contains(top))) hits.push(name);
        }
        const boxes = cards.map((c) => c.getBoundingClientRect());
        for (const [i, a] of boxes.entries()) {
          if (!a.width) hits.push(`card ${i} missing`);
          if (a.left < 0 || a.right > document.documentElement.clientWidth) hits.push(`card ${i} off screen`);
          for (const b of boxes.slice(i + 1)) if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1) hits.push(`card ${i} overlaps another`);
        }
        const copy = document.querySelector('.hg-copy')?.getBoundingClientRect();
        const stacked = innerWidth < 768;
        return {
          hits,
          probes: seen,
          // Phones: all three cards sit below the video. From md they sit inside the video frame.
          placed: boxes.every((c) => (v ? (stacked ? c.top >= v.bottom - 0.5 : c.top >= v.top && c.bottom <= v.bottom) : false)),
          scrollWidth: document.documentElement.scrollWidth,
          vw: document.documentElement.clientWidth,
          // From lg the cards sit beside the copy with at least 24 px between them.
          gap: copy && innerWidth >= 1024 ? Math.min(...boxes.map((c) => c.left)) - copy.right : 99,
        };
      });
      expect(result.probes).toBe(11);
      expect(result.hits).toEqual([]);
      expect(result.placed).toBe(true);
      expect(result.scrollWidth).toBeLessThanOrEqual(result.vw);
      expect(result.gap).toBeGreaterThanOrEqual(24);
    });
  }

  test('three frosted glass cards: light smoky glass, an 18 px blur and a white 28 % rim', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/', { waitUntil: 'networkidle' });
    const cards = page.locator('.hg-card');
    await expect(cards).toHaveCount(3);
    for (const card of await cards.all()) {
      const s = await card.evaluate((el) => {
        const c = getComputedStyle(el);
        return { bg: c.backgroundImage, blur: c.backdropFilter, border: `${c.borderTopWidth} ${c.borderTopColor}`, shadow: c.boxShadow, z: c.zIndex };
      });
      expect(s.bg).toBe('linear-gradient(135deg, rgba(255, 255, 255, 0.14), rgba(255, 255, 255, 0.06))');
      expect(s.blur).toBe('blur(18px) saturate(1.35)');
      expect(s.border).toBe('1px rgba(255, 255, 255, 0.28)');
      expect(s.shadow).toContain('rgba(0, 0, 0, 0.5) 0px 18px 40px -12px');
      expect(s.shadow).toContain('rgba(255, 255, 255, 0.35) 0px 1px 0px 0px inset');
      expect(s.z).toBe('20');
    }
    // Workflow card upper left, face value at the right, NRI desk lower right (docs/plans/hero-preference.png).
    const [file, stamp, nri] = await Promise.all([0, 1, 2].map((i) => cards.nth(i).boundingBox()));
    if (!file || !stamp || !nri) throw new Error('missing card');
    expect(file.x).toBeLessThan(nri.x);
    expect(nri.x).toBeLessThan(stamp.x);
    expect(file.y).toBeLessThan(stamp.y);
    expect(stamp.y).toBeLessThan(nri.y);
  });
});

test.describe('hero video', () => {
  test('is a muted, looping, inline, decorative video with the first frame as its poster', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/', { waitUntil: 'networkidle' });
    const video = page.locator('section[aria-labelledby="home-hero"] video');
    await expect(video).toHaveCount(1);
    const v = await video.evaluate((el: HTMLVideoElement) => ({
      autoplay: el.hasAttribute('autoplay'),
      loop: el.loop,
      muted: el.muted,
      inline: el.hasAttribute('playsinline'),
      preload: el.getAttribute('preload'),
      poster: el.getAttribute('poster'),
      hidden: el.getAttribute('aria-hidden'),
      controls: el.controls,
      tab: el.tabIndex,
      src: el.currentSrc,
      size: [el.videoWidth, el.videoHeight],
      fit: getComputedStyle(el).objectFit,
    }));
    expect(v).toMatchObject({ autoplay: true, loop: true, muted: true, inline: true, preload: 'metadata', poster: '/media/hero-tray-poster.webp', hidden: 'true', controls: false, tab: -1, fit: 'cover' });
    expect(v.src).toMatch(/\/media\/hero-tray-loop\.mp4$/);
    expect(v.size).toEqual([1280, 720]);
    for (const url of ['/media/hero-tray-loop.mp4', '/media/hero-tray-poster.webp']) expect((await page.request.head(url)).status(), url).toBe(200);
    expect((await page.request.head('/video.mp4')).status()).toBe(404);
  });

  test('plays without reduced motion; the 44 px Pause/Play toggle pauses and restarts it', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/', { waitUntil: 'networkidle' });
    const video = page.locator('.hg-video');
    const time = () => video.evaluate((el: HTMLVideoElement) => el.currentTime);
    await expect.poll(() => video.evaluate((el: HTMLVideoElement) => !el.paused && el.currentTime > 0)).toBe(true);
    const toggle = page.locator('section[aria-labelledby="home-hero"]').getByRole('button', { name: 'Pause animation' });
    await expect(toggle).toBeVisible();
    const box = await toggle.boundingBox();
    expect(box?.width).toBeGreaterThanOrEqual(44);
    expect(box?.height).toBeGreaterThanOrEqual(44);
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
    await expect(toggle).toHaveAttribute('title', 'Play animation');
    await expect.poll(() => video.evaluate((el: HTMLVideoElement) => el.paused)).toBe(true);
    const held = await time();
    await page.waitForTimeout(500);
    expect(await time()).toBe(held);
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await expect.poll(async () => (await time()) !== held).toBe(true);
  });

  test('with reduced motion it stays paused on the poster frame and the toggle is hidden', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/', { waitUntil: 'networkidle' });
    await page.waitForTimeout(800);
    const v = await page.locator('.hg-video').evaluate((el: HTMLVideoElement) => ({ paused: el.paused, time: el.currentTime, autoplay: el.autoplay, poster: el.poster }));
    expect(v.paused).toBe(true);
    expect(v.time).toBe(0);
    expect(v.autoplay).toBe(false);
    expect(v.poster).toMatch(/\/media\/hero-tray-poster\.webp$/);
    await expect(page.locator('.hg-toggle')).toHaveCSS('visibility', 'hidden');
    await expect(page.locator('.hg-stage')).not.toHaveAttribute('data-live', '');
  });

  test('melts into the hero with linear edge fades only: no box, no seam, no circle', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/', { waitUntil: 'networkidle' });
    await page.waitForTimeout(500);
    const mask = await page.locator('.hg-video').evaluate((el) => getComputedStyle(el).maskImage);
    expect(mask).toMatch(/^linear-gradient\((?:to right|90deg), rgba\(0, 0, 0, 0\) 0%, rgb\(0, 0, 0\) 18%, rgb\(0, 0, 0\) 92%, rgba\(0, 0, 0, 0\) 100%\), linear-gradient\(/);
    expect(mask).not.toMatch(/radial|circle|ellipse/);
    const video = await page.locator('.hg-video').evaluate((el) => {
      const c = getComputedStyle(el);
      return { border: c.borderTopWidth, radius: c.borderTopLeftRadius, shadow: c.boxShadow, outline: c.outlineStyle };
    });
    expect(video).toEqual({ border: '0px', radius: '0px', shadow: 'none', outline: 'none' });
    // Pixel check on the poster frame with the copy and cards hidden: along rows across the video's
    // left edge and columns across its top and lower-right bottom edges, the 6 px running mean of
    // the colour never steps by more than 4 (a box edge or a colour mismatch would).
    await page.addStyleTag({ content: ':is(.hg-copy, .hg-card, .hg-foot, header), :is(.hg-copy, .hg-card, .hg-foot, header) * { visibility: hidden !important; }' });
    const frame = await page.locator('.hg-frame').boundingBox();
    if (!frame) throw new Error('no frame');
    const png = (await page.screenshot()).toString('base64');
    const steps = await page.evaluate(
      async ({ src, f }) => {
        const img = new Image();
        img.src = `data:image/png;base64,${src}`;
        await img.decode();
        const c = document.createElement('canvas');
        c.width = img.width;
        c.height = img.height;
        const ctx = c.getContext('2d');
        if (!ctx) return ['no canvas'];
        ctx.drawImage(img, 0, 0);
        const lum = (x: number, y: number) => {
          const d = ctx.getImageData(Math.round(x), Math.round(y), 1, 1).data;
          return 0.3 * (d[0] ?? 0) + 0.59 * (d[1] ?? 0) + 0.11 * (d[2] ?? 0);
        };
        const bad: string[] = [];
        const scan = (name: string, at: (t: number) => [number, number], from: number, to: number) => {
          const means: number[] = [];
          for (let t = from; t + 6 <= to; t += 6) {
            let s = 0;
            for (let k = 0; k < 6; k++) s += lum(...at(t + k));
            means.push(s / 6);
          }
          for (let i = 1; i < means.length; i++) if (Math.abs((means[i] ?? 0) - (means[i - 1] ?? 0)) > 4) bad.push(`${name} @${i * 6 + from}`);
        };
        const vw = innerWidth;
        for (const fy of [0.04, 0.12, 0.22, 0.4, 0.6, 0.8, 0.97]) scan(`row ${fy}`, (t) => [t, f.y + fy * f.height], Math.max(0, f.x - 60), f.x + 0.16 * f.width);
        for (const fx of [0.3, 0.45, 0.6, 0.75, 0.88]) if (f.x + fx * f.width < vw) scan(`top col ${fx}`, (t) => [f.x + fx * f.width, t], f.y - 60, f.y + 0.06 * f.height);
        for (const fx of [0.78, 0.82, 0.86]) if (f.x + fx * f.width < vw) scan(`bottom col ${fx}`, (t) => [f.x + fx * f.width, t], f.y + 0.93 * f.height, f.y + f.height + 60);
        return bad;
      },
      { src: png, f: frame },
    );
    expect(steps).toEqual([]);
  });
});

test.describe('hero LCP', () => {
  // Phones meet the video below the fold, so the H1 text is the LCP element. From md the video is
  // in the first screen and paints far more area than any text: the LCP element is then the H1 or
  // the hero video (its preloaded poster), and it must land within 2.5 s.
  for (const [width, height] of [[360, 780], [390, 844], [768, 1024], [1024, 768], [1440, 900]] as const) {
    test(`the LCP element is ${width < 768 ? 'the H1' : 'the H1 or the hero video'} at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.goto('/', { waitUntil: 'load' });
      const lcp = await page.evaluate(
        () =>
          new Promise<{ el: string; at: number }>((resolve) => {
            let last = { el: '', at: 0 };
            new PerformanceObserver((list) => {
              for (const entry of list.getEntries() as (PerformanceEntry & { element?: Element | null })[]) {
                const el = entry.element;
                last = { el: el ? (el.closest('h1') ? 'h1' : el.matches('.hg-video') ? 'video' : `${el.tagName.toLowerCase()}.${String(el.className).slice(0, 40)}`) : 'none', at: entry.startTime };
              }
            }).observe({ type: 'largest-contentful-paint', buffered: true });
            setTimeout(() => resolve(last), 2500);
          }),
      );
      if (width < 768) expect(lcp.el).toBe('h1');
      else expect(['h1', 'video']).toContain(lcp.el);
      expect(lcp.at).toBeLessThan(2500);
    });
  }
});
