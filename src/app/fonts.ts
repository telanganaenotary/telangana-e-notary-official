import { Fraunces, Geist } from "next/font/google";

// Site fonts (docs/plans/HOME-REDESIGN-2026-12.md §C, replaces Noto Serif + Noto Sans), shared by
// the (site) root layout and global-not-found.tsx. The (studio) root layout never imports this file.
//
// Self-hosted by next/font, so the CSP keeps `font-src 'self'`. Both are OFL variable fonts loaded
// with their full weight axis. `subsets` lists only what is PRELOADED: latin for both families gives
// the 2 preloaded files budgeted in docs/06 A6 (≤ 120 KB, asserted by scripts/check-budgets.mjs).
// latin-ext (which holds ₹ U+20B9) and the other subsets still load on demand through unicode-range
// when a page contains those characters.
//
// Phase 2 /te pages: neither family covers Telugu; those pages add Noto Serif Telugu and Noto Sans
// Telugu as the Telugu faces in the same CSS variables' fallback chains.

// Display (H1–H3 and text drawn inside the SVG art): Fraunces with its optical-size axis, so large
// headings get the sharper high-contrast cut. SOFT and WONK are not requested, so they stay at their
// defaults (0): no rounded terminals and no "wonky" alternate letters.
export const fraunces = Fraunces({
  subsets: ["latin"],
  axes: ["opsz"],
  display: "swap",
  variable: "--font-fraunces",
  preload: true,
});

// Body and UI: Geist.
export const geist = Geist({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-geist",
  preload: true,
});

/** Classes for <html>: define the two CSS variables used by the @theme font tokens. */
export const fontVariables = `${fraunces.variable} ${geist.variable}`;
