import { Container } from "@/components/layout/container";
import { ButtonLink } from "@/components/ui/button";
import { ArrowRightIcon } from "@/components/ui/icons";
import { ScrollReveal } from "@/components/ui/ScrollReveal";
import type { HomeDictionary } from "@/lib/i18n/types";
import { ARROW_NUDGE, H2 } from "./classes";
import { HomeIcon } from "./home-icons";
import { StepPaper } from "./journey-desk";

// "How it works", section 3: "The file moves" (docs/11 Amendment A8,
// docs/plans/PAGE_PLAN-08-how-it-works.md; owner redesigns 2026-12 and 2026-12-24, glassmorphism).
// The page's one deep navy band, full bleed: Deep Heritage Navy (#081422) with the 1 px blueprint
// grid (bg-grid-architectural-dark) and two quiet ambient glows behind the timeline (teal upper
// left, crimson lower right; `.journey-band::before`, home.css), so the glass sleeves have light to
// refract.
//
// Header: the editorial eyebrow (2 x 14 px crimson bar, as in the Services section), then the H2 in
// pale ink with its closing words in italic #DC2626 (large-text AA on #081422); the statutory intro
// on the right in slate (8.0:1).
//
// The five steps hang on one treasury-tag cord (the spine) with a metal tip at each end. Each step
// is a row: a glass node on the cord (teal ring for "You", crimson ring for "Our team"), its text
// with a role pill, and its own paper in a frosted glass sleeve right beside it (journey-desk.tsx).
// From lg the rows zig-zag across the cord, following who acts: "You" steps put the text on the left
// and the paper on the right; "Our team" steps swap sides, so the file visibly passes back and forth.
// Below lg the cord runs down the left edge and each paper sits under its step's text, alternating
// left ("You") and right ("Our team") inside the text column.
//
// Scroll (home.css, scroll timelines, motion allowed): the cord threads down as the reader scrolls,
// reaching each node as its row nears the middle of the screen; each row's text rises in, its paper
// lands into its sleeve from the outer side and is written on, ticked and stamped, and the sleeve
// drifts a little faster than the page for depth. Nothing pins. Without scroll timelines, or with
// reduced motion, the section is simply the finished page. Step text is real HTML in an ordered
// list, in DOM order; sleeves, cord and nodes are aria-hidden and hold no focusable content. The
// only step numbers are the quiet captions inside the decorative sleeves (owner 2026-12-24); the
// cord nodes stay plain (docs/11 A2 5).
//
// Bottom: one frosted glass assurance dock (the hero's dock recipe) with the three trust items and
// the design-system primary action.

type HowItWorks = HomeDictionary["howItWorks"];

/** Treasury-tag metal tip (decorative). */
function Aglet({ className }: { className: string }) {
  return <span aria-hidden="true" className={`journey-aglet absolute h-3.5 w-[7px] -translate-x-1/2 rounded-[2px] ${className}`} />;
}

/** Spine position: 24 px in from the left below lg (the node's centre), the centre line from lg. */
const SPINE_X = "left-6 lg:left-1/2";

/** Role pills: teal-tinted glass for "You" (#7BD7BD, 9.1:1), crimson for "Our team" (white, 6.5:1). */
const ROLE_PILL = "inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] leading-none font-semibold tracking-[0.14em] uppercase";
const ROLE_YOU = "border-brand-teal/40 bg-brand-teal/15 text-teal-on-dark";
const ROLE_TEAM = "border-seal-bright/60 bg-brand-crimson text-white";

/** `heading` split round its highlighted closing words (the whole heading when they do not end it). */
function splitHeading(heading: string, highlight: string): readonly [string, string] {
  return highlight && heading.endsWith(highlight) ? [heading.slice(0, heading.length - highlight.length), highlight] : [heading, ""];
}

