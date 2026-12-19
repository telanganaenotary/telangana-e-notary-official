import type { ReactNode } from "react";

// Dual-tone icon frame (docs/11 Amendment A2). A 32-unit grid with a soft tinted back shape and
// crisp 1.75 strokes, drawn inline: no icon library, zero JS, always decorative (aria-hidden), so the
// text beside it carries the meaning. Glyphs use four classes styled in src/styles/duo-icons.css:
//
//   duo-b  tinted back shape (teal-brand at 15 %)   duo-l  main stroke (navy-900)
//   duo-a  accent stroke (teal-700)                  duo-d  micro seal dot (crimson, used sparingly)
//
// Inside a `duo-on-dark` ancestor the same glyph switches to white strokes and teal-300 accents.

export function DuoIcon({ children, className = "size-7", name }: { children: ReactNode; className?: string; name?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      data-icon={name}
      className={["duo shrink-0", className].filter(Boolean).join(" ")}
    >
      {children}
    </svg>
  );
}
