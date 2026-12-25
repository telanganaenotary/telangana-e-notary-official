import type { Metadata } from "next";
import "./globals.css";
import { fontVariables } from "../fonts";
import { DeferredAnalytics } from "@/components/analytics/deferred-analytics";
import { GaConsentDefault } from "@/components/analytics/ga-consent-default";
import { SiteShell } from "@/components/layout/site-shell";
import { BrandEntryLoader } from "@/components/ui/BrandEntryLoader";
import { common } from "@/content/en/common";
import { siteUrl } from "@/lib/env/public";
import { DEFAULT_LOCALE } from "@/lib/i18n/locales";

// ROOT LAYOUT #1: public site (structure.md §1).
// 'navigation' makes `next build` fail if any public route adds request-time work
// (cookies(), headers(), uncached fetches, short-lived caches) — tech.md §2, docs/06 §4.
export const ensureStatic = "navigation";

// Site-wide metadata defaults (docs/06 2). Pages set their own title, description and canonical
// through @/lib/seo/metadata. No phone number appears in any field. `metadataBase` is the canonical
// origin from NEXT_PUBLIC_SITE_URL.
export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: common.meta.titleDefault, template: common.meta.titleTemplate },
  applicationName: common.meta.applicationName,
  formatDetection: { telephone: false },
  openGraph: {
    type: "website",
    siteName: common.meta.applicationName,
    locale: "en_IN",
  },
  robots: { index: true, follow: true },
};

// Brand entry loader (src/styles/motion-and-loader.css): the seal curtain plays for 1.5 s on the
// first page load in a browser tab. This inline script (under 200 bytes) runs in <head>, before the
// body paints:
// - The tab has seen the curtain on an earlier load (ten_entry_seen is already "1"): it sets
//   <html data-entry-seen="1"> at once, so the curtain is skipped and the hero animates at 0 ms.
// - Fresh tab: it records ten_entry_seen="1" now but leaves data-entry-seen unset on this document,
//   so the curtain and the delayed hero entrance (--hero-entry-delay: 1.52 s, home.css) both play.
//   After 3.2 s, when the whole hero choreography has finished, it sets data-entry-done="1". That
//   only zeroes --hero-entry-delay for a hero mounted later by a client-side navigation back to
//   "/", which has no curtain in front of it; on this load it changes nothing visible.
// sessionStorage can throw (blocked storage), which just means the curtain plays every time.
//
// Internal pages (every path except "/"): "page mode". The script sets <html data-entry-mode="page">
// and never touches sessionStorage, so the same seal curtain covers every full load or reload of an
// internal page with an opaque navy backdrop from the first paint (no white flash). Once the document
// is parsed (DOMContentLoaded plus one frame) it sets data-page-ready="1" and fades the curtain out in
// 250 ms with inline styles (kept out of the global stylesheet, which is at its 25 KB budget). A CSS-only fail-safe lifts it by 1.2 s even if this script never gets that far. It also sets
// data-entry-done at once, so a client-side navigation to "/" has no delayed hero (no curtain there).
//
// It is a plain <script> child, not next/script (beforeInteractive scripts run from Next's bootstrap
// queue, after first paint) and not raw HTML injection (reserved for json-ld.tsx). React
// escapes " ' & < > in script text, so the source uses template-literal backticks for its strings.
const ENTRY_SEEN_SCRIPT =
  'try{var d=document.documentElement.dataset;if(location.pathname==`/`){var s=sessionStorage;s.getItem(`ten_entry_seen`)==`1`?d.entrySeen=`1`:(setTimeout(function(){d.entryDone=`1`},3200),s.setItem(`ten_entry_seen`,`1`))}else{d.entryMode=`page`;d.entryDone=`1`;var r=function(){requestAnimationFrame(function(){d.pageReady=`1`;var e=document.querySelector(`.brand-entry-loader`);if(e)e.style.cssText=`opacity:0;pointer-events:none;transition:opacity .25s`})};document.readyState==`loading`?addEventListener(`DOMContentLoaded`,r):r()}}catch(e){}';

// GA4 (docs/04 10.2): the consent default is a beforeInteractive script and must come from this
// root layout, before gtag.js. <DeferredAnalytics /> mounts <Analytics /> and <WebVitals /> after
// hydration to protect the route-JS budget. Both components render nothing unless
// NEXT_PUBLIC_GA_MEASUREMENT_ID is set. Never in (studio).
//
// suppressHydrationWarning: the entry-seen script may add data-entry-seen / data-entry-done to <html> before React hydrates.
// data-scroll-behavior="smooth" pairs with `html { scroll-behavior: smooth }` (globals.css): Next.js
// turns smooth scrolling off for the instant of a route change and keeps it for in-page anchors.
export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang={DEFAULT_LOCALE} className={fontVariables} data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <script>{ENTRY_SEEN_SCRIPT}</script>
      </head>
      <body className="flex min-h-dvh flex-col">
        <BrandEntryLoader />
        <GaConsentDefault />
        <SiteShell dict={common}>{children}</SiteShell>
        <DeferredAnalytics />
      </body>
    </html>
  );
}
