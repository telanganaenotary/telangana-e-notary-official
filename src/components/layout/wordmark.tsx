// Brand wordmark `TELANGANA e-NOTARY` (the one permitted hard-coded string, structure.md §4), drawn
// with the geometry of the supplied lockup (public/brand/logo.svg: text from x 228, both lines and
// the teal bar 386 units wide). SVG text uses the self-hosted Roboto Slab through `font-display`.
// `textLength` pins every line to its box, so a font swap never changes the layout (CLS).
// All variants are decorative: the surrounding link or landmark carries the accessible name.

const TEXT = "font-display";
const BRAND = "TELANGANA";
const PRODUCT = "e-NOTARY";

/** Two-line header wordmark with the teal bar. Pair with <Seal> at the same height. */
export function LockupWordmark({ className }: { className?: string }) {
  return (
    <svg viewBox="228 4 386 192" width="386" height="192" aria-hidden="true" focusable="false" className={className}>
      <text x="228" y="96" textLength="386" lengthAdjust="spacing" fontSize="50" fontWeight="700" className={`${TEXT} fill-navy-900`}>
        {BRAND}
      </text>
      <text x="228" y="156" textLength="386" lengthAdjust="spacing" fontSize="68" fontWeight="800" className={`${TEXT} fill-navy-900`}>
        {PRODUCT}
      </text>
      <rect x="228" y="170" width="386" height="9" rx="1" className="fill-teal-700" />
    </svg>
  );
}

/** Short header wordmark below 360 px: `e-NOTARY` and the teal bar. */
export function ShortWordmark({ className }: { className?: string }) {
  return (
    <svg viewBox="226 104 390 78" width="390" height="78" aria-hidden="true" focusable="false" className={className}>
      <text x="228" y="156" textLength="386" lengthAdjust="spacing" fontSize="68" fontWeight="800" className={`${TEXT} fill-navy-900`}>
        {PRODUCT}
      </text>
      <rect x="228" y="170" width="386" height="9" rx="1" className="fill-teal-700" />
    </svg>
  );
}

/**
 * Oversized footer wordmark: stacked below md (same proportions as the lockup), one line from md.
 * Decorative navy-800 on navy-900. Revealed by `.footer-wordmark` in src/styles/motion.css.
 * Font sizes are fitted to Fraunces so each line's natural width is within 1 % of the 1000-unit box
 * (measured 992, 992 and 999 units); `textLength` only absorbs fallback-font differences, so the
 * letters are never visibly stretched. Fraunces cap height is 0.7 em: baselines sit one cap height
 * plus 3 units below the top, and the stacked lines are 30 units apart.
 */
export function FooterWordmark({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={["footer-wordmark", className].filter(Boolean).join(" ")}>
      <svg viewBox="0 0 1000 302" width="1000" height="302" focusable="false" className="block h-auto w-full md:hidden">
        <text x="0" y="122" textLength="1000" lengthAdjust="spacing" fontSize="170" fontWeight="700" className={`${TEXT} fill-navy-800`}>
          {BRAND}
        </text>
        <text x="0" y="298" textLength="1000" lengthAdjust="spacing" fontSize="209" fontWeight="800" className={`${TEXT} fill-navy-800`}>
          {PRODUCT}
        </text>
      </svg>
      <svg viewBox="0 0 1000 74" width="1000" height="74" focusable="false" className="hidden h-auto w-full md:block">
        <text x="0" y="70" textLength="1000" lengthAdjust="spacing" fontSize="91.3" fontWeight="800" className={`${TEXT} fill-navy-800`}>
          {`${BRAND} ${PRODUCT}`}
        </text>
      </svg>
    </div>
  );
}
