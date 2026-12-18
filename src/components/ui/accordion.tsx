import type { ReactNode } from "react";
import { ChevronDownIcon } from "./icons";

// Accordion item (docs/02 §5): native <details><summary>, zero client JS. Space/Enter toggle it.
// The global :focus-visible ring (globals.css) applies to <summary>. The chevron is decorative and
// rotates with the CSS `open` state. Render one <Accordion> per item inside a list.

interface AccordionProps {
  summary: ReactNode;
  children: ReactNode;
  defaultOpen?: boolean;
  className?: string;
}

export function Accordion({ summary, children, defaultOpen = false, className }: AccordionProps) {
  return (
    <details open={defaultOpen || undefined} className={["group border-b border-border-subtle", className].filter(Boolean).join(" ")}>
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 rounded-control py-3 font-semibold text-text [&::-webkit-details-marker]:hidden">
        <span>{summary}</span>
        <ChevronDownIcon className="size-5 shrink-0 transition-transform group-open:rotate-180" />
      </summary>
      <div className="pb-4 text-text-secondary">{children}</div>
    </details>
  );
}
