import Link from "next/link";
import { Container } from "@/components/layout/container";
import { ArrowRightIcon, InfoIcon } from "@/components/ui/icons";
import type { HomeDictionary } from "@/lib/i18n/types";
import { CTA_PRIMARY, CTA_SECONDARY, EYEBROW } from "./classes";
import { HomeIcon } from "./home-icons";
import { HeroStage } from "./hero-stage";
import { DocumentFacts, LivingDocument } from "./living-document";

// Home hero, § 00 (docs/11 Amendments A2–A7, docs/plans/PAGE_PLAN-02-hero.md and
// PAGE_PLAN-03-hero-stamp-loop.md). Editorial split from lg, top-aligned: the copy column is 6fr but
// never under 28 rem, so both CTAs fit side by side at 1024 px; the art column is 6fr and bleeds to
// the viewport's right edge, so it still reads wider than the copy. One column
// below lg. SD-1 pleading margin in the left gutter.
// Left (typography per docs/plans/PAGE_PLAN-07-hero-typography.md): the uppercase eyebrow (shared
// EYEBROW style; owner removed the `§ 00` numeral and drawn rule, 2026-12), the H1 (Noto Serif 600,
// fitted size, teal highlight phrase on a static marker band), one lead paragraph, two 48 px CTAs
// (navy ink sweep, border draw; stacked full width below 640 px, side by side from there), the
// in-person notarisation note and the assurance list. The H1, lead and CTAs never animate, so the
// LCP element is static text on phones (the H1 from 360 px; at 320 px the lead, docs/11 A9 §5).
// Right: the living document inside the HeroStage island, with the facts band under
// it; from lg the stage bleeds to the viewport's right edge (`--hero-bleed`, home.css). The art
// keeps >= 24 px clear of the copy column at every loop pose (PAGE_PLAN-03).
// Below lg the left wrapper is `display: contents` and the assurance list takes `order: 3`, so a
// phone reads: copy, CTAs, stage + facts, assurances. The list holds no focusable content.
// Crimson (docs/11 D6) appears only in the stage art. Branding is "Telangana e-Notary" only: no
// business legal name or street address appears in the hero (owner rule).
type Hero = HomeDictionary["hero"];

/**
 * Teal phrase on a static marker band (teal-700 on teal-50 5.2:1). Clone keeps the band on each
 * wrapped line; `whitespace-nowrap` keeps the phrase on one line, so it always opens line 3.
 */
const HIGHLIGHT =
  "text-teal-700 whitespace-nowrap [box-decoration-break:clone] bg-[linear-gradient(transparent_62%,var(--color-teal-50)_62%,var(--color-teal-50)_94%,transparent_94%)]";

/**
 * H1 size, fitted to the title (PAGE_PLAN-07 T1, re-measured for docs/11 A9). The size is the line
 * width divided by 9.3 and `max-w-[9.5em]` fixes the shape to three lines at every width:
 * "Telangana legal / paperwork – / at your doorstep.". The longest line is the highlight phrase
 * "at your doorstep." at 8.06 em (Noto Serif 600, -0.025em tracking), kept on one line by
 * `whitespace-nowrap`; "Telangana legal paperwork –" is 13.58 em, so lines 1 and 2 never join, and
 * U+00A0 keeps the dash off the start of a line. The divisor was fitted to the earlier 9.09 em
 * phrase and still leaves room. Measured: 31 px at 320, 35 px at 360, 48 px on tablets, 50 px at
 * 1024 (half of the container, less the 40 px gap), 58 px from 1200; the art stays >= 31 px clear of
 * the copy through the loop. If the title changes, re-measure (docs/plans/screens/09-hero-h1).
 */
const H1_SIZE =
  "text-[clamp(1.875rem,calc((100vw-2rem)/9.3),3rem)] lg:text-[clamp(3rem,calc((100vw-5.5rem)/18.6),3.625rem)]";

