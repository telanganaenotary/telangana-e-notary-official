import Link from "next/link";
import { Container } from "@/components/layout/container";
import { ArrowRightIcon, InfoIcon } from "@/components/ui/icons";
import type { HomeDictionary } from "@/lib/i18n/types";
import { CTA_PRIMARY, EYEBROW } from "./classes";
import { HomeIcon } from "./home-icons";
import { HeroStage } from "./hero-stage";
import { DocumentFacts, LivingDocument } from "./living-document";

// Home hero, "one line, one object, one action" (docs/plans/HOME-REDESIGN-2026-12.md §C, Task 4).
// First screen: one full-width column with only the eyebrow, the H1, the lead, one primary action
// with a quieter text link, and the in-person notarisation note. Four text sizes: the 12 px caps
// label, the display H1, the 18 px lead and 16 px UI text. No split layout, so the H1 is sized to
// the whole container instead of half of it.
// The H1, lead and actions never animate: the H1 text stays the LCP element (360 px and up). The
// signature stroke under "at your doorstep." is decorative SVG (aria-hidden).
// Below the first screen: the rest of the hero content. Task 4 keeps the previous stage, facts and
// assurances here unchanged; Task 5 replaces them with the single stamp-paper sheet.
// Branding is "Telangana e-Notary" only: no business legal name or street address (owner rule).
type Hero = HomeDictionary["hero"];

/**
 * H1 size, fitted to the title in Fraunces 500 at -0.02em (measured in Chrome, 2026-12-24):
 * "Telangana legal paperwork –" is 10.65 em at display size, "at your doorstep." 7.5 em (7.55 em at
 * phone sizes, where the optical size runs wider). -0.035em made the display cut's letters touch.
 * - Below lg the phrase stays on one line (`whitespace-nowrap`), so the size is the line width over
 *   8 em: 36 px at 320 (3 lines), 41 px at 360, capped at 72 px on tablets (3 lines).
 * - From lg the first line fits the container: (container width) / 11 em, so two lines: 89 px at
 *   1024, capped at the `display` token's 104 px from 1190 px.
 */
const H1_SIZE =
  "text-[clamp(2.25rem,calc((100vw-2rem)/8),4.5rem)] md:text-[clamp(2.25rem,calc((100vw-3rem)/8),4.5rem)] lg:text-[clamp(3.5rem,calc((min(100vw,1200px)-3rem)/11),6.5rem)]";

/** Quiet second action: an underlined text link, 48 px tall. */
const TEXT_LINK =
  "group inline-flex min-h-12 items-center justify-center gap-2 font-semibold text-navy-900 underline decoration-navy-900/30 decoration-1 underline-offset-[6px] transition-colors hover:text-teal-800 hover:decoration-teal-700";

/** Splits the title around its highlight phrase. A missing phrase renders the plain title. */
export function splitTitle(title: string, highlight: string): readonly [string, string, string] {
  const at = highlight ? title.indexOf(highlight) : -1;
  if (at < 0) return [title, "", ""];
  return [title.slice(0, at), highlight, title.slice(at + highlight.length)];
}

/** Hand-drawn signature stroke under the highlight phrase. Decorative; drawn on load in home.css. */
function SignatureStroke() {
  return (
    <svg viewBox="0 0 300 20" preserveAspectRatio="none" aria-hidden="true" focusable="false" className="hero-sign pointer-events-none absolute -bottom-[0.14em] left-[0.04em] h-[0.2em] w-[96%]">
      <path
        d="M3 13C40 9 78 7 118 8.5c34 1.3 62 4.6 96 3.4 27-1 52-4.4 83-7.4"
        fill="none"
        strokeWidth="3.2"
        strokeLinecap="round"
        pathLength={1}
        className="stroke-teal-brand"
      />
    </svg>
  );
}

export function HomeHero({ hero }: { hero: Hero }) {
  const [before, highlight, after] = splitTitle(hero.title, hero.titleHighlight);

  return (
    <section aria-labelledby="home-hero" className="hero overflow-clip bg-white">
      <Container className="hero-first flex flex-col pt-10 pb-12 md:pt-16 md:pb-16 lg:pt-20">
        <p className={`${EYEBROW} text-balance text-teal-700`}>{hero.eyebrow}</p>

        <h1 id="home-hero" className={`mt-5 ${H1_SIZE} leading-[1.02] font-medium tracking-[-0.02em] text-navy-900 lg:mt-6`}>
          {before}
          {highlight ? (
            <span className="relative inline-block whitespace-nowrap text-teal-700">
              {highlight}
              <SignatureStroke />
            </span>
          ) : null}
          {after}
        </h1>

        {/* From lg an asymmetric row under the headline: the lead on the left half, the actions and
            the in-person note from column 8. Below lg one column. */}
        <div className="mt-8 grid gap-8 md:mt-10 lg:mt-14 lg:grid-cols-12 lg:items-end lg:gap-10">
          {/* 16 px below 480 px, so the H1 (not this paragraph) stays the LCP element on phones. */}
          <p className="max-w-[34rem] text-body text-text-secondary sm:text-body-lg lg:col-span-6">{hero.subline}</p>

          <div className="flex flex-col gap-4 lg:col-span-5 lg:col-start-8">
            <div className="flex flex-col gap-2 min-[30rem]:flex-row min-[30rem]:items-center min-[30rem]:gap-6">
              <Link href={hero.primaryCta.href} className={`${CTA_PRIMARY} btn-ink group whitespace-nowrap`}>
                {hero.primaryCta.label}
                <ArrowRightIcon className="size-5 transition-transform duration-300 motion-safe:group-hover:translate-x-1 motion-safe:group-focus-visible:translate-x-1" />
              </Link>
              <Link href={hero.secondaryCta.href} className={TEXT_LINK}>
                {hero.secondaryCta.label}
              </Link>
            </div>
            {/* docs/05: the in-person rule sits right under the actions, above the fold on a 360 × 740 phone. */}
            <p className="flex items-start gap-2 text-body text-text-secondary">
              <InfoIcon className="mt-1 size-4 shrink-0 text-teal-700" />
              <span className="text-balance">{hero.notarisationNote}</span>
            </p>
          </div>
        </div>
      </Container>

      {/* Task 4 only: the previous hero content, stacked under the first screen until the sheet
          (Task 5) replaces it. Nothing is removed. */}
      <Container className="grid gap-10 pb-16 md:pb-20 lg:grid-cols-12 lg:items-start">
        <ul className="grid gap-3 lg:col-span-4 lg:pt-10">
          {hero.assurances.map((item) => (
            <li key={item.label} className="trust-item flex items-center gap-3 text-body leading-snug font-medium text-balance text-navy-900">
              <HomeIcon name={item.icon} className="size-6" />
              <span>{item.label}</span>
            </li>
          ))}
        </ul>
        <div className="mx-auto w-full min-w-0 max-w-[40rem] lg:col-span-8">
          <HeroStage labels={hero.lifecycle.motion} caption={<DocumentFacts facts={hero.lifecycle.facts} />}>
            <LivingDocument lifecycle={hero.lifecycle} />
          </HeroStage>
        </div>
      </Container>
    </section>
  );
}
