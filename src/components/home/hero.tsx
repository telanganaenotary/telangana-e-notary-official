import Link from "next/link";
import { Container } from "@/components/layout/container";
import { ArrowRightIcon } from "@/components/ui/icons";
import type { HomeDictionary } from "@/lib/i18n/types";
import { CTA_PRIMARY, CTA_SECONDARY, EYEBROW } from "./classes";
import { HomeIcon } from "./home-icons";
import { HeroStage } from "./hero-stage";
import { DocumentFacts, LivingDocument } from "./living-document";

// Home hero, section 1 (docs/11 Amendment A2, A3). Editorial 6/6 split at lg, one column below.
// Left: eyebrow with a 6 px crimson square, the H1 (Roboto Slab 800, teal highlight phrase on a
// static marker band), the sub-line, two 48 px CTAs and the assurance bar. The whole left column is
// static: no animation, no inline style, so the H1 text stays the LCP element. Right: the living
// document (an agreement, a routing slip and an ink stamp) inside the HeroStage island, the only
// part that moves. Branding is "Telangana e-Notary" only: no business legal name or street address
// appears in the hero (owner rule).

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

  return (
    <section aria-labelledby="home-hero" className="overflow-clip bg-white">
      <Container className="grid gap-12 pt-10 pb-16 md:pt-14 md:pb-20 lg:grid-cols-12 lg:items-center lg:gap-10 lg:pt-16 lg:pb-24">
        <div className="flex min-w-0 flex-col lg:col-span-6 lg:pr-4">
          <p className={`${EYEBROW} flex items-center gap-3 text-navy-800`}>
            <span aria-hidden="true" className="size-1.5 shrink-0 bg-seal" />
            <span aria-hidden="true" className="h-px w-8 shrink-0 bg-navy-900/30" />
            <span>{hero.eyebrow}</span>
          </p>

          <h1 id="home-hero" className="mt-6 text-[clamp(2.125rem,1.3rem+3.4vw,3.625rem)] leading-[1.08] font-extrabold tracking-[-0.025em] text-navy-900">
            {before}
            {highlight ? <span className={HIGHLIGHT}>{highlight}</span> : null}
            {after}
          </h1>

          <p className="mt-5 max-w-[34rem] text-body-lg text-text-secondary">{hero.subline}</p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={hero.primaryCta.href} className={`${CTA_PRIMARY} group`}>
              {hero.primaryCta.label}
              <ArrowRightIcon className="size-5 transition-transform duration-300 motion-safe:group-hover:translate-x-1" />
            </Link>
            <Link href={hero.secondaryCta.href} className={CTA_SECONDARY}>
              {hero.secondaryCta.label}
            </Link>
          </div>

          <ul className="mt-7 grid gap-3 border-t border-border-subtle pt-5 sm:grid-cols-3 sm:gap-4">
            {hero.assurances.map((item) => (
              <li key={item.label} className="flex items-center gap-2.5 text-small leading-snug font-semibold text-navy-900">
                <HomeIcon name={item.icon} className="size-7" />
                <span>{item.label}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mx-auto w-full min-w-0 max-w-[34rem] lg:col-span-6 lg:max-w-none">
          <HeroStage labels={hero.lifecycle.motion} caption={<DocumentFacts facts={hero.lifecycle.facts} />}>
            <LivingDocument lifecycle={hero.lifecycle} />
          </HeroStage>
        </div>
      </Container>
    </section>
  );
}
