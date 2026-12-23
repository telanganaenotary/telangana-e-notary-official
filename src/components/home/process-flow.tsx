import Link from "next/link";
import { Container } from "@/components/layout/container";
import { ArrowRightIcon } from "@/components/ui/icons";
import type { HomeDictionary } from "@/lib/i18n/types";
import { ARROW_NUDGE, CTA_ON_DARK, EYEBROW, H2 } from "./classes";
import { HomeIcon } from "./home-icons";
import { StepPaper } from "./journey-desk";
import { SealRule } from "./seal-rule";

// "How it works", section 3: "The file moves" (docs/11 Amendment A8,
// docs/plans/PAGE_PLAN-08-how-it-works.md; owner redesign 2026-12). The page's one navy ink
// section, full bleed.
//
// The five steps hang on one treasury-tag cord (the spine) with a metal tip at each end. Each step
// is a row: a punched eyelet on the cord, its text, and its own paper right beside it
// (journey-desk.tsx), so every paper reads as part of its step. From lg the rows zig-zag across the
// cord, following who acts: "You" steps put the text on the left and the paper on the right; "Our
// team" steps swap sides, so the file visibly passes back and forth. Below lg the cord runs down the
// left edge and each paper sits under its step's text, alternating left ("You") and right ("Our
// team") inside the text column.
//
// Scroll (home.css, scroll timelines, motion allowed): the cord threads down as the reader scrolls,
// reaching each eyelet as its row nears the middle of the screen; each row's text rises in, its
// paper lands from the outer side and is written on, ticked and stamped, and the paper drifts a
// little faster than the page for depth. Nothing pins. Without scroll timelines, or with reduced
// motion, the section is simply the finished page. Step text is real HTML in an ordered list, in
// DOM order; papers, cord and eyelets are aria-hidden and hold no focusable content.
// No step numbers or numbered badges anywhere (docs/11 A2 5, owner 2026-12).

type HowItWorks = HomeDictionary["howItWorks"];

/** Treasury-tag metal tip (decorative). */
function Aglet({ className }: { className: string }) {
  return <span aria-hidden="true" className={`journey-aglet absolute h-3.5 w-[7px] -translate-x-1/2 rounded-[2px] ${className}`} />;
}

/** Spine position: 24 px in from the left below lg (the eyelet's centre), the centre line from lg. */
const SPINE_X = "left-6 lg:left-1/2";

export function ProcessFlow({ how }: { how: HowItWorks }) {
  return (
    <section aria-labelledby="home-how" data-surface="dark" className="journey-band duo-on-dark overflow-x-clip bg-navy-900 pt-16 text-white md:pt-24">
      <Container className="grid gap-5 lg:grid-cols-12 lg:items-end lg:gap-10">
        <div className="lg:col-span-7">
          <SealRule className="mb-4" />
          <p className={`${EYEBROW} text-teal-300`}>{how.eyebrow}</p>
          <h2 id="home-how" className={`${H2} mt-3 max-w-[18ch] text-white`}>
            {how.heading}
          </h2>
        </div>
        <p className="max-w-prose text-white/80 lg:col-span-5">{how.intro}</p>
      </Container>

      <Container className="py-14 md:py-20">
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
                // From lg the rows overlap by 1.5 rem: each paper starts beside the previous step's
                // lower edge on the free side, so the zig-zag leaves no dead bands.
                <li key={step.title} className="process-step journey-row relative grid gap-7 pl-14 lg:grid-cols-[minmax(0,1fr)_8rem_minmax(0,1fr)] lg:items-center lg:gap-0 lg:pl-0 lg:not-first:-mt-6">
                  {/* A punched hole with a metal eyelet; the cord runs through it. */}
                  <span aria-hidden="true" className="journey-node absolute top-0.5 left-6 size-[1.375rem] -translate-x-1/2 lg:relative lg:top-auto lg:left-auto lg:col-start-2 lg:row-start-1 lg:translate-x-0 lg:justify-self-center">
                    <span className="journey-hole absolute inset-0 rounded-full" />
                  </span>

                  <div className={`journey-text relative lg:row-start-1 ${flip ? "lg:col-start-3" : "lg:col-start-1 lg:text-right"}`}>
                    <div className={`relative max-w-[26rem] ${flip ? "" : "lg:ml-auto"}`}>
                      <p className={`${EYEBROW} leading-4 text-teal-300`}>{step.by}</p>
                      {/* Sans below 24 px: serif is for display headings only (PAGE_PLAN-07). */}
                      <h3 className="mt-2 font-sans text-h3 font-semibold text-white">{step.title}</h3>
                      <p className="mt-2 text-body text-white/75">{step.body}</p>
                    </div>
                  </div>

                  {/* Below lg the papers alternate inside the text column: "You" papers on the left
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

      <Container className="pb-16 md:pb-24">
        <div className="flex flex-col gap-6 border-t border-white/15 pt-6 lg:flex-row lg:items-center lg:justify-between">
          <ul className="grid gap-4 md:grid-cols-3 md:gap-6 lg:flex-1">
            {how.highlights.map((item) => (
              <li key={item.label} className="flex items-center gap-3 text-small font-semibold text-white/90">
                <HomeIcon name={item.icon} className="size-7 shrink-0" />
                <span>{item.label}</span>
              </li>
            ))}
          </ul>
          <p className="shrink-0">
            <Link href={how.cta.href} className={`group ${CTA_ON_DARK} active:scale-[0.98]`}>
              {how.cta.label}
              <ArrowRightIcon className={ARROW_NUDGE} />
            </Link>
          </p>
        </div>
      </Container>
    </section>
  );
}
