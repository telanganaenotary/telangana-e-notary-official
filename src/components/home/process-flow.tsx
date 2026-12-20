import Link from "next/link";
import { Container } from "@/components/layout/container";
import { ArrowRightIcon } from "@/components/ui/icons";
import { staggerIndex } from "@/components/ui/reveal";
import type { HomeDictionary } from "@/lib/i18n/types";
import { ARROW_NUDGE, CTA_ON_DARK, EYEBROW, H2 } from "./classes";
import { HomeIcon } from "./home-icons";
import { JourneyDesk } from "./journey-desk";
import { SealRule } from "./seal-rule";

// "How it works", section 3: "The file moves" (docs/11 Amendment A8,
// docs/plans/PAGE_PLAN-08-how-it-works.md). The page's one navy ink section, full bleed.
//
// Left: the five steps as an order sheet. Each step names who acts ("You" / "Our team") and is
// punched on the left margin; a treasury-tag cord runs through the holes, with a metal tip at each
// end. Right: the desk (journey-desk.tsx), where one paper per step lands in step order.
//
// Desktop (lg, at least 720 px tall, scroll timelines, motion allowed): the steps and the desk pin
// under the header while the reader scrolls through `.journey` (320 svh). Each step lights up as its
// paper lands and the cord reaches its hole. Everywhere else nothing pins: the desk assembles as it
// crosses the viewport and each step reveals on its own view. Without scroll timelines, or with
// reduced motion, the section is simply the finished page. Step text is real HTML in DOM order; the
// desk is aria-hidden and has no focusable content, so moving it first below lg is safe.

type HowItWorks = HomeDictionary["howItWorks"];

/** Treasury-tag metal tip (decorative). */
function Aglet({ className }: { className: string }) {
  return <span aria-hidden="true" className={`journey-aglet absolute left-[10px] h-3.5 w-[7px] rounded-[2px] ${className}`} />;
}

export function ProcessFlow({ how }: { how: HowItWorks }) {
  const last = how.steps.length - 1;
  return (
    <section aria-labelledby="home-how" data-surface="dark" className="journey-band duo-on-dark bg-navy-900 pt-16 text-white md:pt-24">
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

      <div className="journey">
        <div className="journey-pin">
          <Container className="grid w-full items-center gap-12 py-12 md:py-16 lg:grid-cols-12 lg:gap-10 lg:py-6">
            <JourneyDesk scene={how.scene} className="mx-auto max-w-[36rem] lg:order-last lg:col-span-7 lg:max-w-[40rem]" />

            <div className="relative lg:col-span-5">
              <ol className="journey-steps grid max-w-prose gap-y-(--gap) [--gap:1.75rem] lg:[--gap:1.25rem]">
                {how.steps.map((step, index) => (
                  <li key={step.title} style={staggerIndex(index)} className="process-step relative pl-12">
                    <span aria-hidden="true" className="journey-hole absolute top-0 left-[5px] size-4 rounded-full bg-navy-950 ring-1 ring-white/30" />
                    {index === 0 ? <Aglet className="journey-tail-up -top-6" /> : null}
                    {index < last ? (
                      <span aria-hidden="true" className="journey-cord absolute top-4 left-3 h-[calc(100%-1rem+var(--gap))] w-[3px]" />
                    ) : (
                      <>
                        <span aria-hidden="true" className="journey-cord journey-cord-end absolute top-4 left-3 h-5 w-[3px]" />
                        <Aglet className="journey-tail-down top-9" />
                      </>
                    )}
                    <p className={`${EYEBROW} leading-4 text-teal-300`}>{step.by}</p>
                    {/* Sans below 20 px: serif is for display headings only (PAGE_PLAN-07). */}
                    <h3 className="mt-1.5 font-sans text-body-lg leading-snug font-semibold text-white">{step.title}</h3>
                    <p className="mt-1 text-small text-white/80">{step.body}</p>
                  </li>
                ))}
              </ol>
            </div>
          </Container>
        </div>
      </div>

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
