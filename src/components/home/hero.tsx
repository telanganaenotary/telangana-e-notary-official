import Link from "next/link";
import { Container } from "@/components/layout/container";
import { ArrowRightIcon, InfoIcon } from "@/components/ui/icons";
import { DENOMINATIONS } from "@/data/stamp/denominations";
import type { HomeDictionary } from "@/lib/i18n/types";
import { entryAt, HeroGlassStage } from "./hero-glass-stage";
import { HomeIcon } from "./home-icons";

// Home hero, "The Illuminated Pavilion" (docs/11 Amendment A11, Concept 3 reference
// docs/plans/hero-preference.png). A full-bleed deep navy section (home.css `.hg-bg`: the loop
// video's own edge navy and a Brand Crimson glow from the bottom-right corner). It has no bottom
// border: on the home page it ends in a clean, direct edge against the light Services section (no
// transition band and no fade strip; the section padding sets the rhythm). It slides up under the sticky glass
// header (-64 px, -72 px from lg, padded back), so at the top of the page the header's 88 % navy
// glass sits on the same navy instead of the white body.
// Left column (lg:col-span-6): the crimson glass eyebrow pill, the H1, the lead, the teal primary
// action and the frosted secondary action, the in-person notarisation note, and the horizontal
// glass assurance dock. On load the column enters in a short stagger (home.css `.hg-in`: eyebrow,
// H1 +90 ms, lead / actions / note +180 ms, dock +280 ms; the stage's video frame +140 ms), all
// offset by --hero-entry-delay: 1.52 s on a fresh tab, so the hero waits behind the opaque entry
// curtain and moves as it lifts; 0 ms once the tab has seen the curtain. Transform and opacity
// only; nothing animates under reduced motion. The crimson brushstroke between the H1 and the lead
// (aria-hidden SVG) draws once after the H1.
// Right column (lg:col-span-6): the glass-tray loop video and the three glass cards
// (hero-glass-stage.tsx). From lg the video frame is placed against the section's right edge; below
// lg it follows the copy.
// All copy is client-approved and rendered verbatim from src/content/en/home.ts.
// Branding is "Telangana e-Notary" only: no business legal name or street address (owner rule).
type Hero = HomeDictionary["hero"];

/**
 * H1 size, fitted to the title in Fraunces 500 at -0.025em. It was fitted to "at your doorstep."
 * (7.55 em upright, plus the italic overhang); the phrase is now "at door step.", which is shorter,
 * so every line still fits. The phrase never wraps (`whitespace-nowrap`).
 * - Below lg the H1 runs the container width: (width) / 8.2 em, at most 72 px, so 3 lines.
 * - From lg it fills its half of the container: (half width) / 8.4 em, so 3 lines again.
 */
const H1_SIZE =
  "text-[clamp(2.125rem,calc((100vw-2rem)/8.2),4.5rem)] md:text-[clamp(2.125rem,calc((100vw-3rem)/8.2),4.5rem)] lg:text-[calc((min(100vw,1200px)-5.5rem)/16.8)]";


const CTA_BASE = "group inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-6 font-semibold no-underline transition-colors";

/** Splits the title around its highlight phrase. A missing phrase renders the plain title. */
export function splitTitle(title: string, highlight: string): readonly [string, string, string] {
  const at = highlight ? title.indexOf(highlight) : -1;
  if (at < 0) return [title, "", ""];
  return [title.slice(0, at), highlight, title.slice(at + highlight.length)];
}

/**
 * Calligraphic Brand Crimson (#B91C1C) brushstroke under the highlight phrase. Decorative; drawn on
 * load (home.css). It is a plain normal-flow block BETWEEN the H1 and the lead (never absolutely
 * positioned, never inside the H1): the H1 ends on "at door step.", the stroke takes its own
 * 14 px row 6 px below it, and the lead starts 18 px below the stroke (home.css `.hg-underline`).
 * An absolutely positioned stroke inside the inline <em> used to drop onto the lead in Firefox,
 * whose static position for an inline abspos box differs from Chrome's. In flow, the two cannot
 * overlap in any engine. Keeping it out of the H1 also keeps the H1 a single LCP text block.
 */
function Underline() {
  return (
    <svg width="320" height="14" viewBox="0 0 320 14" preserveAspectRatio="none" aria-hidden="true" focusable="false" className="hg-underline pointer-events-none">
      <path
        d="M4 10C50 6 100 4 150 5.2c40 1 78 3.6 118 3 18-.3 34-1.8 48-4"
        fill="none"
        stroke="#b91c1c"
        strokeWidth="4"
        strokeLinecap="round"
        pathLength={1}
      />
    </svg>
  );
}

/** Small four-point star for the eyebrow pill (decorative). */
function Star() {
  return (
    <svg viewBox="0 0 12 12" aria-hidden="true" focusable="false" className="size-3 shrink-0 fill-white">
      <path d="M6 0c.4 3.1 2.6 5.3 6 6-3.4.7-5.6 2.9-6 6-.4-3.1-2.6-5.3-6-6 3.4-.7 5.6-2.9 6-6Z" />
    </svg>
  );
}

const DOCK_ICON = "grid size-9 shrink-0 place-items-center rounded-lg border border-white/12 bg-white/[0.06] sm:size-8 lg:max-xl:size-7";
const DOCK_LABEL = "text-sm leading-snug font-medium text-white sm:text-[13px] lg:max-xl:text-xs";

