import type { ComponentPropsWithoutRef, ElementType } from "react";

// Page container (docs/02 §4): max 1200 px, 16 px gutters, 24 px from md.

type ContainerProps<T extends ElementType> = {
  as?: T;
} & Omit<ComponentPropsWithoutRef<T>, "as">;

export function Container<T extends ElementType = "div">({ as, className, ...props }: ContainerProps<T>) {
  const Tag: ElementType = as ?? "div";
  return <Tag className={["mx-auto w-full max-w-[1200px] px-4 md:px-6", className].filter(Boolean).join(" ")} {...props} />;
}
