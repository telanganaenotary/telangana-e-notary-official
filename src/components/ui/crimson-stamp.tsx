// Big crimson ink stamp for the home hero's glass tray (docs/11 Amendment A11). Server Component,
// pure vector, decorative (aria-hidden): a double ring, the stamp text running round the seal, an
// inner ring and a scales-of-justice motif over a divider. No SVG filters: the hero animates this
// layer (transform and opacity only), so it must stay cheap to composite.
//
// `text` comes from the caller's dictionary and must be an approved stamp text (docs/11 A10.3); the
// brand wordmark is appended here (the one permitted hard-coded string, structure.md §4).
// `id` keeps the text path id unique on the page.

const WORDMARK = "TELANGANA e-NOTARY";

export function CrimsonStamp({ text, id, className }: { text: string; id: string; className?: string }) {
  const arc = `${id}-arc`;
  return (
    <svg viewBox="0 0 120 120" aria-hidden="true" focusable="false" className={className}>
      <defs>
        {/* Full circle starting at 9 o'clock, clockwise: the text reads over the top first. */}
        <path id={arc} d="M17 60a43 43 0 1 1 86 0a43 43 0 1 1-86 0" />
      </defs>
      <g className="fill-seal stroke-seal" opacity="0.92">
        <circle cx="60" cy="60" r="56.5" fill="none" strokeWidth="3.6" />
        <circle cx="60" cy="60" r="50.5" fill="none" strokeWidth="1.2" />
        <text fontSize="8.6" fontWeight="800" stroke="none" letterSpacing="0.4" className="font-sans">
          <textPath href={`#${arc}`} textLength="262" lengthAdjust="spacing">
            {`${text} \u00b7 ${WORDMARK} \u00b7`}
          </textPath>
        </text>
        <circle cx="60" cy="60" r="34.5" fill="none" strokeWidth="1.4" />
        <g fill="none" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          {/* Scales: post, beam, hangers, pans, base. */}
          <path d="M60 41v29M47 47.5h26M60 41.5l-2 3h4z" />
          <path d="M49 47.5l-5 10M49 47.5l5 10M71 47.5l-5 10M71 47.5l5 10" strokeWidth="1.1" />
          <path d="M43 57.5c1.6 3.6 9.4 3.6 11 0zM65 57.5c1.6 3.6 9.4 3.6 11 0z" />
          <path d="M53 71h14" />
        </g>
        <path d="M44 77h32M49 81.5h22" fill="none" strokeWidth="1.3" strokeLinecap="round" />
        <circle cx="38" cy="79" r="1.4" stroke="none" />
        <circle cx="82" cy="79" r="1.4" stroke="none" />
      </g>
    </svg>
  );
}
