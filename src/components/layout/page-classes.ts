// Shared class strings for the internal pages (PAGE_PLAN-10). They extend the home page's editorial
// language (src/components/home/classes.ts) so every page reads as one site. Tokens only: no default
// Tailwind colours. Contrast: teal-700 on white 5.47:1, navy-900 on white 14.8:1, text-muted 7.58:1.

export { ARROW_LINK, ARROW_NUDGE, CTA_ON_DARK, CTA_PRIMARY, CTA_SECONDARY, EYEBROW, H2, H3, ICON_TILE } from "@/components/home/classes";

/** Vertical rhythm of a full-width section on an internal page. */
export const SECTION_Y = "py-14 md:py-20";

/** White paper card. */
export const CARD = "rounded-2xl border border-navy-900/10 bg-white shadow-card";

/**
 * Hover and keyboard feedback for a card that is one link (a stretched title link): teal border, a
 * deeper shadow and a 2 px lift where motion is allowed. The focus ring is drawn on the card.
 */
export const CARD_INTERACTIVE =
  "transition-[border-color,box-shadow,translate] duration-300 ease-out hover:border-teal-700/40 hover:shadow-md focus-within:border-teal-700/40 focus-within:shadow-md focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-focus motion-safe:hover:-translate-y-0.5 motion-safe:focus-within:-translate-y-0.5";

/** Stretches a title link over its `relative` card, so the card is one tab stop named by the title. */
export const STRETCHED_LINK = "no-underline after:absolute after:inset-0 after:rounded-2xl after:content-[''] focus-visible:outline-none";

/** SD-8 serial numeral (decorative, aria-hidden at the call site). */
export const SERIAL = "font-display text-small font-semibold tabular-nums text-teal-700";

/** Small rounded label. Add the tone at the call site (CHIP_TEAL, CHIP_QUIET, CHIP_NAVY). */
export const CHIP = "inline-flex items-center gap-1.5 rounded-2xl px-2.5 py-0.5 text-small font-semibold";
/** teal-800 on teal-50: 7.18:1. */
export const CHIP_TEAL = "bg-teal-50 text-teal-800 ring-1 ring-teal-700/15 ring-inset";
/** text-secondary on white: 10.35:1. */
export const CHIP_QUIET = "bg-white text-text-secondary ring-1 ring-navy-900/15 ring-inset";
/** navy-900 on navy-50: 14:1. */
export const CHIP_NAVY = "bg-navy-50 text-navy-900 ring-1 ring-navy-900/10 ring-inset";

/** Round arrow badge at the end of a linked tile; fills teal on hover (the parent carries `group`). */
export const TILE_ARROW =
  "flex size-9 shrink-0 items-center justify-center rounded-full bg-teal-50 text-teal-700 ring-1 ring-teal-700/15 transition-colors ring-inset group-hover:bg-teal-700 group-hover:text-white group-focus-within:bg-teal-700 group-focus-within:text-white";

/** Text link inside running copy. */
export const INLINE_LINK = "font-semibold text-teal-700 underline underline-offset-4 hover:text-teal-800";
