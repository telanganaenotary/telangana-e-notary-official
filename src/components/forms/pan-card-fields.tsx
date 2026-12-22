"use client";

import { useEffect } from "react";
import { useFormContext } from "react-hook-form";
import { useEnquiryForm } from "@/components/forms/enquiry-form-context";
import { labelLookup, useWatched } from "@/components/forms/field-controls";
import { Alert } from "@/components/ui/alert";
import { Checkbox } from "@/components/ui/checkbox";
import { Field } from "@/components/ui/field";
import { ErrorIcon } from "@/components/ui/icons";
import { RadioGroup } from "@/components/ui/radio-group";
import { Select } from "@/components/ui/select";
import { TextArea } from "@/components/ui/textarea";
import {
  PAN_APPLICANT_TYPES,
  PAN_BUSINESS_TYPES,
  PAN_CORRECTION_FIELDS,
  PAN_INDIVIDUAL_ONLY_FIELDS,
  PAN_REQUEST_TYPES,
} from "@/lib/domain/enquiry/schema";
import { fieldId, type EnquiryFormValues } from "@/lib/forms/helpers";
import type { FormsDictionary } from "@/lib/i18n/types";

// PanCardFields (9th service, owner request 2026-12): NSDL (Protean) PAN support and guidance. Only a
// new PAN or a correction, for an individual or a business. The business type is asked only for a
// business, and the details to correct only for a correction; hidden fields unmount, so they are not
// sent (`shouldUnregister`). A business never sees the individual-only details (father's name, photo
// or signature). There is no field for a PAN, Aadhaar or OTP value, and the notes reject such values.

/** Visible names for the error summary, by form path. */
export function panCardFieldLabel(forms: FormsDictionary): (path: string) => string | undefined {
  const f = forms.pan.fields;
  return labelLookup({
    "details.requestType": f.requestType.label,
    "details.applicantType": f.applicantType.label,
    "details.businessType": f.businessType.label,
    "details.detailsToCorrect": f.detailsToCorrect.label,
    "details.notes": f.notes.label,
  });
}

/** The correction options shown for an applicant type. */
export function correctionFieldsFor(applicantType: string | undefined): readonly (typeof PAN_CORRECTION_FIELDS)[number][] {
  if (applicantType !== "business") return PAN_CORRECTION_FIELDS;
  return PAN_CORRECTION_FIELDS.filter((field) => !(PAN_INDIVIDUAL_ONLY_FIELDS as readonly string[]).includes(field));
}

export function PanCardFields() {
  const { forms, fieldError } = useEnquiryForm();
  const { register, getValues, setValue } = useFormContext<EnquiryFormValues>();
  const requestType = useWatched("details.requestType", "");
  const applicantType = useWatched("details.applicantType", "");

  // A business has no father's name or photo on its PAN record. Ticks made for an individual are
  // dropped on the switch: their checkboxes unmount, but a checkbox group keeps its array value while
  // other boxes of the same name stay registered, so the hidden ticks would block the submit.
  useEffect(() => {
    if (applicantType !== "business") return;
    const current: unknown = getValues("details.detailsToCorrect");
    if (!Array.isArray(current)) return;
    const kept = current.filter((field) => !(PAN_INDIVIDUAL_ONLY_FIELDS as readonly unknown[]).includes(field));
    if (kept.length !== current.length) setValue("details.detailsToCorrect", kept);
  }, [applicantType, getValues, setValue]);

  const p = forms.pan;
  const f = p.fields;
  const required = `(${forms.common.requiredMark})`;
  const correctionError = fieldError("details.detailsToCorrect");
  const correctionId = fieldId("details.detailsToCorrect");
  const hintId = `${correctionId}-hint`;
  const errorId = `${correctionId}-error`;

  return (
    <div className="flex min-w-0 flex-col gap-5">
      <Alert tone="info">{p.guidanceNote}</Alert>

      <RadioGroup
        id={fieldId("details.requestType")}
        name="details.requestType"
        legend={f.requestType.label}
        requiredLabel={required}
        error={fieldError("details.requestType")}
        options={PAN_REQUEST_TYPES.map((value) => ({ value, label: p.requestType[value] }))}
        inputProps={register("details.requestType")}
      />

      <RadioGroup
        id={fieldId("details.applicantType")}
        name="details.applicantType"
        legend={f.applicantType.label}
        requiredLabel={required}
        error={fieldError("details.applicantType")}
        options={PAN_APPLICANT_TYPES.map((value) => ({ value, label: p.applicantType[value] }))}
        inputProps={register("details.applicantType")}
      />

      {applicantType === "business" ? (
        <Field id={fieldId("details.businessType")} label={f.businessType.label} error={fieldError("details.businessType")} requiredLabel={required}>
          {(control_) => (
            <Select {...control_} {...register("details.businessType")} defaultValue="">
              <option value="">{forms.common.selectPlaceholder}</option>
              {PAN_BUSINESS_TYPES.map((value) => (
                <option key={value} value={value}>
                  {p.businessType[value]}
                </option>
              ))}
            </Select>
          )}
        </Field>
      ) : null}

      {requestType === "correction" ? (
        <fieldset
          id={correctionId}
          aria-describedby={[hintId, correctionError ? errorId : null].filter(Boolean).join(" ")}
          className="flex min-w-0 flex-col gap-1"
        >
          <legend className="mb-1 font-semibold text-text">
            {f.detailsToCorrect.label}
            <span className="ml-1 font-normal text-text-muted">{required}</span>
          </legend>
          <p id={hintId} className="mb-1 text-small text-text-secondary">
            {f.detailsToCorrect.hint}
          </p>
          <div className="flex flex-col gap-1">
            {correctionFieldsFor(applicantType).map((value) => (
              <Checkbox key={value} id={fieldId(`details.detailsToCorrect.${value}`)} label={p.detailsToCorrect[value]} value={value} {...register("details.detailsToCorrect")} />
            ))}
          </div>
          {correctionError ? (
            <p id={errorId} className="flex items-start gap-1.5 text-small font-semibold text-danger">
              <ErrorIcon className="mt-0.5 size-4 shrink-0" />
              <span>{correctionError}</span>
            </p>
          ) : null}
        </fieldset>
      ) : null}

      <Field id={fieldId("details.notes")} label={f.notes.label} hint={f.notes.hint} error={fieldError("details.notes")}>
        {(control_) => <TextArea {...control_} rows={3} {...register("details.notes")} />}
      </Field>
    </div>
  );
}
