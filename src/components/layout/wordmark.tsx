// Footer brand wordmark `TELANGANA e-NOTARY` (the one permitted hard-coded string, structure.md §4),
// set as SVG text in the display font (Fraunces, through `font-display`). The header shows the
// supplied logo artwork instead (brand-logo.tsx). `textLength` pins every line to its box, so a font
// swap never changes the layout (CLS). Decorative: the surrounding landmark carries the name.

const TEXT = "font-display";
const BRAND = "TELANGANA";
const PRODUCT = "e-NOTARY";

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
