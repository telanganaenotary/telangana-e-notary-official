import Link from "next/link";
import { Container } from "@/components/layout/container";
import { ArrowRightIcon } from "@/components/ui/icons";
import type { HomeDictionary } from "@/lib/i18n/types";
import { CTA_PRIMARY, CTA_SECONDARY } from "./classes";
import { HomeIcon } from "./home-icons";
import { HeroStage } from "./hero-stage";
import { PointerTilt } from "./pointer-tilt";
import { DocumentFacts, LivingDocument } from "./living-document";

// Home hero, § 00 (docs/11 Amendments A2–A7, docs/plans/PAGE_PLAN-02-hero.md and
// PAGE_PLAN-03-hero-stamp-loop.md). Editorial split from lg, top-aligned: the copy column is 5fr but
// never under 28 rem, so both CTAs fit side by side at 1024 px; the art column is 7fr. One column
// below lg. SD-1 pleading margin in the left gutter.
// Left: the plain eyebrow text (owner removed the `§ 00` numeral and drawn rule, 2026-12), the H1
// (Noto Serif 600, teal highlight phrase on a static marker band), the sub-line, two 48 px CTAs
// (navy ink sweep, border draw; stacked full width below 640 px, side by side from there) and the
// assurance list. The H1, sub-line and CTAs never animate, so the H1 text stays the LCP element.
// Right: the living document inside the HeroStage and PointerTilt islands, with the facts band under
// it; from lg the stage bleeds to the viewport's right edge (`--hero-bleed`, home.css). The art
// keeps >= 24 px clear of the copy column at every loop pose (PAGE_PLAN-03).
// Below lg the left wrapper is `display: contents` and the assurance list takes `order: 3`, so a
// phone reads: copy, CTAs, stage + facts, assurances. The list holds no focusable content.
// Crimson (docs/11 D6) appears only in the stage art. Branding is "Telangana e-Notary" only: no
// business legal name or street address appears in the hero (owner rule).
type Hero = HomeDictionary["hero"];

/** Teal phrase on a static marker band (teal-700 on teal-50 5.2:1). Clone keeps the band on each wrapped line. */
const HIGHLIGHT =
  "text-teal-700 [box-decoration-break:clone] bg-[linear-gradient(transparent_62%,var(--color-teal-50)_62%,var(--color-teal-50)_94%,transparent_94%)]";

/** Splits the title around its highlight phrase. A missing phrase renders the plain title. */
export function splitTitle(title: string, highlight: string): readonly [string, string, string] {
  const at = highlight ? title.indexOf(highlight) : -1;
  if (at < 0) return [title, "", ""];
  return [title.slice(0, at), highlight, title.slice(at + highlight.length)];
}

export function HomeHero({ hero }: { hero: Hero }) {
  const [before, highlight, after] = splitTitle(hero.title, hero.titleHighlight);
  const [lead = "", ...rest] = hero.subline.split(/(?<=\.)\s+/);

  return (
    <section aria-labelledby="home-hero" className="pleading-margin hero-bleed overflow-clip bg-white">
      <Container className="grid gap-12 pt-10 pb-16 md:pt-14 md:pb-20 lg:grid-cols-[minmax(28rem,5fr)_7fr] lg:items-start lg:gap-10 lg:pt-16 lg:pb-24">
        <div className="hero-copy max-lg:contents lg:flex lg:min-w-0 lg:flex-col lg:pt-6">
          <div className="flex min-w-0 flex-col">
            <p className="text-small font-semibold tracking-wide text-balance text-teal-700">{hero.eyebrow}</p>

            <h1
              id="home-hero"
              className="mt-6 text-[clamp(2.375rem,1.5rem+3.4vw,3.625rem)] leading-[1.06] font-semibold tracking-[-0.03em] lg:text-[clamp(2.375rem,-0.2rem+3.9vw,3rem)] text-navy-900"
            >
              {before}
              {highlight ? <span className={HIGHLIGHT}>{highlight}</span> : null}
              {after}
            </h1>

            {/* Two paragraphs, not one: on phones a single paragraph is a larger text block than the
                H1, and LCP must stay the H1. Same words, in the same order. */}
            <p className="mt-5 max-w-[34rem] text-body-lg text-text-secondary">{lead}</p>
            <p className="mt-2 max-w-[34rem] text-body-lg text-text-secondary">{[...rest, hero.notarisationNote].join(" ")}</p>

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
          </div>

          {/* One per row at every width: a clean three-line list. Balanced lines; "call-back"
              carries a non-breaking hyphen in home.ts. */}
          <ul className="grid gap-3 border-t border-border-subtle pt-5 max-lg:order-last lg:mt-7">
            {hero.assurances.map((item) => (
              <li key={item.label} className="trust-item flex items-center gap-2.5 text-small leading-snug font-semibold text-balance text-navy-900">
                <HomeIcon name={item.icon} className="size-7" />
                <span>{item.label}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mx-auto w-full min-w-0 max-w-[34rem] lg:max-w-none">
          <HeroStage labels={hero.lifecycle.motion} note={hero.lifecycle.art.illustrationNote} caption={<DocumentFacts facts={hero.lifecycle.facts} />}>
            <PointerTilt>
              <LivingDocument lifecycle={hero.lifecycle} />
            </PointerTilt>
          </HeroStage>
        </div>
      </Container>
    </section>
  );
}