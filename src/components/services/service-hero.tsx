import { ButtonLink } from "@/components/ui/button";

// ServiceHero (docs/02 §4.3): H1, short description, turnaround and a call-back link to the form
// anchor (#request). The statutory note is rendered by the page directly under the H1 block.

interface ServiceHeroProps {
  title: string;
  description: string;
  turnaround: string;
  turnaroundLabel: string;
  ctaLabel: string;
  /** Hide the CTA when the form is replaced by a paused notice. */
  showCta?: boolean;
}

export function ServiceHero({ title, description, turnaround, turnaroundLabel, ctaLabel, showCta = true }: ServiceHeroProps) {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-h1 font-semibold tracking-[-0.02em] text-text">{title}</h1>
      <p className="max-w-prose text-body-lg text-text-secondary">{description}</p>
      <p className="text-text-secondary">
        <span className="font-semibold text-text">{turnaroundLabel}:</span> {turnaround}
      </p>
      {showCta ? (
        <div>
          <ButtonLink href="#request">{ctaLabel}</ButtonLink>
        </div>
      ) : null}
    </div>
  );
}
