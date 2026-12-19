import type { Metadata } from "next";
import "./globals.css";
import { fontVariables } from "../fonts";
import { DeferredAnalytics } from "@/components/analytics/deferred-analytics";
import { GaConsentDefault } from "@/components/analytics/ga-consent-default";
import { SiteShell } from "@/components/layout/site-shell";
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

// GA4 (docs/04 10.2): the consent default is a beforeInteractive script and must come from this
// root layout, before gtag.js. <DeferredAnalytics /> mounts <Analytics /> and <WebVitals /> after
// hydration to protect the route-JS budget. Both components render nothing unless
// NEXT_PUBLIC_GA_MEASUREMENT_ID is set. Never in (studio).
export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang={DEFAULT_LOCALE} className={fontVariables}>
      <body className="flex min-h-dvh flex-col">
        <GaConsentDefault />
        <SiteShell dict={common}>{children}</SiteShell>
        <DeferredAnalytics />
      </body>
    </html>
  );
}
