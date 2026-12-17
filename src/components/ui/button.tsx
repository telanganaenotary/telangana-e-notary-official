import Link from "next/link";
import type { ComponentPropsWithoutRef } from "react";
import { SpinnerIcon } from "./icons";

// Button (docs/02 §5). Min 48 px high, 44 px wide. Loading keeps the label and sets aria-busy.
// Never `disabled` for validation: submit stays enabled and the form shows an error summary.

export type ButtonVariant = "primary" | "secondary" | "on-dark";

const BASE =
  "inline-flex min-h-12 min-w-11 items-center justify-center gap-2 rounded-control px-5 font-sans text-body font-semibold no-underline transition-colors";

const VARIANTS: Record<ButtonVariant, string> = {
  // white on teal-700 = 5.47, on teal-800 = 7.58 (docs/02 §1.2)
  primary: "bg-teal-700 text-white hover:bg-teal-800 active:bg-teal-800",
  secondary: "border border-border-control bg-white text-text hover:bg-surface-alt",
  // teal-300 on navy = 7.97; use inside data-surface="dark" so the focus ring switches too
  "on-dark": "border border-teal-300 bg-transparent text-teal-300 hover:bg-navy-800",
};

export function buttonClasses(variant: ButtonVariant = "primary", className?: string): string {
  return [BASE, VARIANTS[variant], className].filter(Boolean).join(" ");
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
