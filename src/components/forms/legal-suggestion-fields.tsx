"use client";

import { useFormContext, useWatch } from "react-hook-form";
import { useEnquiryForm } from "@/components/forms/enquiry-form-context";
import { BciAcknowledgedField, labelLookup } from "@/components/forms/field-controls";
import { istDate } from "@/components/forms/notarise-fields";
import { Field, TextInput } from "@/components/ui/field";
import { RadioGroup } from "@/components/ui/radio-group";
import { Select } from "@/components/ui/select";
import { TextArea } from "@/components/ui/textarea";
import { fieldId, type EnquiryFormValues } from "@/lib/forms/helpers";
import type { FormsDictionary } from "@/lib/i18n/types";

// LegalSuggestionFields (docs/03 A5.3 #6). Reached only through the BCI acknowledgement gate
// (docs/05 2.4), which is why `details.bciAcknowledged` is registered as `true` rather than asked
// again. The deadline field appears only for "There is a deadline soon".

export const ISSUE_AREAS = [
  "property_land",
  "family_matrimonial",
  "tenancy_rent",
  "money_recovery_cheque",
  "consumer",
  "employment_service",
  "documents_registration",
  "succession_inheritance",
  "criminal_procedure_info",
  "nri_matters",
  "other",
] as const;
export const URGENCIES = ["routine", "within_week", "deadline_soon"] as const;
export const CONSULTATION_MODES = ["in_person", "phone", "video"] as const;

/** Visible names for the error summary, by form path. */
export function legalSuggestionFieldLabel(forms: FormsDictionary): (path: string) => string | undefined {
  const f = forms.advocate.fields;
  return labelLookup({
    "details.bciAcknowledged": forms.advocate.bciAcknowledged,
    "details.issueArea": f.issueArea.label,
    "details.briefFacts": f.briefFacts.label,
    "details.urgency": f.urgency.label,
    "details.deadlineDate": f.deadlineDate.label,
    "details.consultationMode": f.consultationMode.label,
  });
}

export function LegalSuggestionFields() {
  const { forms, fieldError } = useEnquiryForm();
  const { control, register } = useFormContext<EnquiryFormValues>();
  const urgency = useWatch({ control, name: "details.urgency" });
  const f = forms.advocate.fields;
  const required = `(${forms.common.requiredMark})`;

  return (
    <div className="flex min-w-0 flex-col gap-5">
      <BciAcknowledgedField />

      <Field id={fieldId("details.issueArea")} label={f.issueArea.label} error={fieldError("details.issueArea")} requiredLabel={required}>
        {(control_) => (
          <Select {...control_} {...register("details.issueArea")} defaultValue="">
            <option value="">{forms.common.selectPlaceholder}</option>
            {ISSUE_AREAS.map((value) => (
              <option key={value} value={value}>
                {forms.advocate.issueArea[value]}
              </option>
            ))}
          </Select>
        )}
      </Field>

      <Field id={fieldId("details.briefFacts")} label={f.briefFacts.label} hint={`${f.briefFacts.hint ?? ""} ${f.briefFacts.why ?? ""}`.trim()} error={fieldError("details.briefFacts")} requiredLabel={required}>
        {(control_) => <TextArea {...control_} rows={6} {...register("details.briefFacts")} />}
      </Field>

      <RadioGroup
        id={fieldId("details.urgency")}
        name="details.urgency"
        legend={f.urgency.label}
        requiredLabel={required}
        error={fieldError("details.urgency")}
        options={URGENCIES.map((value) => ({ value, label: forms.advocate.urgency[value] }))}
        inputProps={register("details.urgency")}
      />

      {urgency === "deadline_soon" ? (
        <Field id={fieldId("details.deadlineDate")} label={f.deadlineDate.label} hint={f.deadlineDate.hint} error={fieldError("details.deadlineDate")}>
          {(control_) => <TextInput {...control_} type="date" min={istDate(0)} autoComplete="off" className="max-w-56" {...register("details.deadlineDate")} />}
        </Field>
      ) : null}

      <RadioGroup
        id={fieldId("details.consultationMode")}
        name="details.consultationMode"
        legend={f.consultationMode.label}
        requiredLabel={required}
        error={fieldError("details.consultationMode")}
        options={CONSULTATION_MODES.map((value) => ({ value, label: forms.advocate.consultationMode[value] }))}
        inputProps={register("details.consultationMode")}
      />
    </div>
  );
}
