import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { ArrowRightIcon } from "@/components/ui/icons";
import type { ServiceArt } from "@/data/service-media";
import { serviceHref, type ServiceKey } from "@/lib/domain/services/keys";
import { ServiceIcon } from "./service-icon";

// ServiceCard (docs/02 §5, docs/11 Amendment A2). The whole card is one link: the title link is
// stretched over the card with a ::after overlay, so the sub-label and the "Start request" cue are
// not separate tab stops and the accessible name is the title. A paused service stays visible with
// a "Paused" badge. Each service has its own dual-tone glyph (service-icon.tsx).
//
// Optional artwork (`art`, src/data/service-media.ts): a 2:1 flat-lay scene bleeds to the card's
// top edge, and the icon chip sits over its lower edge. The image is decorative (alt=""), lazy and
// a plain <img> (no next/image, tech.md §8). On hover/focus the scene eases in by 4 %
// (`motion-safe` only); a paused service shows its scene desaturated.
//
// Editorial details: a teal hairline at the top-left edge that extends on hover/focus, and a 6 px
// crimson seal dot that appears on hover/focus (the only crimson on the card). The lift is
// `motion-safe` only; under reduced motion the border and shadow still change.
//
// `variant="paper"` (home page only, owner request 2026-12): the same card on a warm paper tone
// (`--color-paper`) with a white inner hairline, the H3 heading scale and a quieter sub-label. The
// icon-chip and seal-dot rings switch to the paper colour so no white halo shows. Art, hover, focus,
// paused state and the one-link pattern are unchanged. /services uses the default variant. Below md
// the paper card's title and CTA gaps are 2–4 px tighter (PAGE_PLAN-09 S3).

interface ServiceCardProps {
  serviceKey: ServiceKey;
  title: string;
  /** One-line statutory sub-label from the static dictionary. */
  subLabel: string;
  isActive: boolean;
  pausedLabel: string;
  /** Visual cue at the foot of the card, e.g. "Start request". Not a separate link. */
  ctaLabel: string;
  /** Decorative scene shown across the top of the card. */
  art?: ServiceArt;
  className?: string;
  /** "paper" for the home page cards; the default keeps the /services card unchanged. */
  variant?: "default" | "paper";
  /**
   * Home only (PAGE_PLAN-09 D3): the card fills a two-column row at 768–1023 px with the art beside
   * the text, so the ninth card is not left alone in the last row. Other widths are unchanged.
   */
  wideAtMd?: boolean;
}

/** The home H3 scale (src/components/home/classes.ts), repeated so this folder stays independent. */
const PAPER_TITLE = "text-[clamp(1.25rem,1.1rem+0.6vw,1.5rem)] leading-tight font-semibold tracking-[-0.015em]";

/** Card width for `sizes`: one column below md, two from md, about 380 px in the lg column. */
const ART_SIZES = "(min-width: 64rem) 380px, (min-width: 48rem) 50vw, calc(100vw - 2rem)";

