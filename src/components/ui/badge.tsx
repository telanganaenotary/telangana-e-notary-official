import type { ReactNode } from "react";

// Badge (docs/02 §5): compact status label. The text carries the meaning; colour only reinforces
// it (WCAG 1.4.1). Text is at least 14 px. Contrast: amber-800 on amber-50 6.84:1, navy-900 on
// navy-50 > 14:1, crimson on crimson-light 5.93:1, teal-dark on teal-light 5.25:1.
//
// Tones (docs/02 §1.4): `crimson` for active, verified and heritage labels; `teal` for success and
// action-related states; `glass` on canvas-light or over imagery; `notice` for cautions. The three
// brand tones are the badge-* utilities in src/styles/design-system.css (they set the border too).
// This module also renders inside the client catalogue results, so it stays small.

export type BadgeTone = "neutral" | "notice" | "crimson" | "teal" | "glass";

const TONES: Record<BadgeTone, string> = {
  neutral: "border border-navy-900 bg-navy-50 text-navy-900",
  notice: "border border-amber-brand bg-amber-50 text-amber-800",
  crimson: "badge-crimson",
  teal: "badge-teal",
  glass: "badge-glass",
};

export function Badge({ tone = "neutral", className, children }: { tone?: BadgeTone; className?: string; children: ReactNode }) {
  return (
    <span
      className={["inline-flex items-center rounded-full px-2.5 py-0.5 text-small font-semibold whitespace-nowrap", TONES[tone], className]
        .filter(Boolean)
        .join(" ")}
    >
      {children}
    </span>
  );
}
