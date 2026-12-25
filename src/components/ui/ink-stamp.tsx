// Ink stamp (SD-4, docs/11 §2.1, §5.4): double ring, tilted −8° by `.stamp`, landing once with the
// `stamp` keyframe where motion is allowed (src/styles/motion.css). Navy by default; `tone="crimson"`
// is the seal crimson (#B91C1C) of the hero's notary seal, used on the How it works affidavit (owner
// redesign 2026-12-24). Decorative: always aria-hidden.
//
// The worn-ink edge is vector-only: fixed specks and dashed gaps cut out through an SVG <mask>.
// No feTurbulence or other SVG filter, so nothing is re-rasterised while it moves on touch devices.
//
// Text comes from the caller's dictionary and must be one of the approved options in docs/11 §10.3.
// `id` keeps the mask and text-path ids unique when more than one stamp is on a page.

const SPECKS: readonly (readonly [number, number, number])[] = [
  [31, 38, 1.3], [88, 33, 1], [96, 71, 1.6], [24, 77, 1.1], [62, 18, 0.9], [70, 99, 1.4],
  [44, 101, 0.8], [103, 52, 0.9], [17, 56, 1], [52, 66, 0.7], [79, 58, 0.8], [38, 24, 0.7],
];

const TONE = { navy: "fill-navy-900 stroke-navy-900", crimson: "fill-seal stroke-seal" } as const;

interface InkStampProps {
  text: string;
  id: string;
  className?: string;
  tone?: keyof typeof TONE;
}

export function InkStamp({ text, id, className, tone = "navy" }: InkStampProps) {
  const arc = `${id}-arc`;
  const wear = `${id}-wear`;
  return (
    <svg viewBox="0 0 120 120" aria-hidden="true" focusable="false" className={className ? `stamp ${className}` : "stamp"}>
      <defs>
        <path id={arc} d="M19 60a41 41 0 0 1 82 0" />
        <mask id={wear}>
          <rect width="120" height="120" fill="#fff" />
          <g fill="#000">
            {SPECKS.map(([cx, cy, r]) => (
              <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} />
            ))}
          </g>
          <path d="M14 70c6 2 9 1 12-1M90 20c3 3 6 4 10 4M58 104c4-2 7-2 11 0" fill="none" stroke="#000" strokeWidth="1.1" strokeLinecap="round" />
        </mask>
      </defs>
      <g mask={`url(#${wear})`} className={TONE[tone]} opacity="0.9">
        <circle cx="60" cy="60" r="56" fill="none" strokeWidth="3.4" strokeDasharray="58 2.4 41 1.6 96 3 64 2 90" />
        <circle cx="60" cy="60" r="50.5" fill="none" strokeWidth="1.2" />
        <text fontSize="10.5" fontWeight="800" stroke="none" className="font-display">
          <textPath href={`#${arc}`} startOffset="2" textLength="124" lengthAdjust="spacing">
            {text}
          </textPath>
        </text>
        <path d="M24 66a36 36 0 0 0 72 0" fill="none" strokeWidth="2.2" strokeLinecap="round" strokeDasharray="0 5.4" />
        <path d="M42 72h36M47 78h26" fill="none" strokeWidth="1.5" strokeLinecap="round" />
      </g>
    </svg>
  );
}
