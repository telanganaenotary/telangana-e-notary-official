#!/usr/bin/env node
// Screenshot set for the home redesign (docs/plans/HOME-REDESIGN-2026-12.md). Dev tool, not a gate.
//
//   node scripts/home-screens.mjs <step> [baseUrl] [paths...]
//   e.g. node scripts/home-screens.mjs task1 http://localhost:3100 / /services
//
// Writes docs/plans/screens/11-type-and-hero/<step>/<page>-<width>-{top,full}.png. Run against a
// production server (`npm run build` then `npx next start -p 3100`). Reduced motion is emulated, so
// every element sits at its final position. PLAYWRIGHT_CHROMIUM_PATH works as in playwright.config.ts.

import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "@playwright/test";

const [step = "adhoc", baseUrl = "http://localhost:3100", ...rest] = process.argv.slice(2);
const paths = rest.length ? rest : ["/"];
const WIDTHS = [320, 360, 768, 1024, 1440];
const outDir = join(process.cwd(), "docs", "plans", "screens", "11-type-and-hero", step);
mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined });
try {
  for (const path of paths) {
    const name = path === "/" ? "home" : path.replace(/^\//, "").replace(/\//g, "_");
    for (const width of WIDTHS) {
      const height = width >= 1024 ? 900 : width === 768 ? 1024 : 740;
      const ctx = await browser.newContext({ viewport: { width, height }, reducedMotion: "reduce", deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      await page.goto(new URL(path, baseUrl).toString(), { waitUntil: "networkidle" });
      await page.addStyleTag({ content: ".home-cv,.site-footer{content-visibility:visible!important}" });
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({ path: join(outDir, `${name}-${width}-top.png`) });
      if (process.env.FULL) await page.screenshot({ path: join(outDir, `${name}-${width}-full.png`), fullPage: true });
      await ctx.close();
    }
  }
} finally {
  await browser.close();
}
console.log(`home-screens: wrote ${outDir}`);