/** Splits the title around its highlight phrase. A missing phrase renders the plain title. */
export function splitTitle(title: string, highlight: string): readonly [string, string, string] {
  const at = highlight ? title.indexOf(highlight) : -1;
  if (at < 0) return [title, "", ""];
  return [title.slice(0, at), highlight, title.slice(at + highlight.length)];
}

export function HomeHero({ hero }: { hero: Hero }) {
  const [before, highlight, after] = splitTitle(hero.title, hero.titleHighlight);

  return (
    <section aria-labelledby="home-hero" className="pleading-margin hero-bleed overflow-clip bg-white">
      <Container className="grid gap-12 pt-10 pb-16 md:pt-14 md:pb-20 lg:grid-cols-[minmax(28rem,6fr)_6fr] lg:items-start lg:gap-10 lg:pt-16 lg:pb-24">
        <div className="hero-copy max-lg:contents lg:flex lg:min-w-0 lg:flex-col lg:pt-6">
          <div className="flex min-w-0 flex-col">
            <p className={`${EYEBROW} text-balance text-teal-700`}>{hero.eyebrow}</p>

            <h1
              id="home-hero"
              className={`mt-4 max-w-[9.5em] ${H1_SIZE} leading-[1.06] font-semibold tracking-[-0.025em] text-navy-900`}
            >
              {before}
              {highlight ? <span className={HIGHLIGHT}>{highlight}</span> : null}
              {after}
            </h1>

            {/* One lead paragraph. The request steps are on the File movement note beside it. 16 px
                below 480 px. With the A9 lead (5 lines at 320 px) this paragraph, not the H1, is the
                LCP element on a 320 px phone; accepted for launch, follow-up in docs/11 A9 §5. */}
            <p className="mt-6 max-w-[34rem] text-body text-text-secondary sm:text-body-lg">{hero.subline}</p>

            {/* Stacked full width below 640 px; from there one row, each button sized to its label
                and growing to fill (they fit at the 28 rem copy column of a 1024 px screen). */}
            <div className="mt-8 flex max-w-[34rem] flex-col gap-3 whitespace-nowrap min-[40rem]:flex-row">
              <Link href={hero.primaryCta.href} className={`${CTA_PRIMARY} btn-ink group min-[40rem]:flex-auto lg:px-5`}>
                {hero.primaryCta.label}
                <ArrowRightIcon className="size-5 transition-transform duration-300 motion-safe:group-hover:translate-x-1 motion-safe:group-focus-visible:translate-x-1" />
              </Link>
              <Link href={hero.secondaryCta.href} className={`${CTA_SECONDARY} btn-draw min-[40rem]:flex-auto lg:px-5`}>
                {hero.secondaryCta.label}
              </Link>
            </div>

            {/* docs/05: the in-person rule sits right under the actions, above the fold on a 360 × 740 phone. */}
            <p className="mt-4 flex max-w-[34rem] items-start gap-2 text-small text-text-secondary">
              <InfoIcon className="mt-0.5 size-4 shrink-0 text-teal-700" />
              <span className="text-balance">{hero.notarisationNote}</span>
            </p>
          </div>

          {/* One per row at every width: a clean three-line list. Balanced lines; "call-back"
              carries a non-breaking hyphen in home.ts. */}
          <ul className="grid gap-3 border-t border-border-subtle pt-5 max-lg:order-last lg:mt-7">
            {hero.assurances.map((item) => (
              <li key={item.label} className="trust-item flex items-center gap-3 text-body leading-snug font-medium text-balance text-navy-900">
                <HomeIcon name={item.icon} className="size-6" />
                <span>{item.label}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mx-auto w-full min-w-0 max-w-[34rem] lg:max-w-none">
          <HeroStage labels={hero.lifecycle.motion} caption={<DocumentFacts facts={hero.lifecycle.facts} />}>
            <LivingDocument lifecycle={hero.lifecycle} />
          </HeroStage>
        </div>
      </Container>
    </section>
  );
}