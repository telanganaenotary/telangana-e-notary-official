import type { ComponentPropsWithoutRef } from "react";
import { CONTROL_CLASS } from "./field";

// TextArea (docs/02 §5): same chrome as TextInput (16 px text so iOS does not zoom, #64748B border,
// 2 px danger border on aria-invalid). Takes the FieldControlProps from <Field> via spread.

export function TextArea({ className, rows = 5, ...props }: ComponentPropsWithoutRef<"textarea">) {
  return <textarea rows={rows} className={[CONTROL_CLASS, "min-h-32 resize-y py-2.5", className].filter(Boolean).join(" ")} {...props} />;
}
