import { Container } from "@/components/layout/container";
import { staggerIndex } from "@/components/ui/reveal";
import type { HomeDictionary } from "@/lib/i18n/types";
import { EYEBROW, H2 } from "./classes";
import { HomeIcon } from "./home-icons";

// "How it works", section 3 (docs/11 Amendment A2): the page's one navy showcase. Five stations in
// an ordered list. Each station carries its own rail node (teal ring, crimson milestone core) and
// the rail segment to the next station, so the rail lines up exactly with the cards at every width:
// a vertical rail on the left below lg, a horizontal rail above the cards from lg (five columns need
// lg width for readable text). The dashed track is SVG; a solid teal stroke grows over it with the
// scroll (`@supports (animation-timeline: view())`, transform only). Without support, or with
// reduced motion, the rail is simply drawn. Station text is real HTML in DOM order.

type HowItWorks = HomeDictionary["howItWorks"];

function Segment({ axis }: { axis: "x" | "y" }) {
  const horizontal = axis === "x";
  const d = horizontal ? "M0 2H200" : "M2 0V100";
  const viewBox = horizontal ? "0 0 200 4" : "0 0 4 100";
  const box = horizontal
    ? "top-[16px] left-1/2 hidden h-1 w-[calc(100%+1rem)] lg:block"
    : "top-[42px] left-[5px] h-[calc(100%+1rem)] w-1 lg:hidden";
  return (
    <span aria-hidden="true" className={`absolute ${box}`}>
      <svg viewBox={viewBox} preserveAspectRatio="none" fill="none" aria-hidden="true" focusable="false" className="absolute inset-0 size-full">
        <path d={d} className="stroke-teal-300/35" strokeWidth={2} strokeDasharray="5 6" />
      </svg>
      <svg viewBox={viewBox} preserveAspectRatio="none" fill="none" aria-hidden="true" focusable="false" className={`rail-fill rail-fill-${axis} absolute inset-0 size-full`}>
        <path d={d} className="stroke-teal-300" strokeWidth={2} />
      </svg>
      <svg
        viewBox="0 0 16 16"
        fill="none"
        aria-hidden="true"
        focusable="false"
        className="rail-tip absolute top-1/2 left-1/2 size-4 -translate-x-1/2 -translate-y-1/2"
      >
        <circle cx="8" cy="8" r="8" className="fill-navy-900" />
        <path d={horizontal ? "M6.5 4.5 10 8l-3.5 3.5" : "M4.5 6.5 8 10l3.5-3.5"} className="stroke-teal-300" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

export function ProcessFlow({ how }: { how: HowItWorks }) {
  const last = how.steps.length - 1;
  return (
    <section aria-labelledby="home-how" className="home-cv home-cv-process py-16 md:py-24">
      <Container>
        <div data-surface="dark" className="duo-on-dark relative overflow-hidden rounded-3xl bg-navy-900 px-6 py-12 text-white shadow-xl md:px-10 md:py-16">
          <div aria-hidden="true" className="process-glow absolute inset-0" />
          <div aria-hidden="true" className="process-edge absolute inset-x-0 top-0 h-0.5" />

          <div className="relative">
            <div className="grid gap-5 lg:grid-cols-12 lg:items-end lg:gap-10">
              <div className="lg:col-span-7">
                <p className={`${EYEBROW} text-teal-300`}>{how.eyebrow}</p>
                <h2 id="home-how" className={`${H2} mt-3 text-white`}>
                  {how.heading}
                </h2>
              </div>
              <p className="max-w-prose text-white/80 lg:col-span-5">{how.intro}</p>
            </div>

            <ol className="mt-12 grid gap-4 lg:grid-cols-5">
              {how.steps.map((step, index) => (
                <li key={step.title} style={staggerIndex(index)} className="process-step relative pl-9 lg:pt-11 lg:pl-0">
                  <span
                    aria-hidden="true"
                    className="absolute top-[35px] left-0 z-10 flex size-3.5 items-center justify-center rounded-full border-2 border-teal-300 bg-navy-900 lg:top-[11px] lg:left-1/2 lg:-translate-x-1/2"
                  >
                    <span className="size-1.5 rounded-full bg-seal" />
                  </span>
                  {index < last ? (
                    <>
                      <Segment axis="y" />
                      <Segment axis="x" />
                    </>
                  ) : null}
                  <div className="h-full rounded-2xl border border-white/12 bg-white/[0.06] p-5 transition-colors duration-300 hover:border-teal-300/40 hover:bg-white/[0.1] md:flex md:items-start md:gap-4 lg:block">
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-white/[0.08] ring-1 ring-white/15 ring-inset">
                      <HomeIcon name={step.icon} className="size-7" />
                    </span>
                    <div className="min-w-0">
                      {/* Sans below 20 px: serif is for display headings only (PAGE_PLAN-07). */}
                      <h3 className="mt-4 font-sans text-body-lg leading-snug font-semibold text-white md:mt-0 lg:mt-4">{step.title}</h3>
                      <p className="mt-1.5 text-small text-white/75">{step.body}</p>
                    </div>
                  </div>
                </li>
              ))}
            </ol>

            <ul className="mt-10 grid gap-4 border-t border-white/12 pt-6 md:grid-cols-3">
              {how.highlights.map((item) => (
                <li key={item.label} className="flex items-center gap-3 text-small font-semibold text-white/90">
                  <HomeIcon name={item.icon} className="size-7" />
                  <span>{item.label}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Container>
    </section>
  );
}
