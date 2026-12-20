import Link from "next/link";
import type { CommonDictionary } from "@/lib/i18n/types";
import { ButtonLink } from "@/components/ui/button";
import { Seal } from "@/components/ui/seal";
import { Container } from "./container";
import { MobileNav } from "./mobile-nav";
import { LockupWordmark, ShortWordmark } from "./wordmark";

// Header (docs/02 §4.1, docs/11 D1): white, sticky, 64 px. Nothing in it animates on load (it is
// above the fold); its bottom hairline and a soft shadow live in .site-header::after (motion.css),
// which fades them in over the first 8 px of scroll where scroll timelines are supported.
// Logo (docs/02 §3): full lockup from 360 px (seal + two-line wordmark, 145 px wide, above the
// 140 px minimum), seal + short wordmark below that. The link's aria-label names the brand; the
// SVGs are decorative. Desktop nav + "Start a request" at lg; below lg the MobileNav island.
// Static labels only (tech.md §2).

export function Header({ dict }: { dict: CommonDictionary["header"] }) {
  return (
    <header className="site-header sticky top-0 z-40 bg-white">
      <Container className="relative flex h-16 items-center justify-between gap-4">
        <Link href="/" aria-label={dict.homeLabel} className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-control">
          <Seal className="size-10 shrink-0 min-[360px]:size-11.5" />
          <LockupWordmark className="hidden h-11.5 w-auto min-[360px]:block" />
          <ShortWordmark className="h-6 w-auto min-[360px]:hidden" />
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
