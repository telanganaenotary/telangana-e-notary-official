// Footer brand wordmark `TELANGANA e-NOTARY` (the one permitted hard-coded string, structure.md §4),
// set as SVG text in the display font (Fraunces, through `font-display`). The header shows the
// supplied logo artwork instead (brand-logo.tsx). `textLength` pins every line to its box, so a font
// swap never changes the layout (CLS). Decorative: the surrounding landmark carries the name.

const TEXT = "font-display";
const BRAND = "TELANGANA";
const PRODUCT = "e-NOTARY";

/** Etched-glass fill: ink #eaf1ff at 14 % on top, 4 % at 68 % of the letter height, 0 % at the bottom. */
function EtchedGlass({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#eaf1ff" stopOpacity="0.14" />
        <stop offset="0.68" stopColor="#eaf1ff" stopOpacity="0.04" />
        <stop offset="1" stopColor="#eaf1ff" stopOpacity="0" />
      </linearGradient>
    </defs>
  );
}

/**
 * Oversized footer wordmark: stacked below md (same proportions as the lockup), one line from md.
 * Decorative etched glass on the deep navy: a vertical ink gradient (14 % at the top edge, 4 % at 68 %,
 * 0 % at the bottom) so the tops of the letters catch the rim light and melt into the base. SVG text
 * cannot use `bg-clip-text`, so the same gradient is a `linearGradient` paint (one per SVG: a
 * `display: none` SVG does not resolve gradients from another). Revealed by `.footer-wordmark` in
 * src/styles/motion.css.
 * Font sizes are fitted to Fraunces so each line's natural width is within 1 % of the 1000-unit box
 * (measured 992, 992 and 999 units); `textLength` only absorbs fallback-font differences, so the
 * letters are never visibly stretched. Fraunces cap height is 0.7 em: baselines sit one cap height
 * plus 3 units below the top, and the stacked lines are 30 units apart.
 */
export function FooterWordmark({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={["footer-wordmark", className].filter(Boolean).join(" ")}>
      <svg viewBox="0 0 1000 302" width="1000" height="302" focusable="false" className="block h-auto w-full md:hidden">
        <EtchedGlass id="footer-etch-stacked" />
        <text x="0" y="122" textLength="1000" lengthAdjust="spacing" fontSize="170" fontWeight="700" fill="url(#footer-etch-stacked)" className={TEXT}>
          {BRAND}
        </text>
        <text x="0" y="298" textLength="1000" lengthAdjust="spacing" fontSize="209" fontWeight="800" fill="url(#footer-etch-stacked)" className={TEXT}>
          {PRODUCT}
        </text>
      </svg>
      <svg viewBox="0 0 1000 74" width="1000" height="74" focusable="false" className="hidden h-auto w-full md:block">
        <EtchedGlass id="footer-etch-line" />
        <text x="0" y="70" textLength="1000" lengthAdjust="spacing" fontSize="91.3" fontWeight="800" fill="url(#footer-etch-line)" className={TEXT}>
          {`${BRAND} ${PRODUCT}`}
        </text>
      </svg>
    </div>
  );
}
