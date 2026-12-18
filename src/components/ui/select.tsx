import type { ComponentPropsWithoutRef } from "react";
import { CONTROL_CLASS } from "./field";

// Select (docs/02 §5): native <select>, 48 px, 16 px text. Native keeps the OS picker on mobile
// and full keyboard support. Pass <option>s as children; the placeholder option is the form's job.

export function Select({ className, children, ...props }: ComponentPropsWithoutRef<"select">) {
  return (
    <select className={[CONTROL_CLASS, "py-2", className].filter(Boolean).join(" ")} {...props}>
      {children}
    </select>
  );
}
