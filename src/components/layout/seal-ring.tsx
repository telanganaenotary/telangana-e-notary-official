import { Seal } from "@/components/ui/seal";

// Footer seal with a text ring (docs/11 §6 footer). The ring turns with the page scroll
// (`animation-timeline: scroll(root)`, src/styles/motion.css); it is static without support or
// under reduced motion. The seal in the centre never moves.
//
// The ring text is the business name and town (owner-approved factual text). It repeats
// information that the footer already states in plain text, so the whole piece is decorative.

const RING_PATH_ID = "footer-seal-ring-path";
// Circumference of the r = 86 text path, so the text closes the circle exactly.
const RING_LENGTH = 540;

export function SealRing({ text, className }: { text: string; className?: string }) {
  return (
    <div aria-hidden="true" className={["relative grid place-items-center", className].filter(Boolean).join(" ")}>
      <svg viewBox="0 0 200 200" focusable="false" className="seal-ring-text absolute inset-0 size-full">
        <defs>
          <path id={RING_PATH_ID} d="M100 14a86 86 0 1 1 0 172a86 86 0 1 1 0-172" />
        </defs>
        <g fill="none" className="stroke-navy-800" strokeWidth="1">
          <circle cx="100" cy="100" r="98.5" />
          <circle cx="100" cy="100" r="81" />
        </g>
        <text fontSize="15" fontWeight="600" className="font-display fill-navy-100">
          <textPath href={`#${RING_PATH_ID}`} textLength={RING_LENGTH} lengthAdjust="spacing">
            {text}
          </textPath>
        </text>
      </svg>
      <Seal className="relative size-[58%]" />
    </div>
  );
}
