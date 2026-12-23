import Link from "next/link";
import type { CommonDictionary } from "@/lib/i18n/types";
import { ButtonLink } from "@/components/ui/button";
import { BrandLogo } from "./brand-logo";
import { Container } from "./container";
import { MobileNav } from "./mobile-nav";

// Header (docs/02 §4.1, docs/11 D1): white, sticky, 64 px. Nothing in it animates on load (it is
// above the fold); its bottom hairline and a soft shadow live in .site-header::after (motion.css),
// which fades them in over the first 8 px of scroll where scroll timelines are supported.
// Logo (docs/11 D3 as amended, docs/plans/HOME-REDESIGN-2026-12.md Task 3): the supplied lockup
// (seal + wordmark + teal bar) at every width, 44 px tall = 144 px wide, above the 140 px minimum
// in docs/02 §3. It fits beside the 44 px Menu button at 320 px. The link's aria-label names the
// brand; the SVG is decorative. Desktop nav + "Start a request" at lg; below lg the MobileNav island.
// Static labels only (tech.md §2).

export function Header({ dict }: { dict: CommonDictionary["header"] }) {
  return (
    <header className="site-header sticky top-0 z-40 bg-white">
      <Container className="relative flex h-16 items-center justify-between gap-4">
        <Link href="/" aria-label={dict.homeLabel} className="flex min-h-11 shrink-0 items-center rounded-control">
          <BrandLogo className="h-11 w-auto" />
        </Link>

        <nav aria-label={dict.navLabel} className="hidden lg:block">
          <ul className="flex items-center gap-1">
            {dict.nav.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="ink-underline inline-flex min-h-12 items-center rounded-control px-3 font-semibold text-text">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {/* max-lg:hidden, not `hidden lg:inline-flex`: ButtonLink always sets inline-flex, which Tailwind
            emits after `hidden`, so `hidden` alone never hid the CTA on small screens. */}
        <ButtonLink href={dict.cta.href} className="btn-ink max-lg:hidden">
          {dict.cta.label}
        </ButtonLink>

        <MobileNav className="lg:hidden" menuLabel={dict.menuLabel} navLabel={dict.navLabel} links={dict.nav} cta={dict.cta} />
      </Container>
    </header>
  );
}
