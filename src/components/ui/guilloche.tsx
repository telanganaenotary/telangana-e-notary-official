// Guilloche divider and corner mark (SD-3, docs/11 §2.1). Generic security-print style patterns
// from public/brand/pattern/*.svg, applied as a CSS mask (src/styles/motion.css) and coloured with
// currentColor, so the same navy file works on white and on navy. Decorative, aria-hidden.
//
// Opacity follows docs/11 SD-3 (5–8 %): navy-900 at 7 % on light surfaces, navy-100 at 8 % on navy.

type Tone = "ink" | "on-dark";

const TONE: Record<Tone, string> = {
  ink: "text-navy-900 opacity-[0.07]",
  "on-dark": "text-navy-100 opacity-[0.08]",
};

interface GuillocheProps {
  tone?: Tone;
  className?: string;
}

export function GuillocheDivider({ tone = "ink", className }: GuillocheProps) {
  return <div aria-hidden="true" className={["guilloche-divider w-full", TONE[tone], className].filter(Boolean).join(" ")} />;
}

/** 64 px corner mark; rotate it with a class (e.g. `-scale-x-100`) for other corners. */
export function GuillocheCorner({ tone = "ink", className }: GuillocheProps) {
  return <div aria-hidden="true" className={["guilloche-corner", TONE[tone], className].filter(Boolean).join(" ")} />;
}
