import type { ComponentPropsWithRef, ReactNode } from "react";
import { ErrorIcon } from "./icons";

// RadioGroup (docs/02 §5): <fieldset><legend> with native radios. Each option is a label at least
// 44 px high holding a 24 px control, so the whole row is the hit area. Server-safe (no hooks).
// Spread react-hook-form's `register(name)` result into `inputProps` to wire it up.

export interface RadioOption {
  value: string;
  label: ReactNode;
  hint?: ReactNode;
}

type RadioInputProps = Omit<
  ComponentPropsWithRef<"input">,
  "type" | "id" | "name" | "value" | "checked" | "defaultChecked" | "required" | "aria-invalid" | "aria-describedby"
>;

interface RadioGroupProps {
  /** Base id: the legend hint and error ids derive from it. */
  id: string;
  name: string;
  legend: ReactNode;
  options: readonly RadioOption[];
  hint?: ReactNode;
  /** Already-translated error text. */
  error?: ReactNode;
  /** Visible "(required)" text from the dictionary. */
  requiredLabel?: string;
  /** Controlled value. Leave undefined when react-hook-form owns the state. */
  value?: string;
  defaultValue?: string;
  inputProps?: RadioInputProps;
  className?: string;
}

export function RadioGroup({
  id,
  name,
  legend,
  options,
  hint,
  error,
  requiredLabel,
  value,
  defaultValue,
  inputProps,
  className,
}: RadioGroupProps) {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;

  return (
    <fieldset
      id={id}
      aria-describedby={describedBy}
      className={["flex min-w-0 flex-col gap-1", className].filter(Boolean).join(" ")}
    >
      <legend className="mb-1 font-semibold text-text">
        {legend}
        {requiredLabel ? <span className="ml-1 font-normal text-text-muted">{requiredLabel}</span> : null}
      </legend>
      {hint ? (
        <p id={hintId} className="text-small text-text-muted">
          {hint}
        </p>
      ) : null}
      {options.map((option, index) => {
        const optionId = `${id}-${index}`;
        const optionHintId = option.hint ? `${optionId}-hint` : undefined;
        return (
          <div key={option.value}>
            <label htmlFor={optionId} className="flex min-h-11 cursor-pointer items-start gap-3 py-2.5">
              <input
                type="radio"
                id={optionId}
                name={name}
                value={option.value}
                aria-describedby={optionHintId}
                {...(value !== undefined ? { checked: option.value === value } : {})}
                {...(value === undefined && defaultValue !== undefined ? { defaultChecked: option.value === defaultValue } : {})}
                {...inputProps}
                className={["size-6 shrink-0 accent-teal-700", inputProps?.className].filter(Boolean).join(" ")}
              />
              <span>{option.label}</span>
            </label>
            {option.hint ? (
              <p id={optionHintId} className="-mt-1.5 pl-9 text-small text-text-muted">
                {option.hint}
              </p>
            ) : null}
          </div>
        );
      })}
      {error ? (
        <p id={errorId} className="flex items-start gap-1.5 text-small font-semibold text-danger">
          <ErrorIcon className="mt-0.5 size-4 shrink-0" />
          <span>{error}</span>
        </p>
      ) : null}
    </fieldset>
  );
}