export function ServiceCard({ serviceKey, title, subLabel, isActive, pausedLabel, ctaLabel, art, className, variant = "default", wideAtMd = false }: ServiceCardProps) {
  const paper = variant === "paper";
  const wide = wideAtMd && art !== undefined;
  return (
    <article
      className={[
        "group relative flex flex-col rounded-2xl border border-navy-900/10 p-5 shadow-sm transition-[translate,border-color,box-shadow] duration-300 ease-out sm:p-6",
        paper ? "bg-paper inset-ring-1 inset-ring-white" : "bg-surface",
        "hover:border-teal-700/40 hover:shadow-md focus-within:border-teal-700/40 focus-within:shadow-md motion-safe:hover:-translate-y-1 motion-safe:focus-within:-translate-y-1",
        "focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-focus",
        art ? "hover:shadow-lg focus-within:shadow-lg" : null,
        wide ? "md:max-lg:grid md:max-lg:grid-cols-2 md:max-lg:grid-rows-[auto_auto_1fr_auto] md:max-lg:gap-x-6" : null,
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {art ? (
        <div
          className={[
            "relative -mx-5 -mt-5 aspect-2/1 overflow-hidden rounded-t-[calc(var(--radius-2xl)-1px)] bg-navy-50 sm:-mx-6 sm:-mt-6",
            wide
              ? "md:max-lg:row-span-4 md:max-lg:-my-6 md:max-lg:me-0 md:max-lg:aspect-auto md:max-lg:rounded-tr-none md:max-lg:rounded-bl-[calc(var(--radius-2xl)-1px)]"
              : null,
          ]
            .filter(Boolean)
            .join(" ")}
        >
          {/* Plain img on purpose: static file, next/image is banned (tech.md §8). Decorative: the title names the service.
              SVG art is 7–10 KB, so it loads with the page and the box is never empty while the
              reader scrolls (PAGE_PLAN-09 I1); raster art stays lazy and picks the 800 px copy on phones. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={art.src}
            srcSet={art.small ? `${art.small.src} ${art.small.width}w, ${art.src} ${art.width}w` : undefined}
            sizes={art.small ? (wide ? `(min-width: 48rem) and (max-width: 63.99rem) 50vw, ${ART_SIZES}` : ART_SIZES) : undefined}
            width={art.width}
            height={art.height}
            alt=""
            loading={art.small ? "lazy" : "eager"}
            fetchPriority="low"
            decoding="async"
            className={[
              "size-full object-cover transition-transform duration-700 ease-out motion-safe:group-hover:scale-[1.04] motion-safe:group-focus-within:scale-[1.04]",
              isActive ? null : "opacity-80 grayscale",
            ]
              .filter(Boolean)
              .join(" ")}
          />
          <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-12 bg-linear-to-t from-navy-950/12 to-transparent" />
          <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-px bg-navy-900/10" />
        </div>
      ) : null}
      <span aria-hidden="true" className="absolute top-0 left-6 z-10 h-0.5 w-10 origin-left bg-teal-brand transition-transform duration-300 group-hover:scale-x-[1.8] group-focus-within:scale-x-[1.8]" />
      <span
        aria-hidden="true"
        className={[
          "absolute top-5 right-5 z-10 size-1.5 rounded-full bg-seal opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-within:opacity-100",
          art ? (paper ? "ring-2 ring-paper" : "ring-2 ring-surface") : null,
        ]
          .filter(Boolean)
          .join(" ")}
      />
      <div className={art ? `relative z-10 -mt-7 flex items-end justify-between gap-3${wide ? " md:max-lg:mt-0" : ""}` : "flex items-start gap-3"}>
        <span
          className={[
            "flex size-12 items-center justify-center rounded-xl bg-teal-50 ring-1 ring-teal-700/15 ring-inset",
            art ? (paper ? "shadow-[0_0_0_4px_var(--color-paper),0_6px_16px_-6px_rgb(15_41_66/0.35)]" : "shadow-[0_0_0_4px_var(--color-surface),0_6px_16px_-6px_rgb(15_41_66/0.35)]") : null,
          ]
            .filter(Boolean)
            .join(" ")}
        >
          <ServiceIcon serviceKey={serviceKey} className="size-7" />
        </span>
        {isActive ? null : <Badge tone="notice">{pausedLabel}</Badge>}
      </div>
      <h3 className={paper ? `mt-3.5 md:mt-4 ${PAPER_TITLE} text-navy-900` : "mt-4 text-h3 font-semibold text-navy-900"}>
        <Link
          href={serviceHref(serviceKey)}
          className="no-underline after:absolute after:inset-0 after:rounded-2xl after:content-[''] focus-visible:outline-none"
        >
          {title}
        </Link>
      </h3>
      <p className={paper ? "mt-2 text-text-muted" : "mt-1.5 text-text-secondary"}>{subLabel}</p>
      <span className={`mt-auto inline-flex items-center gap-1.5 text-small font-semibold text-teal-700 ${paper ? "pt-4 md:pt-5" : "pt-5"}`}>
        {ctaLabel}
        <ArrowRightIcon className="size-4 transition-transform duration-300 motion-safe:group-hover:translate-x-1 motion-safe:group-focus-within:translate-x-1" />
      </span>
    </article>
  );
}
