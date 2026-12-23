import type { ReactNode } from "react";
import { SealRule } from "@/components/home/seal-rule";
import { H2 } from "./page-classes";

// SectionHeading (PAGE_PLAN-10 §2): the home page's section head on internal pages. The 2 x 40 px
// seal rule, the editorial H2 and an optional intro. `size="panel"` is the smaller scale used for
// headings inside a column or a card.

interface SectionHeadingProps {
  id: string;
  title: ReactNode;
  intro?: ReactNode;
  size?: "section" | "panel";
  tone?: "ink" | "on-dark";
  className?: string;
}

export function SectionHeading({ id, title, intro, size = "section", tone = "ink", className }: SectionHeadingProps) {
  // Panel headings keep the previous h2 size (24 -> 32 px), one step below a section's H2.
  const heading = size === "section" ? H2 : "text-[clamp(1.5rem,1.2rem+1vw,2rem)] leading-tight font-medium tracking-[-0.02em]";
  const color = tone === "on-dark" ? "text-white" : "text-navy-900";
  return (
    <div className={className}>
      <SealRule className={size === "section" ? "mb-3" : "mb-2.5"} />
      <h2 id={id} className={`${heading} ${color} scroll-mt-24`}>
        {title}
      </h2>
      {intro ? <p className={`mt-3 max-w-prose ${tone === "on-dark" ? "text-navy-100" : "text-text-secondary"}`}>{intro}</p> : null}
    </div>
  );
}
