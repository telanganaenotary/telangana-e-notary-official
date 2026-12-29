"use client";

import { createContext, useContext } from "react";
import { get, useFormContext } from "react-hook-form";
import type { EnquiryServiceKey } from "@/lib/domain/enquiry/schema";
import { errorText, type EnquiryFormValues } from "@/lib/forms/helpers";
import type { ErrorsDictionary, FormsDictionary } from "@/lib/i18n/types";

// What EnquiryForm gives to everything inside it, including the Batch 3 service field groups, so a
// field group needs no copy props of its own:
//
//   const { forms, fieldError } = useEnquiryForm();
//   const { register } = useFormContext<EnquiryFormValues>();
//   <Field id={fieldId("details.purpose")} label={forms.eBond.fields.purpose.label} error={fieldError("details.purpose")}>
//     {(c) => <TextArea {...c} {...register("details.purpose")} />}
//   </Field>
//
// Field paths are the same as the Zod paths, and ids come from `fieldId(path)` (helpers.ts), which is
// what the error summary links to.

export interface EnquiryFormContextValue {
  service: EnquiryServiceKey;
  forms: FormsDictionary;
  errors: ErrorsDictionary;
  /** True while a request is in flight. */
  submitting: boolean;
  /**
   * Stepped forms only (the e-Bond stepper): shows or hides the contact, consent and submit block.
   * Absent on a form that is not `stepped`.
   */
  setShellHidden?: (hidden: boolean) => void;
}

export const EnquiryFormContext = createContext<EnquiryFormContextValue | null>(null);

export function useEnquiryFormContext(): EnquiryFormContextValue {
  const value = useContext(EnquiryFormContext);
  if (!value) throw new Error("useEnquiryForm must be used inside <EnquiryForm>");
  return value;
}

/** Copy and error helpers for a field group. */
export function useEnquiryForm() {
  const ctx = useEnquiryFormContext();
  const {
    formState: { errors },
  } = useFormContext<EnquiryFormValues>();

  /** The raw error key (for example `errors.phone.invalid`) for a field path, or `undefined`. */
  function fieldErrorKey(path: string): string | undefined {
    const entry: unknown = get(errors, path);
    if (typeof entry !== "object" || entry === null || !("message" in entry)) return undefined;
    return typeof entry.message === "string" ? entry.message : "errors.field.invalid";
  }

  /** The translated error text for a field path, or `undefined` when the field is valid. */
  function fieldError(path: string): string | undefined {
    const key = fieldErrorKey(path);
    return key === undefined ? undefined : errorText(ctx.errors, key);
  }

  return { ...ctx, fieldError, fieldErrorKey };
}
