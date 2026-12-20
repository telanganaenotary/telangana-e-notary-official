"use client";

import type { MouseEvent, Ref } from "react";
import { ErrorIcon } from "@/components/ui/icons";

// ErrorSummary (docs/02 A6 rule 8, WCAG 3.3.1). Shown at the top of the form after a failed submit.
// The form moves focus to it (it takes a ref and has tabIndex -1), which makes a screen reader read
// the heading and the list. Each entry links to its field. A plain `#id` link does not reliably focus
// a fieldset (a radio group) or work in every browser, so the click handler focuses the control itself.

export interface ErrorSummaryItem {
  /** DOM id of the field (`fieldId(path)`). */
  id: string;
  /** Visible name of the field, when it has one. */
  label?: string;
  /** Already-translated message. */
  message: string;
}

interface ErrorSummaryProps {
  heading: string;
  items: readonly ErrorSummaryItem[];
  ref?: Ref<HTMLDivElement>;
}

/** Focuses the control for `id`: the element itself, or the first control inside a fieldset. */
export function focusField(id: string): boolean {
  const target = document.getElementById(id);
  if (!target) return false;
  const control = target.matches("input, select, textarea, button") ? target : target.querySelector<HTMLElement>("input, select, textarea, button");
  const element = control ?? target;
  element.scrollIntoView({ block: "center" });
  element.focus({ preventScroll: true });
  return true;
}

export function ErrorSummary({ heading, items, ref }: ErrorSummaryProps) {
  if (items.length === 0) return null;

  function onClick(event: MouseEvent<HTMLAnchorElement>, id: string) {
    if (focusField(id)) event.preventDefault();
  }

  return (
    <div
      ref={ref}
      tabIndex={-1}
      role="alert"
      aria-labelledby="error-summary-heading"
      className="rounded-control border-l-4 border-danger bg-danger-surface p-4 text-danger focus:outline-3 focus:outline-offset-2 focus:outline-focus"
    >
      <h2 id="error-summary-heading" className="flex items-center gap-2 text-h3 font-semibold">
        <ErrorIcon className="size-5 shrink-0" />
        {heading}
      </h2>
      <ul className="mt-2 list-disc space-y-1 pl-6">
        {items.map((item) => (
          <li key={`${item.id}:${item.message}`}>
            <a href={`#${item.id}`} onClick={(event) => onClick(event, item.id)} className="font-semibold underline underline-offset-2">
              {item.label ? `${item.label}: ` : ""}
              {item.message}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
