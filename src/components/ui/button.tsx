import Link from "next/link";
import type { ComponentPropsWithoutRef } from "react";
import { buttonBase as BASE, buttonPrimary } from "@/styles/tokens";
import { SpinnerIcon } from "./icons";

// Button (docs/02 §5). Min 48 px high, 44 px wide. Loading keeps the label and sets aria-busy.
// Never `disabled` for validation: submit stays enabled and the form shows an error summary.
//
// Teal is the action colour (docs/02 §1.4). Text-bearing teal is teal-dark: white on it is 5.47:1,
// and 7.58:1 on the teal-deep hover. Brand teal #0D9488 would be 3.74:1, below AA.
// The text-link action and the compact search submit are <ActionLink> (./action-link) and
// <SearchButton> (./search-button): separate modules, so the header chunk does not carry them.

export type ButtonVariant = "primary" | "secondary" | "on-dark";


const VARIANTS: Record<ButtonVariant, string> = {
  primary: buttonPrimary,
  secondary: `${BASE} border border-border-control bg-white text-text hover:bg-surface-alt`,
  // teal-300 on navy = 7.97; use inside data-surface="dark" so the focus ring switches too
  "on-dark": `${BASE} border border-teal-300 bg-transparent text-teal-300 hover:bg-navy-800`,
};

export function buttonClasses(variant: ButtonVariant = "primary", className?: string): string {
  return [VARIANTS[variant], className].filter(Boolean).join(" ");
}

type ButtonProps = ComponentPropsWithoutRef<"button"> & {
  variant?: ButtonVariant;
  loading?: boolean;
};

export function Button({ variant = "primary", loading = false, type = "button", className, children, ...props }: ButtonProps) {
  return (
    <button type={type} aria-busy={loading || undefined} className={buttonClasses(variant, className)} {...props}>
      {loading ? <SpinnerIcon /> : null}
      {children}
    </button>
  );
}

type ButtonLinkProps = ComponentPropsWithoutRef<typeof Link> & { variant?: ButtonVariant };

/** A link styled as a button (navigation, never form submission). */
export function ButtonLink({ variant = "primary", className, ...props }: ButtonLinkProps) {
  return <Link className={buttonClasses(variant, className)} {...props} />;
}
