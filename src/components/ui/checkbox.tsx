import type { ComponentPropsWithRef, ReactNode } from "react";
import { ErrorIcon } from "./icons";

// Checkbox (docs/02 §5): native input, 24 px control inside a label at least 44 px high, so the
// whole row is the hit area. Hint and error are linked with aria-describedby. Server-safe.

type CheckboxProps = Omit<ComponentPropsWithRef<"input">, "type" | "id" | "children" | "aria-invalid"> & {
  id: string;
  label: ReactNode;
  hint?: ReactNode;
  /** Already-translated error text. */
  error?: ReactNode;
  /** Visible "(required)" text from the dictionary. Setting it marks the input required. */
  requiredLabel?: string;
  wrapperClassName?: string;
};

export function Checkbox({ id, label, hint, error, requiredLabel, wrapperClassName, className, required, ...props }: CheckboxProps) {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId, props["aria-describedby"]].filter(Boolean).join(" ") || undefined;

  return (
    <div className={["flex flex-col", wrapperClassName].filter(Boolean).join(" ")}>
      <label htmlFor={id} className="flex min-h-11 cursor-pointer items-start gap-3 py-2.5">
        <input
          {...props}
          type="checkbox"
          id={id}
          required={required ?? (requiredLabel ? true : undefined)}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={["size-6 shrink-0 accent-teal-700", className].filter(Boolean).join(" ")}
        />
        <span>
          {label}
          {requiredLabel ? <span className="ml-1 text-text-muted">{requiredLabel}</span> : null}
        </span>
      </label>
      {hint ? (
        <p id={hintId} className="-mt-1.5 pl-9 text-small text-text-muted">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className="mt-1 flex items-start gap-1.5 pl-9 text-small font-semibold text-danger">
          <ErrorIcon className="mt-0.5 size-4 shrink-0" />
          <span>{error}</span>
        </p>
      ) : null}
    </div>
  );
}
