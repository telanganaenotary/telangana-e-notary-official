import { Fraunces, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";

// Site fonts (docs/02 §2), shared by the (site) root layout and global-not-found.tsx. The (studio)
// root layout never imports this file.
//
// Self-hosted by next/font, so the CSP keeps `font-src 'self'`. All three are OFL variable fonts loaded
// with their full weight axis. `subsets` lists only what is PRELOADED: latin for Fraunces and Plus
// Jakarta Sans gives the 2 preloaded files budgeted in docs/06 §6 (≤ 120 KB, asserted by
// scripts/check-budgets.mjs). JetBrains Mono is not preloaded: it is used only for figures (fees,
// stamp duty, face values), so the browser fetches it when a page renders `font-mono` text.
// latin-ext (which holds ₹ U+20B9) and the other subsets load on demand through unicode-range.
//
// Phase 2 /te pages: none of these families covers Telugu; those pages add Noto Serif Telugu and
// Noto Sans Telugu as the Telugu faces in the same CSS variables' fallback chains.

// Display (page titles, hero headers, service card titles, text inside SVG art): Fraunces with its
// optical-size axis, so large headings get the sharper high-contrast cut. SOFT and WONK are not
// requested, so they stay at their defaults (0): no rounded terminals and no "wonky" alternates.
export const fraunces = Fraunces({
  subsets: ["latin"],
  axes: ["opsz"],
  display: "swap",
  variable: "--font-fraunces",
  preload: true,
});

// UI and body (sub-headers, pills, navigation, forms, running text): Plus Jakarta Sans.
export const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-jakarta",
  preload: true,
});

// Figures (stamp duty, fees, face values, badge metrics): JetBrains Mono, loaded on demand.
export const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-jetbrains-mono",
  preload: false,
});

/** Classes for <html>: define the CSS variables used by the @theme font tokens. */
export const fontVariables = `${fraunces.variable} ${jakarta.variable} ${jetbrainsMono.variable}`;
