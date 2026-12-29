import Link from "next/link";
import { ARROW_NUDGE, CTA_ON_DARK } from "@/components/home/classes";
import { SealRule } from "@/components/home/seal-rule";
import { Container } from "@/components/layout/container";
import { ArrowRightIcon } from "@/components/ui/icons";
import { ScrollReveal } from "@/components/ui/ScrollReveal";
import type { CorporateDeskDictionary } from "@/lib/i18n/types";
import { CORPORATE_DESK_PATH } from "@/lib/seo/urls";

// Home page teaser for the Corporate Legal Desk (/corporate-desk): one short, photo-backed card with
// a heading, a two-sentence description and one link printed straight onto the photo. On lg the text
// sits on the right, over a navy wash and a frosted blur layer that is masked to fade out towards the
// folder on the left, so the photo stays crisp there. Below lg the photo shows as a strip at the top
// and the same wash and frost rise from the bottom under the text.
//
// The section itself stays on the light canvas, between the services section and the first
// SectionTransition, so the Light -> Dark veil seam above "How it works" is unchanged (see
// src/views/home.tsx). Pure Server Component: 0 B of client JS. The photo is a plain <img>
// (next/image is banned, tech.md A8), lazy and async-decoded because it sits below the fold.
// Copy lives in src/content/en/corporate-desk.ts.

export function CorporateDeskTeaser({ teaser }: { teaser: CorporateDeskDictionary["teaser"] }) {
  return (
    <section aria-labelledby="home-corporate-desk" className="relative isolate bg-canvas-light pb-20 sm:pb-24 lg:pb-28">
      <Container>
        <ScrollReveal>
          <div
            data-surface="dark"
            className="group/desk relative isolate overflow-hidden rounded-card bg-navy-950 px-5 pt-28 pb-5 shadow-[0_24px_48px_-24px_rgb(8_20_34/0.45),0_8px_16px_-8px_rgb(8_20_34/0.2)] ring-1 ring-navy-900/15 sm:px-8 sm:pt-36 lg:flex lg:items-center lg:justify-end lg:px-12 lg:py-7"
          >
            {/* Photo layer, with the same alt text as the /corporate-desk hero. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={teaser.image.src}
              width={teaser.image.width}
              height={teaser.image.height}
              alt={teaser.image.alt}
              loading="lazy"
              decoding="async"
              className="absolute inset-0 -z-30 size-full object-cover object-[28%_62%] transition-transform duration-[1200ms] ease-out motion-safe:group-hover/desk:scale-[1.03] lg:object-[30%_68%]"
            />
            {/* Frosted glass behind the text, masked so it fades out towards the photo. */}
            <span
              aria-hidden="true"
              className="absolute inset-0 -z-20 backdrop-blur-md [mask-image:linear-gradient(to_top,black_55%,transparent_80%)] lg:[mask-image:linear-gradient(to_left,black_42%,transparent_72%)]"
            />
            {/* Navy wash for contrast: up from the bottom below lg, in from the right on lg. */}
            <span
              aria-hidden="true"
              className="absolute inset-0 -z-10 bg-linear-to-t from-navy-950 via-navy-950/85 via-55% to-navy-950/10 lg:bg-linear-to-l lg:from-navy-950/95 lg:via-navy-950/75 lg:via-40% lg:to-navy-950/0"
            />
            {/* Blueprint grid and a crimson glow under the text. */}
            <span
              aria-hidden="true"
              className="absolute inset-0 -z-10 bg-grid-architectural-dark [mask-image:linear-gradient(to_top,black,transparent_60%)] lg:[mask-image:linear-gradient(to_left,black,transparent_55%)]"
            />
            <span aria-hidden="true" className="absolute -right-20 -bottom-28 -z-10 size-72 rounded-full bg-brand-crimson/25 blur-3xl" />

            <div className="relative lg:max-w-[36rem]">
              <SealRule className="mb-4" />
              <h2 id="home-corporate-desk" className="font-display text-[clamp(1.5rem,1.25rem+1vw,2.125rem)] leading-tight font-medium tracking-[-0.02em] text-ink-on-dark">
                {teaser.heading} <em className="pr-[0.06em] text-crimson-on-dark italic">{teaser.headingHighlight}</em>
              </h2>
              <p className="mt-2.5 text-small leading-relaxed text-pretty text-slate-on-dark sm:text-base">{teaser.body}</p>
              <Link href={CORPORATE_DESK_PATH} className={`${CTA_ON_DARK} group mt-5 max-sm:w-full max-sm:px-4`}>
                {teaser.ctaLabel}
                <ArrowRightIcon className={ARROW_NUDGE} />
              </Link>
            </div>
          </div>
        </ScrollReveal>
      </Container>
    </section>
  );
}
