import type { Metadata } from "next";
import Link from "next/link";
import "./(site)/globals.css";
import { fontVariables } from "./fonts";
import { Container } from "@/components/layout/container";
import { SiteShell } from "@/components/layout/site-shell";
import { common } from "@/content/en/common";

// Global 404 for unmatched URLs (experimental.globalNotFound). Two root layouts mean there is
// no shared layout, so this file renders its own <html>, CSS and fonts (docs/01 A14).
// Static, and never loads analytics (docs/04 §10.2). Next adds <meta name="robots" content="noindex">.

export const metadata: Metadata = {
  title: common.meta.titleTemplate.replace("%s", common.notFound.title),
};

export default function GlobalNotFound() {
  return (
    <html lang="en" className={fontVariables}>
      <body className="flex min-h-dvh flex-col">
        <SiteShell dict={common}>
          <Container className="py-12 md:py-20">
            <h1 className="text-h1 font-semibold tracking-[-0.02em] text-navy-900">{common.notFound.title}</h1>
            <p className="mt-4 max-w-prose text-body-lg text-text-secondary">{common.notFound.body}</p>
            <ul className="mt-6 flex flex-col gap-2">
              {common.notFound.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="font-semibold text-teal-700 underline underline-offset-4 hover:text-teal-800">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </Container>
        </SiteShell>
      </body>
    </html>
  );
}
