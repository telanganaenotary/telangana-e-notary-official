import type { ReactNode } from "react";

// Badge (docs/02 §5): compact status label. The text carries the meaning; colour only reinforces
// it (WCAG 1.4.1). Text is at least 14 px. amber-800 on amber-50 = 6.84:1, navy-900 on navy-50 > 14:1.

export type BadgeTone = "neutral" | "notice";

const TONES: Record<BadgeTone, string> = {
  neutral: "border-navy-900 bg-navy-50 text-navy-900",
  notice: "border-amber-brand bg-amber-50 text-amber-800",
};

export function Badge({ tone = "neutral", className, children }: { tone?: BadgeTone; className?: string; children: ReactNode }) {
  return (
    <span
      className={["inline-flex items-center rounded-full border px-2.5 py-0.5 text-small font-semibold whitespace-nowrap", TONES[tone], className]
        .filter(Boolean)
        .join(" ")}
    >
      {children}
    </span>
  );
}
