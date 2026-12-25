"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { useFormContext } from "react-hook-form";
import { ApplicantFields, applicantFieldLabels } from "@/components/forms/applicant-fields";
import { PurchaseStep, purchaseStepLabels } from "@/components/forms/e-bond/purchase-step";
import { ReviewStep, reviewStepLabels } from "@/components/forms/e-bond/review-step";
import { StampStep, stampStepLabels } from "@/components/forms/e-bond/stamp-step";
import { useEnquiryForm } from "@/components/forms/enquiry-form-context";
import { focusField } from "@/components/forms/error-summary";
import { Button } from "@/components/ui/button";
import { fillTemplate, type EnquiryFormValues } from "@/lib/forms/helpers";
import type { FormsDictionary } from "@/lib/i18n/types";

// EBondStepper (docs/02 A5 Stepper, docs/02 A7 WCAG 3.3.4). Five steps: Applicant details, Purchase
// type, Stamp details, Review, Submit. Applicant details come first (client request 2026-12) and hold
// the full name, so the contact block in the last step (rendered by <EnquiryForm stepped applicant>
// after this component) leaves its name field out.
//
// Rules that make it safe with `shouldUnregister: true`:
// - Every step stays mounted. An inactive step is hidden with the `hidden` attribute, never
//   unmounted, so Back and Next never lose what was typed. Only the branches inside a step (the
//   purchaseFor and denomination branches) mount and unmount, which is what drops unused keys.
// - Next validates only that step's fields with `trigger()`. The first invalid control is focused.
// - A step change moves focus to the new step's heading, and "Step X of 5" is written out, so the
//   position is never conveyed by colour alone.

const TOTAL = 5;
const LAST = TOTAL;

type Step = 1 | 2 | 3 | 4 | 5;

/** The form paths each step owns. Step 5 (contact, delivery, consent) is validated by the submit itself. */
const STEP_FIELDS: Readonly<Record<1 | 2 | 3 | 4, readonly string[]>> = {
  1: ["contact.fullName", "details.applicant"],
  2: ["details.purchaseFor"],
  3: ["details.stamp"],
  4: ["details.declarationAccepted"],
};

/** Visible names for every `details.*` field of the e-Bond form, for the error summary. */
export function eBondFieldLabel(forms: FormsDictionary): (path: string) => string | undefined {
  const labels = {
    ...purchaseStepLabels(forms),
    ...applicantFieldLabels(forms),
    ...stampStepLabels(forms),
    ...reviewStepLabels(forms),
  };
  return (path) => labels[path];
}

function firstInvalid(section: HTMLElement | null): HTMLElement | null {
  return section?.querySelector<HTMLElement>('[aria-invalid="true"], fieldset[aria-describedby*="-error"] input') ?? null;
}

interface EBondStepperProps {
  /** The required declaration text (docs/05 2.5). */
  declaration: string;
}

export function EBondStepper({ declaration }: EBondStepperProps) {
  const { forms, setShellHidden } = useEnquiryForm();
  const { trigger } = useFormContext<EnquiryFormValues>();
  const [step, setStep] = useState<Step>(1);
  const [failedTick, setFailedTick] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const moveFocus = useRef(false);

  const sectionOf = useCallback((n: number) => root.current?.querySelector<HTMLElement>(`[data-ebond-step="${n}"]`) ?? null, []);

  const goTo = useCallback(
    (next: Step) => {
      moveFocus.current = true;
      setFailedTick(0);
      setStep(next);
      setShellHidden?.(next !== LAST);
    },
    [setShellHidden],
  );

  // After a step change, focus its heading. After a failed Next, focus the first invalid control.
  useEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    sectionOf(step)?.querySelector<HTMLElement>("[data-ebond-heading]")?.focus();
  }, [step, sectionOf]);

  useEffect(() => {
    if (failedTick === 0) return;
    const frame = requestAnimationFrame(() => firstInvalid(sectionOf(step))?.focus());
    return () => cancelAnimationFrame(frame);
  }, [failedTick, step, sectionOf]);

  // An error-summary link to a field in another step opens that step first: a hidden control cannot
  // take focus.
  useEffect(() => {
    function onClick(event: MouseEvent) {
      const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href^="#details-"], a[href="#contact-fullName"]') : null;
      if (!link) return;
      const id = link.getAttribute("href")?.slice(1) ?? "";
      const owner = document.getElementById(id)?.closest<HTMLElement>("[data-ebond-step]");
      const target = Number(owner?.dataset.ebondStep);
      if (!owner || !(target >= 1 && target <= LAST) || target === step) return;
      event.preventDefault();
      event.stopPropagation();
      goTo(target as Step);
      requestAnimationFrame(() => focusField(id));
    }
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [step, goTo]);

  async function next() {
    if (step === LAST) return;
    const ok = await trigger(STEP_FIELDS[step] as never);
    if (ok) {
      goTo((step + 1) as Step);
    } else {
      setFailedTick((previous) => previous + 1);
    }
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    // Enter in a field moves to the next step instead of sending a half-filled form.
    if (event.key === "Enter" && event.target instanceof HTMLInputElement && event.target.type !== "submit") {
      event.preventDefault();
      void next();
    }
  }

  const names = forms.eBond.steps;
  const sections: readonly { n: Step; body: ReactNode }[] = [
    { n: 1, body: <ApplicantFields withHeading={false} /> },
    { n: 2, body: <PurchaseStep /> },
    { n: 3, body: <StampStep /> },
    { n: 4, body: <ReviewStep active={step === 4} declaration={declaration} /> },
    { n: 5, body: null },
  ];

  return (
    <div ref={root} onKeyDown={onKeyDown} className="flex flex-col gap-6">
      <nav aria-label={fillTemplate(forms.common.stepOfTemplate, { current: step, total: TOTAL })}>
        <ol className="flex flex-wrap gap-x-4 gap-y-1 text-small">
          {names.map((name, index) => (
            <li
              key={name}
              {...(index + 1 === step ? { "aria-current": "step" as const } : {})}
              className={index + 1 === step ? "font-bold text-text underline underline-offset-4" : "text-text-secondary"}
            >
              {index + 1}. {name}
            </li>
          ))}
        </ol>
      </nav>

      {sections.map(({ n, body }) => (
        <section key={n} data-ebond-step={n} hidden={step !== n} aria-labelledby={`ebond-step-${n}-heading`} className="flex flex-col gap-5">
          <div>
            <p className="font-semibold text-text-secondary">{fillTemplate(forms.common.stepOfTemplate, { current: n, total: TOTAL })}</p>
            <h3 id={`ebond-step-${n}-heading`} data-ebond-heading tabIndex={-1} className="text-h2 font-semibold text-text">
              {n === 4 ? forms.eBond.reviewHeading : names[n - 1]}
            </h3>
          </div>

          {body}

          {step === n && failedTick > 0 && n < LAST ? (
            <p role="alert" className="font-semibold text-danger">
              {forms.common.errorSummaryHeading}
            </p>
          ) : null}

          <div className="flex flex-wrap gap-3">
            {n > 1 ? (
              <Button variant="secondary" onClick={() => goTo((n - 1) as Step)}>
                {forms.common.back}
              </Button>
            ) : null}
            {n < LAST ? (
              <Button onClick={() => void next()}>{n === 3 ? forms.common.review : forms.common.next}</Button>
            ) : null}
          </div>
        </section>
      ))}
    </div>
  );
}
