// Shared home-page class strings (docs/11 Amendment A2). Tokens only: no default Tailwind colours.
// Buttons stay at least 48 px high. Contrast: white on teal-700 5.47:1, navy-900 on white 14.8:1.

/** Teal primary action. */
export const CTA_PRIMARY =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-teal-700 px-6 font-semibold text-white no-underline shadow-md shadow-navy-900/10 transition-colors hover:bg-teal-800 active:bg-teal-800";

/** Quiet secondary action on white or snow. */
export const CTA_SECONDARY =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-navy-900/20 bg-surface px-6 font-semibold text-navy-900 no-underline transition-colors hover:bg-navy-50 active:bg-navy-50";

/** White action on a navy surface (use inside data-surface="dark"). */
export const CTA_ON_DARK =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-white px-6 font-semibold text-navy-900 no-underline shadow-md shadow-navy-950/30 transition-colors hover:bg-navy-50 active:bg-navy-50";

/** Inline text link with a trailing arrow (the arrow nudges on hover via the `group` class). */
export const ARROW_LINK =
  "group inline-flex min-h-11 items-center gap-2 font-semibold text-teal-700 underline-offset-4 hover:text-teal-800 hover:underline";

/** Section H2: Noto Serif 600, tight editorial tracking. Add the colour at the call site. */
export const H2 = "text-[clamp(1.625rem,1.2rem+1.6vw,2.375rem)] leading-[1.12] font-semibold tracking-[-0.025em]";

/** Card H3. Add the colour at the call site. */
export const H3 = "text-[clamp(1.25rem,1.1rem+0.6vw,1.5rem)] leading-tight font-semibold tracking-[-0.015em]";

/** Small uppercase eyebrow. */
export const EYEBROW = "text-xs font-semibold tracking-widest uppercase";

/** Dual-tone icon tile on light surfaces. */
export const ICON_TILE = "flex shrink-0 items-center justify-center rounded-xl bg-teal-50 ring-1 ring-teal-700/15 ring-inset";

/** Arrow inside ARROW_LINK and card links: moves 4 px when motion is allowed. */
export const ARROW_NUDGE = "size-4 shrink-0 transition-transform duration-300 motion-safe:group-hover:translate-x-1";