export function ProcessFlow({ how }: { how: HowItWorks }) {
  const [lead, highlight] = splitHeading(how.heading, how.headingHighlight);
  return (
    <section
      aria-labelledby="home-how"
      data-surface="dark"
      className="journey-band duo-on-dark overflow-x-clip bg-brand-navy-dark bg-grid-architectural-dark pt-14 text-white lg:pt-20"
    >
      <ScrollReveal>
        <Container className="grid gap-6 lg:grid-cols-12 lg:items-end lg:gap-12">
          <div className="lg:col-span-7">
            <p className="inline-flex items-center gap-2.5 text-xs font-semibold tracking-widest text-ink-on-dark/90 uppercase">
              <span aria-hidden="true" className="block h-3.5 w-0.5 bg-brand-crimson" />
              {how.eyebrow}
            </p>
            <h2 id="home-how" className={`${H2} mt-5 max-w-[18ch] text-ink-on-dark`}>
              {lead}
              {highlight ? <em className="pr-[0.06em] text-seal-bright italic">{highlight}</em> : null}
            </h2>
          </div>
          <p className="max-w-[54ch] leading-relaxed text-slate-on-dark lg:col-span-5">{how.intro}</p>
        </Container>
      </ScrollReveal>

      <Container className="pt-12 pb-16 lg:pt-16 lg:pb-20">
        <div className="journey relative mx-auto max-w-[68rem] py-6">
          {/* The spine: a faint track, the cord that threads down with the scroll, and two tips. */}
          <span aria-hidden="true" className={`journey-track absolute inset-y-0 ${SPINE_X} w-px -translate-x-1/2`} />
          <span aria-hidden="true" className={`journey-cord absolute inset-y-0 ${SPINE_X} w-[3px] -translate-x-1/2`} />
          <Aglet className={`-top-1 ${SPINE_X}`} />
          <Aglet className={`-bottom-1 ${SPINE_X}`} />

          <ol className="relative grid gap-14 md:gap-16 lg:gap-0">
            {how.steps.map((step, index) => {
              // "Our team" steps (odd rows) put the paper on the left of the cord from lg.
              const flip = index % 2 === 1;
              return (
                // From lg the rows overlap by 2.5 rem: each sleeve starts beside the previous step's
                // lower edge on the free side, so the zig-zag leaves no dead bands.
                <li
                  key={step.title}
                  className="process-step journey-row relative grid gap-7 pl-14 lg:grid-cols-[minmax(0,1fr)_8rem_minmax(0,1fr)] lg:items-center lg:gap-0 lg:pl-0 lg:not-first:-mt-10"
                  data-by={flip ? "team" : "you"}
                >
                  {/* A glass node on the cord, ringed in the colour of whoever acts; the cord runs through it. */}
                  <span aria-hidden="true" className="journey-node absolute top-0.5 left-6 size-[1.375rem] -translate-x-1/2 lg:relative lg:top-auto lg:left-auto lg:col-start-2 lg:row-start-1 lg:translate-x-0 lg:justify-self-center">
                    <span className="journey-hole absolute inset-0 rounded-full" />
                  </span>

                  <div className={`journey-text relative lg:row-start-1 ${flip ? "lg:col-start-3" : "lg:col-start-1 lg:text-right"}`}>
                    <div className={`relative max-w-[26rem] ${flip ? "" : "lg:ml-auto"}`}>
                      <p className={`${ROLE_PILL} ${flip ? ROLE_TEAM : ROLE_YOU}`}>{step.by}</p>
                      <h3 className="mt-3 font-display text-h3 font-medium tracking-[-0.01em] text-ink-on-dark">{step.title}</h3>
                      <p className="mt-2.5 text-body leading-relaxed text-slate-on-dark">{step.body}</p>
                    </div>
                  </div>

                  {/* Below lg the sleeves alternate inside the text column: "You" papers on the left
                      (by the cord), "Our team" papers on the right (PAGE_PLAN-09 W1). */}
                  <div className={`relative flex lg:row-start-1 ${flip ? "max-lg:justify-end lg:col-start-1 lg:justify-end lg:pr-6" : "lg:col-start-3 lg:justify-start lg:pl-6"}`}>
                    <StepPaper scene={how.scene} index={index} side={flip ? "left" : "right"} />
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </Container>

      <Container className="pb-20 sm:pb-24 lg:pb-28">
        {/* The assurance dock: the hero's glass dock recipe, hairlines between the items from md. */}
        <div className="how-dock flex flex-col gap-4 rounded-xl border border-white/15 bg-white/[0.05] p-4 backdrop-blur-md sm:p-5 lg:flex-row lg:items-center lg:gap-8 lg:py-4 lg:pr-4 lg:pl-6">
          <ul className="grid gap-3.5 md:grid-cols-3 md:gap-0 md:divide-x md:divide-white/12 lg:flex-1">
            {how.highlights.map((item) => (
              <li key={item.label} className="flex items-center gap-3 md:px-5 md:first:pl-0 md:last:pr-0">
                <span className="grid size-9 shrink-0 place-items-center rounded-lg border border-white/12 bg-white/[0.06]">
                  <HomeIcon name={item.icon} className="size-5" />
                </span>
                <span className="text-small leading-snug font-medium text-ink-on-dark">{item.label}</span>
              </li>
            ))}
          </ul>
          <ButtonLink href={how.cta.href} className="group shrink-0 max-lg:w-full active:scale-[0.98]">
            {how.cta.label}
            <ArrowRightIcon className={ARROW_NUDGE} />
          </ButtonLink>
        </div>
      </Container>
    </section>
  );
}
