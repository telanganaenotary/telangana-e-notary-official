import type { ComponentPropsWithoutRef, ElementType } from "react";

// Pleading margin (SD-1, docs/11 §2.1): opt-in wrapper that draws a vertical double hairline
// (border-subtle, 1 px + 1 px, 3 px apart) in the left gutter of the 1200 px container, for the
// full height of the wrapped sections. lg+ only; a CSS pseudo-element, so it is never announced.
//
// Do not wrap a `position: sticky` element's scroll ancestor in anything that clips: the wrapper
// itself uses no overflow or containment, so sticky children keep working.

type PleadingMarginProps<T extends ElementType> = { as?: T } & Omit<ComponentPropsWithoutRef<T>, "as">;

export function PleadingMargin<T extends ElementType = "div">({ as, className, ...props }: PleadingMarginProps<T>) {
  const Tag: ElementType = as ?? "div";
  return <Tag className={["pleading-margin", className].filter(Boolean).join(" ")} {...props} />;
}
