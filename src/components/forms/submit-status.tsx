"use client";

import { useEffect, useRef, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { fillTemplate } from "@/lib/forms/helpers";
import type { FormsDictionary } from "@/lib/i18n/types";

// SubmitStatus (docs/02 A5). One aria-live="polite" region that always exists, so a change inside it
// is announced. It shows nothing when idle, "Sending..." while a request is in flight, a failure
// message after a non-2xx answer, and the success view after a 200: the reference in large type with
// a one-click Copy button, "What happens next" (3 bullets) and the office hours. On success focus
// moves to the heading, because the form is replaced by this view.

export type SubmitState =
  | { kind: "idle" }
  | { kind: "submitting" }
  | { kind: "failure"; message: string }
  | { kind: "success"; ref: string; duplicate: boolean };

interface SubmitStatusProps {
  state: SubmitState;
  dict: FormsDictionary;
  /** Called by "Send another request". */
  onNewRequest?: () => void;
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export function SubmitStatus({ state, dict, onNewRequest }: SubmitStatusProps) {
  const heading = useRef<HTMLHeadingElement>(null);
  const [copied, setCopied] = useState(false);
  const success = state.kind === "success";

  useEffect(() => {
    if (success) heading.current?.focus();
  }, [success]);

  return (
    <div aria-live="polite" aria-atomic="false">
      {state.kind === "submitting" ? <p className="font-semibold text-text-secondary">{dict.common.submitting}</p> : null}

      {state.kind === "failure" ? (
        <Alert tone="error">
          <p>{state.message}</p>
        </Alert>
      ) : null}

      {state.kind === "success" ? (
        <section className="rounded-card border border-border-subtle bg-white p-5 md:p-6" aria-labelledby="submit-status-heading">
          <h2 id="submit-status-heading" ref={heading} tabIndex={-1} className="text-h2 font-semibold text-text focus:outline-none">
            {dict.success.heading}
          </h2>
          <p className="mt-2">{fillTemplate(state.duplicate ? dict.success.duplicateTemplate : dict.success.bodyTemplate, { ref: state.ref })}</p>

          <div className="mt-4 rounded-control bg-teal-50 p-4">
            <p className="text-small font-semibold text-text-muted">{dict.success.refLabel}</p>
            <p className="mt-1 break-all font-mono text-h2 font-semibold tracking-wide text-text" data-testid="enquiry-ref">
              {state.ref}
            </p>
            <Button
              variant="secondary"
              className="mt-3"
              onClick={async () => {
                setCopied(await copyText(state.ref));
              }}
            >
              {copied ? dict.success.copiedRef : dict.success.copyRef}
            </Button>
          </div>
          <p className="mt-3 text-text-secondary">{dict.success.keepRef}</p>

          <h3 className="mt-5 text-h3 font-semibold text-text">{dict.success.whatNextHeading}</h3>
          <ul className="mt-2 list-disc space-y-1 pl-6">
            {dict.success.whatNext.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <p className="mt-4">
            <span className="font-semibold">{dict.success.officeHoursLabel}:</span> {dict.success.officeHours}
          </p>
          <p className="mt-3 text-text-secondary">{dict.success.nextSteps}</p>

          {onNewRequest ? (
            <Button variant="secondary" className="mt-5" onClick={onNewRequest}>
              {dict.success.newRequest}
            </Button>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}
