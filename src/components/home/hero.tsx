import { Container } from "@/components/layout/container";
import { PleadingMargin } from "@/components/layout/pleading-margin";
import { ButtonLink } from "@/components/ui/button";
import { GuillocheDivider } from "@/components/ui/guilloche";
import { PointerTilt } from "@/components/ui/pointer-tilt";
import type { HomeDictionary } from "@/lib/i18n/types";
import { PaperStack } from "./paper-stack";
import { QuickActionsCard } from "./quick-actions-card";

// Home hero, § 00 (docs/11 §6 item 00, D1, D4). White canvas, 7/5 split at lg, one column below.
// The H1, sub-line and CTAs are static: they never animate, so the H1 text stays the LCP element.
// Only the decorative paper stack moves (after first paint), and the right column tilts with a fine
// pointer on desktop. Branding is "Telangana e-Notary" only: no business legal name or street
// address appears in the hero (owner rule).

type Hero = HomeDictionary["hero"];

export function HomeHero({ hero }: { hero: Hero }) {
  return (
    <PleadingMargin as="section" aria-labelledby="home-hero" className="overflow-clip bg-white">
      <Container className="grid gap-10 pt-8 pb-14 md:pt-14 md:pb-20 lg:grid-cols-12 lg:items-center lg:gap-8 lg:pt-16 lg:pb-24">
        <div className="flex flex-col gap-5 lg:col-span-7 lg:pr-6">
          <h1 id="home-hero" className="text-display font-extrabold text-navy-900">
            {hero.title}
          </h1>
          <p className="max-w-prose text-body-lg text-text-secondary">{hero.subline}</p>
          <div className="mt-1 flex flex-wrap gap-3">
            <ButtonLink href={hero.primaryCta.href} className="btn-ink">
              {hero.primaryCta.label}
            </ButtonLink>
            <ButtonLink href={hero.secondaryCta.href} variant="secondary">
              {hero.secondaryCta.label}
            </ButtonLink>
          </div>
        </div>

        <div className="lg:col-span-5">
          <PointerTilt className="mx-auto flex max-w-[30rem] flex-col">
            <PaperStack art={hero.art} />
            <QuickActionsCard
              quickActions={hero.quickActions}
              className="relative z-10 mx-2 -mt-12 sm:mx-8 lg:mr-10 lg:-ml-8 lg:-mt-24"
            />
          </PointerTilt>
        </div>
      </Container>
      <GuillocheDivider />
    </PleadingMargin>
  );
}
