"use client";

import { useFormContext } from "react-hook-form";
import { useEnquiryForm } from "@/components/forms/enquiry-form-context";
import { RadioGroup } from "@/components/ui/radio-group";
import { DELIVERY_METHODS } from "@/lib/domain/enquiry/schema";
import { fieldId, type EnquiryFormValues } from "@/lib/forms/helpers";
import type { FormsDictionary } from "@/lib/i18n/types";

// DeliveryField (client request 2026-12): "How do you want to get this?", the last question on seven
// services, just before consent. <EnquiryForm delivery> renders it. It is `details.delivery` (schema
// `Delivery`). Nothing is pre-selected: doorstep delivery carries an extra charge, so the customer
// chooses (no dark patterns, docs/05).

export const DELIVERY_PATH = "details.delivery";

/** Visible name for the error summary, by form path. */
export function deliveryFieldLabels(forms: FormsDictionary): Record<string, string> {
  return { [DELIVERY_PATH]: forms.delivery.label };
}

export function DeliveryField() {
  const { forms, fieldError } = useEnquiryForm();
  const { register } = useFormContext<EnquiryFormValues>();
  const d = forms.delivery;

  return (
    <RadioGroup
      id={fieldId(DELIVERY_PATH)}
      name={DELIVERY_PATH}
      legend={d.label}
      hint={d.hint}
      requiredLabel={`(${forms.common.requiredMark})`}
      error={fieldError(DELIVERY_PATH)}
      options={DELIVERY_METHODS.map((option) => ({ value: option, label: d.options[option] }))}
      inputProps={register(DELIVERY_PATH)}
    />
  );
}
