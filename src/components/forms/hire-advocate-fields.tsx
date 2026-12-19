"use client";

import { useFormContext, useWatch } from "react-hook-form";
import { useEnquiryForm } from "@/components/forms/enquiry-form-context";
import { BciAcknowledgedField, labelLookup } from "@/components/forms/field-controls";
import { CONSULTATION_MODES, ISSUE_AREAS } from "@/components/forms/legal-suggestion-fields";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, TextInput } from "@/components/ui/field";
import { RadioGroup } from "@/components/ui/radio-group";
import { Select } from "@/components/ui/select";
import { TextArea } from "@/components/ui/textarea";
import { ErrorIcon } from "@/components/ui/icons";
import { fieldId, type EnquiryFormValues } from "@/lib/forms/helpers";
import type { FormsDictionary } from "@/lib/i18n/types";

// HireAdvocateFields (docs/03 A5.3 #7). Reached only through the BCI acknowledgement gate. We pass the
// request to an independent advocate, who decides whether to take it up and agrees fees directly
// (docs/05 2.4). Court location and case number are asked only when a case is filed or on appeal.

const MATTER_STAGES = ["pre_litigation", "case_filed", "appeal", "documentation_only"] as const;
const FORUMS = ["district_court", "high_court_telangana", "consumer_commission", "revenue_authority", "tribunal", "not_sure"] as const;
const LANGUAGES = ["en", "te", "hi", "ur"] as const;

/** Visible names for the error summary, by form path. */
export function hireAdvocateFieldLabel(forms: FormsDictionary): (path: string) => string | undefined {
  const f = forms.advocate.fields;
  return labelLookup({
    "details.bciAcknowledged": forms.advocate.bciAcknowledged,
    "details.practiceArea": f.practiceArea.label,
    "details.matterStage": f.matterStage.label,
    "details.forum": f.forum.label,
    "details.courtLocation": f.courtLocation.label,
    "details.caseNumber": f.caseNumber.label,
    "details.briefFacts": f.briefFacts.label,
    "details.consultationMode": f.consultationMode.label,
    "details.languages": f.languages.label,
  });
}

export function HireAdvocateFields() {
  const { forms, fieldError } = useEnquiryForm();
  const { control, register } = useFormContext<EnquiryFormValues>();
  const stage = useWatch({ control, name: "details.matterStage" });
  const f = forms.advocate.fields;
  const required = `(${forms.common.requiredMark})`;
  const languagesError = fieldError("details.languages");
  const filed = stage === "case_filed" || stage === "appeal";

  return (
    <div className="flex min-w-0 flex-col gap-5">
      <BciAcknowledgedField />

      <Field id={fieldId("details.practiceArea")} label={f.practiceArea.label} error={fieldError("details.practiceArea")} requiredLabel={required}>
        {(control_) => (
          <Select {...control_} {...register("details.practiceArea")} defaultValue="">
            <option value="">{forms.common.selectPlaceholder}</option>
            {ISSUE_AREAS.map((value) => (
              <option key={value} value={value}>
                {forms.advocate.issueArea[value]}
              </option>
            ))}
          </Select>
        )}
      </Field>

      <Field id={fieldId("details.matterStage")} label={f.matterStage.label} error={fieldError("details.matterStage")} requiredLabel={required}>
        {(control_) => (
          <Select {...control_} {...register("details.matterStage")} defaultValue="">
            <option value="">{forms.common.selectPlaceholder}</option>
            {MATTER_STAGES.map((value) => (
              <option key={value} value={value}>
                {forms.advocate.matterStage[value]}
              </option>
            ))}
          </Select>
        )}
      </Field>

      <Field id={fieldId("details.forum")} label={f.forum.label} error={fieldError("details.forum")} requiredLabel={required}>
        {(control_) => (
          <Select {...control_} {...register("details.forum")} defaultValue="">
            <option value="">{forms.common.selectPlaceholder}</option>
            {FORUMS.map((value) => (
              <option key={value} value={value}>
                {forms.advocate.forum[value]}
              </option>
            ))}
          </Select>
        )}
      </Field>

      {filed ? (
        <>
          <Field id={fieldId("details.courtLocation")} label={f.courtLocation.label} hint={f.courtLocation.hint} error={fieldError("details.courtLocation")}>
            {(control_) => <TextInput {...control_} autoComplete="off" {...register("details.courtLocation")} />}
          </Field>
          <Field id={fieldId("details.caseNumber")} label={f.caseNumber.label} hint={f.caseNumber.hint} error={fieldError("details.caseNumber")}>
            {(control_) => <TextInput {...control_} autoComplete="off" {...register("details.caseNumber")} />}
          </Field>
        </>
      ) : null}

      <Field id={fieldId("details.briefFacts")} label={f.briefFacts.label} hint={`${f.briefFacts.hint ?? ""} ${f.briefFacts.why ?? ""}`.trim()} error={fieldError("details.briefFacts")} requiredLabel={required}>
        {(control_) => <TextArea {...control_} rows={6} {...register("details.briefFacts")} />}
      </Field>

      <RadioGroup
        id={fieldId("details.consultationMode")}
        name="details.consultationMode"
        legend={f.consultationMode.label}
        requiredLabel={required}
        error={fieldError("details.consultationMode")}
        options={CONSULTATION_MODES.map((value) => ({ value, label: forms.advocate.consultationMode[value] }))}
        inputProps={register("details.consultationMode")}
      />

      <fieldset id={fieldId("details.languages")} aria-describedby={languagesError ? `${fieldId("details.languages")}-error` : undefined} className="flex min-w-0 flex-col gap-1">
        <legend className="mb-1 font-semibold text-text">
          {f.languages.label}
          <span className="ml-1 font-normal text-text-muted">{required}</span>
        </legend>
        {LANGUAGES.map((value) => (
          <Checkbox key={value} id={fieldId(`details.languages.${value}`)} label={forms.contact.preferredLanguage[value]} value={value} {...register("details.languages")} />
        ))}
        {languagesError ? (
          <p id={`${fieldId("details.languages")}-error`} className="flex items-start gap-1.5 text-small font-semibold text-danger">
            <ErrorIcon className="mt-0.5 size-4 shrink-0" />
            <span>{languagesError}</span>
          </p>
        ) : null}
      </fieldset>
    </div>
  );
}
