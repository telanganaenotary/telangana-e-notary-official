"use client";

import { useFormContext } from "react-hook-form";
import { useEnquiryForm } from "@/components/forms/enquiry-form-context";
import { EnquiryForm } from "@/components/forms/enquiry-form";
import { labelLookup } from "@/components/forms/field-controls";
import { Field, TextInput } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import { TextArea } from "@/components/ui/textarea";
import { CORPORATE_DESK_SERVICE, CORPORATE_REQUIREMENTS, CORPORATE_ROLES } from "@/lib/domain/enquiry/schema";
import { fieldId, type EnquiryFormValues } from "@/lib/forms/helpers";
import type { CorporateDeskDictionary, ErrorsDictionary, FormsDictionary } from "@/lib/i18n/types";

// CorporateEnquiryForm: the #corporate-enquiry form on /corporate-desk. It is the shared EnquiryForm
// shell (contact block, consent, honeypot, Turnstile, error summary, TEN-... confirmation, fallback
// dialog) with the `corporate-desk` member of the request union and one field group. It posts to the
// same POST /api/enquiry as every other form. The work email is required here. The five corporate
// fields register under `details.*`, and copy comes from src/content/en/corporate-desk.ts.

type EnquiryCopy = CorporateDeskDictionary["enquiry"];

function CorporateFields({ copy }: { copy: EnquiryCopy }) {
  const { forms, fieldError } = useEnquiryForm();
  const { register } = useFormContext<EnquiryFormValues>();
  const required = `(${forms.common.requiredMark})`;
  const optional = `(${forms.common.optionalMark})`;
  const f = copy.fields;

  return (
    <div className="flex min-w-0 flex-col gap-5">
      <Field id={fieldId("details.companyName")} label={f.companyName.label} hint={f.companyName.hint} error={fieldError("details.companyName")} requiredLabel={required}>
        {(control) => <TextInput {...control} autoComplete="organization" {...register("details.companyName")} />}
      </Field>

      <Field id={fieldId("details.roleDepartment")} label={f.roleDepartment.label} error={fieldError("details.roleDepartment")} requiredLabel={required}>
        {(control) => (
          <Select {...control} {...register("details.roleDepartment")} defaultValue="">
            <option value="">{forms.common.selectPlaceholder}</option>
            {CORPORATE_ROLES.map((value) => (
              <option key={value} value={value}>
                {copy.roles[value]}
              </option>
            ))}
          </Select>
        )}
      </Field>

      <Field id={fieldId("details.requirementCategory")} label={f.requirementCategory.label} error={fieldError("details.requirementCategory")} requiredLabel={required}>
        {(control) => (
          <Select {...control} {...register("details.requirementCategory")} defaultValue="">
            <option value="">{forms.common.selectPlaceholder}</option>
            {CORPORATE_REQUIREMENTS.map((value) => (
              <option key={value} value={value}>
                {copy.requirements[value]}
              </option>
            ))}
          </Select>
        )}
      </Field>

      <Field id={fieldId("details.city")} label={f.city.label} hint={f.city.hint} error={fieldError("details.city")} optionalLabel={optional}>
        {(control) => <TextInput {...control} autoComplete="address-level2" {...register("details.city")} />}
      </Field>

      <Field id={fieldId("details.requirement")} label={f.requirement.label} hint={f.requirement.hint} error={fieldError("details.requirement")} requiredLabel={required}>
        {(control) => <TextArea {...control} rows={6} {...register("details.requirement")} />}
      </Field>
    </div>
  );
}

/** Visible names for the error summary, by form path. */
export function corporateFieldLabel(copy: EnquiryCopy): (path: string) => string | undefined {
  const f = copy.fields;
  return labelLookup({
    "details.companyName": f.companyName.label,
    "details.roleDepartment": f.roleDepartment.label,
    "details.requirementCategory": f.requirementCategory.label,
    "details.city": f.city.label,
    "details.requirement": f.requirement.label,
  });
}

export interface CorporateEnquiryFormProps {
  forms: FormsDictionary;
  errors: ErrorsDictionary;
  copy: EnquiryCopy;
}

export function CorporateEnquiryForm({ forms, errors, copy }: CorporateEnquiryFormProps) {
  return (
    <EnquiryForm
      service={CORPORATE_DESK_SERVICE}
      forms={forms}
      errors={errors}
      id="corporate-enquiry-form"
      fieldLabel={corporateFieldLabel(copy)}
      emailRequired
    >
      <CorporateFields copy={copy} />
    </EnquiryForm>
  );
}
