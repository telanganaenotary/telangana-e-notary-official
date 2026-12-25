import Link from "next/link";
import type { ComponentPropsWithoutRef } from "react";
import { buttonLink } from "@/styles/tokens";

// ActionLink (docs/02 §5 Button, `link`): the secondary action, a semibold teal-dark text link that
// underlines on hover, with a 4 px gap for a trailing icon. 44 px hit area. #0F766E on white 5.47:1,
// on canvas-light 5.0:1.

type ActionLinkProps = ComponentPropsWithoutRef<typeof Link>;

export function ActionLink({ className, ...props }: ActionLinkProps) {
  return <Link className={[buttonLink, className].filter(Boolean).join(" ")} {...props} />;
}
