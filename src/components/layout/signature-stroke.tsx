// Signature stroke (SD-5, docs/11 §2.1): a generic hand-drawn flourish, not anyone's signature.
// Drawn with `.draw` (stroke-dashoffset on pathLength="1") as it scrolls into view; fully drawn
// without scroll-timeline support or under reduced motion. Decorative.

export function SignatureStroke({ className, late = false }: { className?: string; late?: boolean }) {
  return (
    <svg viewBox="0 0 240 60" width="240" height="60" aria-hidden="true" focusable="false" className={className}>
      <path
        pathLength={1}
        className={late ? "draw draw-late stroke-teal-300" : "draw stroke-teal-300"}
        fill="none"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M6 44C18 30 30 12 40 16S34 50 46 46 66 18 76 26 72 50 86 44 110 22 120 30 124 48 140 42 168 26 186 28 210 34 234 30"
      />
    </svg>
  );
}
