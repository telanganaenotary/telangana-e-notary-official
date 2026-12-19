import type { ComponentPropsWithoutRef, CSSProperties, ElementType } from "react";

// Scroll reveal (docs/11 §5.1). Server Component: it only adds a class, so content is in the HTML
// and visible before, during and without hydration. The motion lives in src/styles/motion.css and
// runs only with `animation-timeline: view()` support and `prefers-reduced-motion: no-preference`.
//
// Use it for below-the-fold content only. Above-the-fold text (H1, sub-line, CTAs) never animates
// (docs/11 §4 rule 7).
//
// `stagger` reveals the direct children one after another: give each child `style={staggerIndex(i)}`.

type RevealProps<T extends ElementType> = {
  as?: T;
  stagger?: boolean;
} & Omit<ComponentPropsWithoutRef<T>, "as">;

export function Reveal<T extends ElementType = "div">({ as, stagger = false, className, ...props }: RevealProps<T>) {
  const Tag: ElementType = as ?? "div";
  return <Tag className={[stagger ? "reveal-stagger" : "reveal", className].filter(Boolean).join(" ")} {...props} />;
}

/** Inline style for the n-th child of a staggered Reveal (0-based). */
export function staggerIndex(index: number): CSSProperties {
  return { "--i": index } as CSSProperties;
}
