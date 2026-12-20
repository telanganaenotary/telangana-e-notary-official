import { Noto_Sans, Noto_Serif } from "next/font/google";

// Site fonts (docs/02 §2), shared by the (site) root layout and global-not-found.tsx.
// The (studio) root layout never imports this file.
//
// Self-hosted by next/font, so the CSP keeps `font-src 'self'`. Both are variable fonts loaded
// with their full weight axis (next/font/google accepts only discrete weights or "variable", not
// a "600 800" range). `subsets` lists only what is PRELOADED: latin for both
// families gives the 2 preloaded files budgeted in docs/06 §6. Devanagari and latin-ext still
// load on demand through unicode-range when a page contains those characters.

// Headings: Noto Serif (owner decision, replaces Roboto Slab). Same super-family as the body font,
// and Noto Serif Telugu exists for the Phase 2 /te pages.
export const notoSerif = Noto_Serif({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-noto-serif",
  preload: true,
});

export const notoSans = Noto_Sans({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-noto-sans",
  preload: true,
});

/** Classes for <html>: define the two CSS variables used by the @theme font tokens. */
export const fontVariables = `${notoSerif.variable} ${notoSans.variable}`;
