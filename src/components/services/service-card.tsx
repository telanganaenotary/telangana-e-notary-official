import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { ArrowRightIcon } from "@/components/ui/icons";
import type { ServicePhoto } from "@/data/service-media";
import { serviceHref, type ServiceKey } from "@/lib/domain/services/keys";
import { buttonLink, buttonPrimary } from "@/styles/tokens";

// ServiceCard: the glass service card with an inset photo (Stitch "Services handled end-to-end",
// 2026-12). Used by the home page (4 featured services) and /services (all 9). Server Component.
//
// Anatomy, top to bottom, inside one 24 px padding box on `glass-card-light`:
//   1. Inset photo frame: 128 px high (136 px from lg), 8 px radius, 1 px navy hairline, nested
//      inside the padding (never full-bleed). A frosted metadata pill sits top right in the frame
//      (badge-glass, or badge-crimson for "In-person only"); a paused service adds a "Paused" pill
//      top left and shows its photo desaturated.
//   2. Fraunces title and the static statutory sub-label.
//   3. Action cue: the primary solid-teal button recipe on the featured card, otherwise the text-link
//      recipe above a hairline divider.
//
// One link per card: the title link is stretched over the card with a ::after overlay, so the photo,
// the sub-label and the cue are not extra tab stops and the link's accessible name is the title. The
// cue therefore reuses the <ButtonLink>/<ActionLink> recipes from src/styles/tokens.ts on a <span>
// instead of nesting a second link (or a <button>) inside the card link.
//
// The photo is a plain lazy <img> with its intrinsic size (no next/image, tech.md §8) and real alt
// text from the dictionary. Lift and photo zoom are `motion-safe` only.

export interface ServiceCardTag {
  label: string;
  tone: "glass" | "crimson";
  /** Set the label in JetBrains Mono with tabular numerals (prices, face values). */
  figure?: boolean;
}

interface ServiceCardProps {
  serviceKey: ServiceKey;
  title: string;
  /** One-line statutory sub-label from the static dictionary. */
  subLabel: string;
  isActive: boolean;
  pausedLabel: string;
  /** Visual cue at the foot of the card, e.g. "Start request". Not a separate link. */
  ctaLabel: string;
  photo: ServicePhoto;
  photoAlt: string;
  tag?: ServiceCardTag;
  /** Featured card: crimson top edge and the solid primary action cue. */
  featured?: boolean;
  /** Title level: h3 under a section H2 (home), h2 straight under the page H1 (/services). */
  headingLevel?: "h2" | "h3";
  className?: string;
}

export function ServiceCard({ serviceKey, title, subLabel, isActive, pausedLabel, ctaLabel, photo, photoAlt, tag, featured = false, headingLevel = "h3", className }: ServiceCardProps) {
  const Heading = headingLevel;
  return (
    <article
      data-accent={featured ? "crimson" : undefined}
      className={[
        "glass-card-light group relative flex flex-col gap-4 rounded-card p-5 sm:p-6",
        "transition-[translate] duration-300 ease-out motion-safe:hover:-translate-y-0.5 motion-safe:focus-within:-translate-y-0.5",
        "focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-focus",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div className="relative h-32 overflow-hidden rounded-lg border border-navy-900/8 bg-navy-50 lg:h-34">
        {/* Plain img on purpose: static file, next/image is banned (tech.md §8). */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={photo.src}
          width={photo.width}
          height={photo.height}
          alt={photoAlt}
          loading="lazy"
          decoding="async"
          className={[
            "size-full object-cover transition-transform duration-500 ease-out motion-safe:group-hover:scale-[1.04] motion-safe:group-focus-within:scale-[1.04]",
            isActive ? null : "opacity-80 grayscale",
          ]
            .filter(Boolean)
            .join(" ")}
        />
        {isActive ? null : (
          <Badge tone="notice" className="absolute top-2.5 left-2.5">
            {pausedLabel}
          </Badge>
        )}
        {tag ? (
          <Badge tone={tag.tone} className={`absolute top-2.5 right-2.5 shadow-sm${tag.tone === "crimson" ? "" : " backdrop-saturate-150"}${tag.figure ? " font-mono tabular-nums tracking-tight" : ""}`}>
            {tag.label}
          </Badge>
        ) : null}
      </div>

      <div className="flex flex-col gap-2">
        <Heading className="text-h3 font-semibold text-brand-navy">
          <Link
            href={serviceHref(serviceKey)}
            className="no-underline after:absolute after:inset-0 after:z-10 after:rounded-card after:content-[''] focus-visible:outline-none"
          >
            {title}
          </Link>
        </Heading>
        <p className="text-small text-text-muted">{subLabel}</p>
      </div>

      <div className={featured ? "mt-auto pt-1" : "mt-auto border-t border-navy-900/10 pt-3"}>
        <span
          className={
            featured
              ? `${buttonPrimary} group-hover:bg-brand-teal-deep`
              : `${buttonLink} group-hover:text-brand-teal-deep group-hover:underline`
          }
        >
          {ctaLabel}
          <ArrowRightIcon className="size-4 shrink-0 transition-transform duration-300 motion-safe:group-hover:translate-x-1 motion-safe:group-focus-within:translate-x-1" />
        </span>
      </div>
    </article>
  );
}
