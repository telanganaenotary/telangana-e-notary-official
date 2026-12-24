// Hero ink stamp (SD-4 in crimson, docs/11 D6 and Amendment A7). Hero stage only: the shared navy
// stamp (src/components/ui/ink-stamp.tsx) stays navy everywhere else (D5).
//
// Two concentric rings, the text on a circular path, a dotted inner ring and two short strokes.
// Worn ink: fixed specks cut out through a <mask>, plus a static ink-bleed edge (feTurbulence +
// feDisplacementMap). The filter is never animated: the browser rasterises it once into the
// stamp's layer, and the scroll landing and re-press loop only move parent layers (transform /
// opacity on `.sheet-stamp` and `.sheet-press` in hero-sheet.tsx). Artwork opacity is .92.
//
// Text comes from the caller's dictionary and must be an approved option (docs/11 §10.3).
// `id` keeps the filter, mask and path ids unique.

const SPECKS: readonly (readonly [number, number, number])[] = [
  [31, 38, 1.3], [88, 33, 1], [96, 71, 1.6], [24, 77, 1.1], [62, 18, 0.9], [70, 99, 1.4],
  [44, 101, 0.8], [103, 52, 0.9], [17, 56, 1], [52, 66, 0.7], [79, 58, 0.8], [38, 24, 0.7],
];

interface HeroStampProps {
  text: string;
  id: string;
  className?: string;
}

export function HeroStamp({ text, id, className }: HeroStampProps) {
  const arc = `${id}-arc`;
  const wear = `${id}-wear`;
  const bleed = `${id}-bleed`;
  return (
    <svg viewBox="0 0 120 120" aria-hidden="true" focusable="false" className={className ? `stamp ${className}` : "stamp"}>
      <defs>
        <path id={arc} d="M19 60a41 41 0 0 1 82 0" />
        <filter id={bleed} x="-4%" y="-4%" width="108%" height="108%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="11" result="grain" />
          <feDisplacementMap in="SourceGraphic" in2="grain" scale="1.5" xChannelSelector="R" yChannelSelector="G" />
        </filter>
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
      <g filter={`url(#${bleed})`} opacity="0.92">
        <g mask={`url(#${wear})`} className="fill-crimson-700 stroke-crimson-700">
          <circle cx="60" cy="60" r="56" fill="none" strokeWidth="3.4" strokeDasharray="58 2.4 41 1.6 96 3 64 2 90" />
          <circle cx="60" cy="60" r="50.5" fill="none" strokeWidth="1.2" />
          <text fontSize="10.5" fontWeight="800" stroke="none" className="font-display">
            <textPath href={`#${arc}`} startOffset="2" textLength="124" lengthAdjust="spacing">
              {text}
            </textPath>
          </text>
          <circle cx="60" cy="60" r="37.5" fill="none" strokeWidth="1.9" strokeLinecap="round" strokeDasharray="0 4.71" />
          <path d="M42 72h36M47 78h26" fill="none" strokeWidth="1.5" strokeLinecap="round" />
        </g>
      </g>
    </svg>
  );
}
