import Link from "next/link";
import type { CommonDictionary } from "@/lib/i18n/types";
import { BrandLogo } from "./brand-logo";
import { Container } from "./container";
import { MobileNav } from "./mobile-nav";

// Header (docs/02 A4.1, docs/11 D1 as amended by A11): dark navy glass, sticky, 64 px (72 px from
// lg) including its 1 px hairline, on every page. Nothing in it animates on load (it is above the fold); its soft drop shadow
// lives in .site-header::after (motion.css), which fades in over the first 8 px of scroll where
// scroll timelines are supported. `data-surface="dark"` switches focus rings to teal-300.
// Logo (docs/11 D3 as amended, docs/plans/HOME-REDESIGN-2026-12.md Task 3): the supplied lockup
// (seal + wordmark + teal bar) at every width, 44 px tall = 144 px wide, above the 140 px minimum
// in docs/02 A3, with only the wordmark letters in white on navy (`tone="dark"`). It fits beside
// the 44 px Menu button at 320 px. The link's aria-label names the brand; the SVG is decorative.
// Desktop nav (medium weight, as in the Concept 3 reference) + "Start a request" (teal with a soft
// teal glow and a teal-300 hairline) at lg; below lg the MobileNav island. Static labels only (tech.md A2).

const NAV_LINK =
  "inline-flex min-h-11 items-center rounded-lg px-3.5 py-2 text-small font-medium text-navy-100 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-teal-300";

export function Header({ dict }: { dict: CommonDictionary["header"] }) {
  return (
    <header data-surface="dark" className="site-header sticky top-0 z-40 border-b border-white/10 bg-navy-950/88 backdrop-blur-md">
      <Container className="relative flex h-[63px] items-center justify-between gap-4 lg:h-[71px]">
        <Link href="/" aria-label={dict.homeLabel} className="flex min-h-11 shrink-0 items-center rounded-control focus-visible:outline-teal-300">
          <BrandLogo tone="dark" className="h-11 w-auto" />
        </Link>

        <nav aria-label={dict.navLabel} className="hidden lg:block">
          <ul className="flex items-center gap-1">
            {dict.nav.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className={NAV_LINK}>
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <Link
          href={dict.cta.href}
          className="inline-flex min-h-11 items-center justify-center rounded-xl border border-teal-300/30 bg-teal-700 px-5 font-semibold text-white no-underline shadow-[0_0_22px_rgb(13_148_136/0.35)] transition-colors hover:bg-teal-800 focus-visible:outline-teal-300 max-lg:hidden"
        >
          {dict.cta.label}
        </Link>

        <MobileNav className="lg:hidden" menuLabel={dict.menuLabel} navLabel={dict.navLabel} links={dict.nav} cta={dict.cta} />
      </Container>
    </header>
  );
}
