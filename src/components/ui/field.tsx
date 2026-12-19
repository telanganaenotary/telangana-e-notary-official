import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { ErrorIcon } from "./icons";

// Field (docs/02 §5, WCAG 1.3.1, 3.3.1–3.3.3). Label above the control (never placeholder-only),
// hint and error linked via aria-describedby, error shown as icon + text with aria-invalid.
// Works in Server and Client Components (no hooks), so forms can reuse it on Day 8.

/** Props that Field hands to its control. Spread them onto the input/select/textarea. */
export interface FieldControlProps {
  id: string;
  required?: boolean;
  "aria-invalid"?: true;
  "aria-describedby"?: string;
}

interface FieldProps {
  id: string;
  label: ReactNode;
  hint?: ReactNode;
  /** Already-translated error text (the form layer maps Zod dictionary keys to copy). */
  error?: ReactNode;
  /** Visible "(required)" text from the dictionary. Setting it marks the control required. */
  requiredLabel?: string;
  /** Visible "(optional)" text. Display only: never sets `required`. Ignored when `requiredLabel` is set. */
  optionalLabel?: string;
  className?: string;
  children: (control: FieldControlProps) => ReactNode;
}

export function Field({ id, label, hint, error, requiredLabel, optionalLabel, className, children }: FieldProps) {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={["flex flex-col gap-1.5", className].filter(Boolean).join(" ")}>
      <label htmlFor={id} className="font-semibold text-text">
        {label}
        {requiredLabel || optionalLabel ? (
          <span className="ml-1 font-normal text-text-muted">{requiredLabel ?? optionalLabel}</span>
        ) : null}
      </label>
      {hint ? (
        <p id={hintId} className="text-small text-text-muted">
          {hint}
        </p>
      ) : null}
      {children({
        id,
        required: requiredLabel ? true : undefined,
        "aria-invalid": error ? true : undefined,
        "aria-describedby": describedBy,
      })}
      {error ? (
        <p id={errorId} className="flex items-start gap-1.5 text-small font-semibold text-danger">
          <ErrorIcon className="mt-0.5 size-4 shrink-0" />
          <span>{error}</span>
        </p>
      ) : null}
    </div>
  );
}

/** Shared control chrome (docs/02 §5): 48 px, 16 px text, #64748B border, 2 px danger border when invalid. */
export const CONTROL_CLASS =
  "block min-h-12 w-full rounded-control border border-border-control bg-white px-3 text-body text-text aria-invalid:border-2 aria-invalid:border-danger";

/** Text input styled for Field: 48 px high, 16 px text (no iOS zoom), #64748B border. */
export function TextInput({ className, type = "text", ...props }: ComponentPropsWithoutRef<"input">) {
  return <input type={type} className={[CONTROL_CLASS, className].filter(Boolean).join(" ")} {...props} />;
}
