import type { Metadata } from "next";
import "./globals.css";
import { fontVariables } from "../fonts";
import { SiteShell } from "@/components/layout/site-shell";
import { common } from "@/content/en/common";

// ROOT LAYOUT #1: public site (structure.md §1).
// 'navigation' makes `next build` fail if any public route adds request-time work
// (cookies(), headers(), uncached fetches, short-lived caches) — tech.md §2, docs/06 §4.
export const ensureStatic = "navigation";

export const metadata: Metadata = {
  title: { default: common.meta.titleDefault, template: common.meta.titleTemplate },
  applicationName: common.meta.applicationName,
  formatDetection: { telephone: false },
  // Not indexable until Day 5 (production domain + metadata templates, docs/06 §2).
  robots: { index: false, follow: false },
};

// Day 10: render <GaConsentDefault /> and <Analytics /> here (docs/04 §10.2). Never in (studio).
export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={fontVariables}>
      <body className="flex min-h-dvh flex-col">
        <SiteShell dict={common}>{children}</SiteShell>
      </body>
    </html>
  );
}
