import Link from "next/link";
import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { serviceHref, type ServiceKey } from "@/lib/domain/services/keys";

// ServiceCard (docs/02 §5). The whole card is one link: the title link is stretched over the card
// with a ::after overlay, so the sub-label and description are not separate tab stops and the
// accessible name is the title. A paused service stays visible with a "Paused" badge.

interface ServiceCardProps {
  serviceKey: ServiceKey;
  title: string;
  /** One-line statutory sub-label from the static dictionary. */
  subLabel: string;
  isActive: boolean;
  pausedLabel: string;
  /** Optional decorative inline SVG. */
  icon?: ReactNode;
  className?: string;
}

export function ServiceCard({ serviceKey, title, subLabel, isActive, pausedLabel, icon, className }: ServiceCardProps) {
  return (
    <article
      className={[
        "relative flex flex-col gap-2 rounded-card border border-border-subtle bg-white p-5 shadow-card focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-focus hover:border-border-control",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {icon ? <div className="text-teal-700">{icon}</div> : null}
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="text-h3 font-bold text-text">
          <Link
            href={serviceHref(serviceKey)}
            className="no-underline after:absolute after:inset-0 after:rounded-card after:content-[''] focus-visible:outline-none"
          >
            {title}
          </Link>
        </h3>
        {isActive ? null : <Badge tone="notice">{pausedLabel}</Badge>}
      </div>
      <p className="text-text-secondary">{subLabel}</p>
    </article>
  );
}
