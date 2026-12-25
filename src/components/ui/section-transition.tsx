/**
 * The one approved section joint: the Light (#F4F6FA) -> Dark (#081422) "reeded veil".
 *
 * PERMANENT SITEWIDE RULE (locked 2026-12). There is exactly one transition and it has no variants.
 * Do not add, restore or parameterise another one without owner sign-off. Retired for good:
 * glass-horizon, prism-slant, folio-curtain, feathered-horizon.
 *
 * - RULE: Always place `<SectionTransition />` above ANY dark-background (#081422) section that is
 *   preceded by a light (#F4F6FA) section. On the home page that is "How it works" and the
 *   "All 9 Services" 3D capsule strip; on internal pages it is any dark section that follows a
 *   light one. The dark section below drops its top border and trims its top padding, because the
 *   veil's dark half already supplies that space.
 * - EXCLUSION: NEVER place it above the global Footer or on a Dark -> Light section exit. Those
 *   edges stay clean, direct edges (a plain full-width colour change with balanced section
 *   padding, no band, no fade strip).
 *
 * Place it as the sibling between the two full-bleed sections. It is a Server Component with no
 * client JS: one decorative `<div aria-hidden="true">` holding one empty `<span>`. Every visual is
 * CSS in src/styles/design-system.css (`.st`, `.st-veil*`), built on the @theme tokens in
 * globals.css.
 *
 * The look: a 40-64 px band (40 px at 360, 54 px at 1024, 64 px from 1440) that dissolves the light
 * canvas into navy-dark through wide 32 px fluted glass panes at whisper contrast (6 % edges, 2 %
 * grooves), masked out at both ends, with a teal refraction on the left and a crimson one on the
 * right. The band overlaps both neighbours by 1 px, so no sub-pixel line shows at either seam. The
 * light section above should fade any glow layer that touches the seam (`seam-fade-*` utilities).
 * Scroll motion runs only with `animation-timeline: view()` and `prefers-reduced-motion:
 * no-preference`, on translate only. The resting styles are the finished picture. Nothing inside is
 * focusable or carries text.
 */
export type SectionTransitionProps = { className?: string };

export function SectionTransition({ className }: SectionTransitionProps) {
  return (
    <div
      aria-hidden="true"
      data-variant="reeded-veil"
      className={["st st-veil", "pointer-events-none select-none", className].filter(Boolean).join(" ")}
    >
      <span className="st-veil-flutes" />
    </div>
  );
}