export function HomeHero({ hero }: { hero: Hero }) {
  const [before, highlight, after] = splitTitle(hero.title, hero.titleHighlight);
  const [first] = DENOMINATIONS;
  const faceValues = `${first.label}\u2013${(DENOMINATIONS.at(-1) ?? first).label}`;

  return (
    <section aria-labelledby="home-hero" data-surface="dark" className="hero hg-bg relative isolate -mt-16 overflow-clip lg:-mt-[72px]">
      <Container className="grid gap-12 pt-24 pb-8 md:gap-14 md:pt-28 md:pb-10 lg:grid-cols-12 lg:items-center lg:gap-10 lg:pt-[8.5rem] lg:pb-12 xl:gap-14">
        <div className="hg-copy lg:col-span-6">
          {/* Below sm (2026-12-26): a quiet one-line chip in sentence case, a faint crimson fill and no
              glow, so it no longer competes with the H1 and "NRIs" does not read as "NRIS". From sm
              the solid crimson uppercase pill is unchanged. */}
          <p className="hg-in inline-flex max-w-full items-center gap-2 rounded-lg border border-seal/60 bg-seal/15 px-3 py-1 text-xs leading-snug font-medium text-white text-balance backdrop-blur-sm sm:border-seal sm:bg-seal/70 sm:px-4 sm:py-1.5 sm:text-[11px] sm:font-semibold sm:tracking-[0.12em] sm:uppercase sm:shadow-[0_0_24px_rgb(185_28_28/0.35)]">
            <Star />
            {hero.eyebrow}
          </p>

          <h1 id="home-hero" style={entryAt(90)} className={`hg-in mt-7 ${H1_SIZE} leading-[1.06] font-medium tracking-[-0.025em] text-white`}>
            {before}
            {highlight ? <em className="pr-[0.08em] whitespace-nowrap text-seal-bright italic">{highlight}</em> : null}
            {after}
          </h1>
          {highlight ? <Underline /> : null}

          {/* 16 px below 480 px, so the H1 (not this paragraph) stays the LCP element on phones. With
              the brushstroke, its 18 px bottom margin is the gap (no top margin here). */}
          <p style={entryAt(180)} className={`hg-in ${highlight ? "" : "mt-5 "}max-w-xl text-base leading-relaxed text-navy-100/90 sm:text-lg`}>{hero.subline}</p>

          <div style={entryAt(180)} className="hg-in mt-8 flex flex-col gap-3 min-[30rem]:flex-row min-[30rem]:flex-wrap lg:mt-9">
            <Link
              href={hero.primaryCta.href}
              className={`${CTA_BASE} bg-teal-700 text-white shadow-[0_0_28px_rgb(13_148_136/0.45)] hover:bg-teal-800 active:bg-teal-800`}
            >
              {hero.primaryCta.label}
              <ArrowRightIcon className="size-5 transition-transform duration-300 motion-safe:group-hover:translate-x-1 motion-safe:group-focus-visible:translate-x-1" />
            </Link>
            <Link href={hero.secondaryCta.href} className={`${CTA_BASE} border border-white/25 bg-white/[0.06] text-white backdrop-blur-md hover:bg-white/[0.12]`}>
              {hero.secondaryCta.label}
            </Link>
          </div>

          {/* docs/05: the in-person rule sits right under the actions, above the fold on a 360 px phone. */}
          <p style={entryAt(180)} className="hg-in mt-4 flex items-start gap-2 text-xs leading-normal text-navy-100/75 sm:text-[13px]">
            <InfoIcon className="size-4 shrink-0 text-navy-100/75" />
            <span>{hero.notarisationNote}</span>
          </p>

          {/* Glass assurance dock. Phones (below sm, 2026-12-26): a list, one line per item (the "\n"
              collapses to a space), 36 px icon tiles, plus a fourth row with the stamp face-value
              range, which replaces the stage's face-value card there. From sm: the horizontal dock,
              icon left and two-line label right (`whitespace-pre` keeps exactly the "\n" lines). */}
          <ul style={entryAt(280)} className="hg-dock hg-in duo-on-dark mt-9 flex flex-col gap-3 rounded-xl border border-white/15 bg-white/[0.05] px-4 py-3 backdrop-blur-md sm:flex-row sm:items-center sm:gap-0 sm:divide-x sm:divide-white/12 lg:mt-10">
            {hero.assurances.map((item) => (
              <li key={item.label} className="flex items-center gap-3 sm:flex-auto sm:gap-2.5 sm:px-3 sm:first:pl-0 sm:last:pr-0 lg:max-xl:gap-2 lg:max-xl:px-2">
                <span className={DOCK_ICON}>
                  <HomeIcon name={item.icon} className="size-5" />
                </span>
                <span className={`${DOCK_LABEL} whitespace-normal sm:whitespace-pre`}>{item.label}</span>
              </li>
            ))}
            <li className="flex items-center gap-3 sm:hidden">
              <span className={DOCK_ICON}>
                <HomeIcon name="deed" className="size-5" />
              </span>
              {/* The range is set in Fraunces, as on the stage card: "₹" in Geist would fetch Geist latin-ext. */}
              <span className={DOCK_LABEL}>
                <span className="font-display font-semibold tabular-nums">{faceValues}</span> {hero.lifecycle.facts.stampPaper.label}
              </span>
            </li>
          </ul>
        </div>

        <div className="lg:col-span-6">
          <HeroGlassStage hero={hero} />
        </div>
      </Container>
    </section>
  );
}
