import { Container } from "@/components/layout/container";
import { ButtonLink } from "@/components/ui/button";
import { ArrowRightIcon, ChevronDownIcon } from "@/components/ui/icons";
import { ScrollReveal } from "@/components/ui/ScrollReveal";
import type { HomeDictionary } from "@/lib/i18n/types";
import { EYEBROW, H2 } from "./classes";
import { splitTitle } from "./hero";
import { HomeIcon } from "./home-icons";

// FAQ, section 6 (docs/11 Amendment A2; light architectural glass, 2026-12). The section continues
// the Document Library & MeeSeva canvas above it: canvas-light, the 48 px grid (faded out over the
// last 12 rem, so the footer meets a plain canvas) and the teal (top left) / crimson (bottom right)
// washes. A centred hairline marks the seam above; a specular hairline sits on the footer's top edge.
//
// 5/7 split from lg. Left rail (sticky from lg): eyebrow, heading with its italic crimson tail,
// intro, and the frosted concierge card (support hours, email, the request CTA). Right stage: six
// native <details> glass panels, zero JS: keyboard-operable (Enter / Space on the summary), the
// open state is styled from [open] in home.css (crimson left edge, crimson index, teal orb with the
// chevron turned 180deg; the orb reuses .dl-orb). The index is decorative (aria-hidden), so each
// summary's accessible name is the question alone. Never content-visibility here: the rail is sticky.

interface HomeFaqProps {
  faq: HomeDictionary["faq"];
  hours: { label: string; value: string };
  email: string;
}

/** Concierge row label: tracked uppercase, slate. */
const ROW_LABEL = `${EYEBROW} text-text-muted`;
/** Neutral slate frosted square with the Deep Navy glyph (home.css .dl-icon). */
const ROW_ICON = "dl-icon absolute top-0 left-0 flex size-11 items-center justify-center rounded-xl";

export function HomeFaq({ faq, hours, email }: HomeFaqProps) {
  const [before, tail, after] = splitTitle(faq.heading, faq.headingHighlight);
  return (
    <section aria-labelledby="home-faq" className="relative isolate z-1 overflow-x-clip bg-canvas-light py-20 sm:py-24 lg:py-28">
      <div aria-hidden="true" className="faq-fade-b pointer-events-none absolute inset-0 -z-10 bg-grid-architectural" />
      <div aria-hidden="true" className="aud-washes seam-fade-y pointer-events-none absolute inset-0 -z-10" />
      <div aria-hidden="true" className="faq-ember pointer-events-none absolute inset-x-0 top-0 -z-10 h-44" />
      <span aria-hidden="true" className="faq-divider pointer-events-none absolute inset-x-0 top-0 mx-auto h-px max-w-5xl" />
      <span aria-hidden="true" className="faq-specular pointer-events-none absolute inset-x-0 -bottom-px mx-auto h-px max-w-5xl" />

      <Container className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16">
        <ScrollReveal className="min-w-0 lg:sticky lg:top-28 lg:col-span-5 lg:self-start">
          <p className={`inline-flex items-center gap-2.5 ${EYEBROW} text-brand-navy`}>
            <span aria-hidden="true" className="block h-3.5 w-0.5 shrink-0 bg-brand-crimson" />
            {faq.eyebrow}
          </p>
          <h2 id="home-faq" className={`${H2} mt-5 text-balance text-brand-navy`}>
            {before}
            {tail ? <em className="text-brand-crimson italic">{tail}</em> : null}
            {after}
          </h2>
          <p className="mt-5 max-w-[54ch] leading-relaxed text-pretty text-brand-navy-muted">{faq.intro}</p>

          <div data-accent="crimson" className="glass-card-light mt-10 rounded-3xl p-6 sm:p-7 lg:p-8">
            {/* Each dt/dd pair sits in one plain div (the only wrapper a dl allows). The icon square is
                inside the dt, pinned in the row's left gutter. */}
            <dl className="flex flex-col gap-6">
              <div className="relative min-h-11 pl-14">
                <dt className={ROW_LABEL}>
                  <span aria-hidden="true" className={ROW_ICON}>
                    <HomeIcon name="clock" className="size-6" />
                  </span>
                  {hours.label}
                </dt>
                <dd className="mt-1 font-semibold text-brand-navy tabular-nums">{hours.value}</dd>
              </div>
              <div className="relative min-h-11 min-w-0 pl-14">
                <dt className={ROW_LABEL}>
                  <span aria-hidden="true" className={ROW_ICON}>
                    <HomeIcon name="mail" className="size-6" />
                  </span>
                  {faq.emailLabel}
                </dt>
                <dd className="mt-1">
                  {/* -my-3 + py-3 makes a 44 px tap target without moving the layout (PAGE_PLAN-09 F1). */}
                  <a
                    href={`mailto:${email}`}
                    className="-my-3 inline-block py-3 text-small font-semibold [overflow-wrap:anywhere] text-brand-teal-dark underline underline-offset-4 transition-colors hover:text-brand-teal-deep sm:text-body"
                  >
                    {email}
                  </a>
                </dd>
              </div>
            </dl>
            <div className="mt-8 border-t border-navy-900/8 pt-7">
              <ButtonLink href={faq.cta.href} className="group w-full">
                {faq.cta.label}
                <ArrowRightIcon className="size-5 shrink-0 transition-transform duration-300 motion-safe:group-hover:translate-x-1" />
              </ButtonLink>
            </div>
          </div>
        </ScrollReveal>

        <ScrollReveal delayMs={100} className="min-w-0 space-y-4 lg:col-span-7">
          {faq.items.map((item, index) => (
            <details key={item.question} className="faq-item glass-card-light rounded-2xl">
              <summary className="grid min-h-16 cursor-pointer list-none grid-cols-[1.5rem_minmax(0,1fr)_2.25rem] items-center gap-x-4 rounded-2xl px-6 py-5 lg:px-7 lg:py-6 [&::-webkit-details-marker]:hidden">
                <span aria-hidden="true" className="faq-index font-mono text-small tabular-nums">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span className="leading-snug font-semibold text-pretty text-brand-navy">{item.question}</span>
                <span aria-hidden="true" className="dl-orb flex size-9 items-center justify-center rounded-full">
                  <ChevronDownIcon className="size-4" />
                </span>
              </summary>
              {/* Mobile: full panel width. From sm: indented past the index (padding + 1.5 rem column + 1 rem gap:
                  4 rem with the 1.5 rem padding, 4.25 rem with the 1.75 rem padding from lg). */}
              <div className="px-6 pb-6 sm:pl-16 lg:px-7 lg:pb-7 lg:pl-[4.25rem]">
                <p className="max-w-prose border-t border-navy-900/8 pt-5 leading-relaxed text-pretty text-brand-navy-muted">{item.answer}</p>
              </div>
            </details>
          ))}
        </ScrollReveal>
      </Container>
    </section>
  );
}
