import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { ArrowRightIcon } from "@/components/ui/icons";
import { serviceHref, type ServiceKey } from "@/lib/domain/services/keys";
import { ServiceIcon } from "./service-icon";

// ServiceCard (docs/02 §5, docs/11 Amendment A2). The whole card is one link: the title link is
// stretched over the card with a ::after overlay, so the sub-label and the "Start request" cue are
// not separate tab stops and the accessible name is the title. A paused service stays visible with
// a "Paused" badge. Each service has its own dual-tone glyph (service-icon.tsx).
//
// Editorial details: a teal hairline at the top-left edge that extends on hover/focus, and a 6 px
// crimson seal dot that appears on hover/focus (the only crimson on the card). The lift is
// `motion-safe` only; under reduced motion the border and shadow still change.

interface ServiceCardProps {
  serviceKey: ServiceKey;
  title: string;
  /** One-line statutory sub-label from the static dictionary. */
  subLabel: string;
  isActive: boolean;
  pausedLabel: string;
  /** Visual cue at the foot of the card, e.g. "Start request". Not a separate link. */
  ctaLabel: string;
  className?: string;
}

export function ServiceCard({ serviceKey, title, subLabel, isActive, pausedLabel, ctaLabel, className }: ServiceCardProps) {
  return (
    <article
      className={[
        "group relative flex flex-col rounded-2xl border border-navy-900/10 bg-surface p-5 shadow-sm transition-[translate,border-color,box-shadow] duration-300 ease-out sm:p-6",
        "hover:border-teal-700/40 hover:shadow-md focus-within:border-teal-700/40 focus-within:shadow-md motion-safe:hover:-translate-y-1 motion-safe:focus-within:-translate-y-1",
        "focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-focus",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <span aria-hidden="true" className="absolute top-0 left-6 h-0.5 w-10 origin-left bg-teal-brand transition-transform duration-300 group-hover:scale-x-[1.8] group-focus-within:scale-x-[1.8]" />
      <span aria-hidden="true" className="absolute top-5 right-5 size-1.5 rounded-full bg-seal opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-within:opacity-100" />
      <div className="flex items-start gap-3">
        <span className="flex size-12 items-center justify-center rounded-xl bg-teal-50 ring-1 ring-teal-700/15 ring-inset">
          <ServiceIcon serviceKey={serviceKey} className="size-7" />
        </span>
        {isActive ? null : <Badge tone="notice">{pausedLabel}</Badge>}
      </div>
      <h3 className="mt-4 text-h3 font-semibold text-navy-900">
        <Link
          href={serviceHref(serviceKey)}
          className="no-underline after:absolute after:inset-0 after:rounded-2xl after:content-[''] focus-visible:outline-none"
        >
          {title}
        </Link>
      </h3>
      <p className="mt-1.5 text-text-secondary">{subLabel}</p>
      <span className="mt-auto inline-flex items-center gap-1.5 pt-5 text-small font-semibold text-teal-700">
        {ctaLabel}
        <ArrowRightIcon className="size-4 transition-transform duration-300 motion-safe:group-hover:translate-x-1 motion-safe:group-focus-within:translate-x-1" />
      </span>
    </article>
  );
}
