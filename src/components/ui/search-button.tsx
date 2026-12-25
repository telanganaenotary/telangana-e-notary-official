import type { ComponentPropsWithoutRef } from "react";
import { buttonSearch } from "@/styles/tokens";

// SearchButton (docs/02 §5 Button, `search`): compact submit beside a search input. Teal-dark at
// rest, navy on hover, navy-dark when pressed; white label on all three (5.47:1 or higher). Same
// 48 px height as the input it sits next to. Submits by default.

type SearchButtonProps = ComponentPropsWithoutRef<"button">;

export function SearchButton({ type = "submit", className, ...props }: SearchButtonProps) {
  return <button type={type} className={[buttonSearch, className].filter(Boolean).join(" ")} {...props} />;
}
