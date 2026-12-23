import { HomeIcon } from "@/components/home/home-icons";
import { CTA_PRIMARY, EYEBROW } from "@/components/layout/page-classes";
import { PageHero } from "@/components/layout/page-hero";
import { ArrowRightIcon } from "@/components/ui/icons";
import type { ServiceArt } from "@/data/service-media";
import type { ServiceKey } from "@/lib/domain/services/keys";
import type { NavLink } from "@/lib/i18n/types";
import { ServiceIcon } from "./service-icon";

// ServiceHero (docs/02 §4.3, PAGE_PLAN-10 §3): the service page's PageHero. Left: the H1, the short
// description, the typical turnaround as a fact line and the call-back link to the form anchor
// (#request). Right, from lg: the service's own card art (src/data/service-media.ts) in a paper frame
// with the service glyph, the same picture the visitor clicked on the home page. Below lg the art is
// not rendered as visible content (display:none, so the lazy image is never fetched) and the hero is
// text only, which keeps the H1 the phone LCP element. The statutory note follows under the hero.

interface ServiceHeroProps {
  title: string;
  description: string;
  turnaround: string;
  turnaroundLabel: string;
  ctaLabel: string;
  /** Hide the CTA when the form is replaced by a paused notice. */
  showCta?: boolean;
  serviceKey?: ServiceKey;
  art?: ServiceArt;
  breadcrumbLabel?: string;
  crumbs?: readonly NavLink[];
}

function HeroArt({ art, serviceKey, paused }: { art: ServiceArt; serviceKey: ServiceKey; paused: boolean }) {
  return (
    <div aria-hidden="true" className="relative hidden lg:block">
      <div className="relative rounded-3xl border border-navy-900/10 bg-white p-3 shadow-card">
        <div className="relative aspect-2/1 overflow-hidden rounded-2xl bg-navy-50">
          {/* Plain img on purpose: static file, next/image is banned (tech.md §8). Decorative: the H1 names the service. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={art.src}
            srcSet={art.small ? `${art.small.src} ${art.small.width}w, ${art.src} ${art.width}w` : undefined}
            sizes={art.small ? "(min-width: 80rem) 470px, 40vw" : undefined}
            width={art.width}
            height={art.height}
            alt=""
            loading="lazy"
            decoding="async"
            className={["size-full object-cover", paused ? "opacity-80 grayscale" : null].filter(Boolean).join(" ")}
          />
          <span className="absolute inset-x-0 bottom-0 h-16 bg-linear-to-t from-navy-950/15 to-transparent" />
        </div>
        <span className="absolute -bottom-5 left-8 flex size-14 items-center justify-center rounded-2xl bg-teal-50 shadow-[0_0_0_5px_var(--color-white),0_10px_24px_-10px_rgb(15_41_66/0.45)] ring-1 ring-teal-700/15 ring-inset">
          <ServiceIcon serviceKey={serviceKey} className="size-8" />
        </span>
      </div>
      {/* A 6 px seal dot on the frame corner: the card's editorial accent (docs/11 A2 §2). */}
      <span className="absolute top-6 right-6 size-1.5 rounded-full bg-seal ring-4 ring-white" />
    </div>
  );
}

export function ServiceHero({ title, description, turnaround, turnaroundLabel, ctaLabel, showCta = true, serviceKey, art, breadcrumbLabel = "", crumbs = [] }: ServiceHeroProps) {
  return (
    <PageHero
      breadcrumbLabel={breadcrumbLabel}
      crumbs={crumbs}
      title={title}
      lead={description}
      aside={art && serviceKey ? <HeroArt art={art} serviceKey={serviceKey} paused={!showCta} /> : undefined}
    >
      <div className="flex flex-col gap-6">
        <p className="flex max-w-prose items-start gap-3 rounded-2xl border border-navy-900/10 bg-white px-4 py-3 shadow-sm">
          <HomeIcon name="clock" className="mt-0.5 size-6" />
          <span className="min-w-0">
            <span className={`${EYEBROW} block text-text-muted`}>{turnaroundLabel}</span>
            <span className="mt-0.5 block font-semibold text-navy-900">{turnaround}</span>
          </span>
        </p>
        {showCta ? (
          <div>
            <a href="#request" className={`${CTA_PRIMARY} group w-full sm:w-auto`}>
              {ctaLabel}
              <ArrowRightIcon className="size-5 transition-transform duration-300 motion-safe:group-hover:translate-x-1" />
            </a>
          </div>
        ) : null}
      </div>
    </PageHero>
  );
}
