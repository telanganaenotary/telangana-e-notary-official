"use client";

import { useFormContext } from "react-hook-form";
import { useEnquiryForm } from "@/components/forms/enquiry-form-context";
import { Field, TextInput } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import { TextArea } from "@/components/ui/textarea";
import { GENDERS, RELATIONS } from "@/data/stamp/relations";
import { fieldId, type EnquiryFormValues } from "@/lib/forms/helpers";
import type { FormsDictionary } from "@/lib/i18n/types";

// ApplicantFields (client request 2026-12). The first block of the request on six services
// (e-bond-paper, notarise-now, document-drafting, affidavit, meeseva-application, pan-card): full
// name, relation (S/o, D/o, W/o, H/o, C/o) with the relative's name, gender and the address in one
// text box. The name is `contact.fullName`, so the contact block below leaves its own name field out.
// The rest is `details.applicant` (schema `Applicant`).

const PATHS = {
  fullName: "contact.fullName",
  relation: "details.applicant.relation",
  relativeName: "details.applicant.relativeName",
  gender: "details.applicant.gender",
  address: "details.applicant.address",
} as const;

/** Visible names for the error summary, by form path. */
export function applicantFieldLabels(forms: FormsDictionary): Record<string, string> {
  const f = forms.applicant.fields;
  return {
    "details.applicant": forms.applicant.heading,
    [PATHS.relation]: f.relation.label,
    [PATHS.relativeName]: f.relativeName.label,
    [PATHS.gender]: f.gender.label,
    [PATHS.address]: f.address.label,
  };
}

interface ApplicantFieldsProps {
  /** Show the legend and intro. The e-Bond stepper has its own step heading, so it turns them off. */
  withHeading?: boolean;
}

export function ApplicantFields({ withHeading = true }: ApplicantFieldsProps = {}) {
  const { forms, fieldError } = useEnquiryForm();
  const { register } = useFormContext<EnquiryFormValues>();
  const a = forms.applicant;
  const name = forms.contact.fields.fullName;
  const required = `(${forms.common.requiredMark})`;

  return (
    <fieldset className="flex min-w-0 flex-col gap-5">
      {withHeading ? (
        <>
          <legend className="mb-1 text-h2 font-semibold text-text">{a.heading}</legend>
          <p className="text-text-secondary">{a.intro}</p>
        </>
      ) : (
        <legend className="sr-only">{a.heading}</legend>
      )}

      <Field id={fieldId(PATHS.fullName)} label={name.label} hint={name.why} error={fieldError(PATHS.fullName)} requiredLabel={required}>
        {(control) => <TextInput {...control} autoComplete="name" {...register(PATHS.fullName)} />}
      </Field>

      <Field id={fieldId(PATHS.relation)} label={a.fields.relation.label} error={fieldError(PATHS.relation)} requiredLabel={required}>
        {(control) => (
          <Select {...control} className="max-w-56" defaultValue="" {...register(PATHS.relation)}>
            <option value="">{forms.common.selectPlaceholder}</option>
            {RELATIONS.map((relation) => (
              <option key={relation.id} value={relation.id}>
                {relation.label}
              </option>
            ))}
          </Select>
        )}
      </Field>

      <Field id={fieldId(PATHS.relativeName)} label={a.fields.relativeName.label} error={fieldError(PATHS.relativeName)} requiredLabel={required}>
        {(control) => <TextInput {...control} autoComplete="off" {...register(PATHS.relativeName)} />}
      </Field>

      <Field id={fieldId(PATHS.gender)} label={a.fields.gender.label} error={fieldError(PATHS.gender)} requiredLabel={required}>
        {(control) => (
          <Select {...control} className="max-w-56" defaultValue="" {...register(PATHS.gender)}>
            <option value="">{forms.common.selectPlaceholder}</option>
            {GENDERS.map((gender) => (
              <option key={gender.id} value={gender.id}>
                {gender.label}
              </option>
            ))}
          </Select>
        )}
      </Field>

      <Field id={fieldId(PATHS.address)} label={a.fields.address.label} hint={a.fields.address.hint} error={fieldError(PATHS.address)} requiredLabel={required}>
        {(control) => <TextArea {...control} rows={4} autoComplete="street-address" {...register(PATHS.address)} />}
      </Field>
    </fieldset>
  );
}
