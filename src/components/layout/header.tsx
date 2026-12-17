import Link from "next/link";
import type { CommonDictionary } from "@/lib/i18n/types";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "./container";
import { MobileNav } from "./mobile-nav";

// Header (docs/02 §4.1): white, sticky, 64 px. Desktop nav + "Start a request" CTA at lg;
// below lg the MobileNav island. Static labels only (tech.md §2).
// The wordmark is a text placeholder until the owner supplies the SVG lockup (docs/02 §3).

export function Header({ dict }: { dict: CommonDictionary["header"] }) {
  return (
    <header className="sticky top-0 z-40 border-b border-border-subtle bg-white">
      <Container className="relative flex h-16 items-center justify-between gap-4">
        <Link href="/" aria-label={dict.homeLabel} className="flex flex-col rounded-control no-underline">
          {/* Brand wordmark: the one permitted hard-coded string (structure.md §4). */}
          <span className="font-display text-lg leading-tight font-extrabold tracking-wide text-navy-900">
            TELANGANA <span className="tracking-normal">eNOTARY</span>
          </span>
          <span aria-hidden="true" className="mt-0.5 h-1 w-full rounded-full bg-teal-brand" />
        </Link>

        <nav aria-label={dict.navLabel} className="hidden lg:block">
          <ul className="flex items-center gap-1">
            {dict.nav.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="inline-flex min-h-12 items-center rounded-control px-3 font-semibold text-text underline-offset-4 hover:underline">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <ButtonLink href={dict.cta.href} className="hidden lg:inline-flex">
          {dict.cta.label}
        </ButtonLink>

        <MobileNav className="lg:hidden" menuLabel={dict.menuLabel} navLabel={dict.navLabel} links={dict.nav} cta={dict.cta} />
      </Container>
    </header>
  );
}
