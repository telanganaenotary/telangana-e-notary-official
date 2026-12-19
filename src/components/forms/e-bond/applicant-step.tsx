"use client";

import { useFormContext } from "react-hook-form";
import { useEnquiryForm } from "@/components/forms/enquiry-form-context";
import { Field, TextInput } from "@/components/ui/field";
import { RadioGroup } from "@/components/ui/radio-group";
import { Select } from "@/components/ui/select";
import { INDIAN_STATE_OPTIONS } from "@/data/geo/indian-states";
import { GENDERS, RELATIONS } from "@/data/stamp/relations";
import { fieldId, type EnquiryFormValues } from "@/lib/forms/helpers";
import type { FormsDictionary } from "@/lib/i18n/types";

// e-Bond step 2 (docs/03 A5.3 #1, the vendor "Sale of Stamps" screen): who the applicant is. The
// address autocomplete tokens are `street-address` and `postal-code` (WCAG 1.3.5). The state list is
// the 36 states and Union Territories from @/data/geo/indian-states.

/** Visible names for the error summary, by form path. */
export function applicantStepLabels(forms: FormsDictionary): Record<string, string> {
  const f = forms.eBond.fields;
  return {
    "details.applicant": f.gender.label,
    "details.applicant.gender": f.gender.label,
    "details.applicant.relation": f.relation.label,
    "details.applicant.relativeName": f.relativeName.label,
    "details.applicant.address": f.addressLine1.label,
    "details.applicant.address.line1": f.addressLine1.label,
    "details.applicant.address.villageTown": f.villageTown.label,
    "details.applicant.address.mandal": f.mandal.label,
    "details.applicant.address.district": f.addressDistrict.label,
    "details.applicant.address.state": f.addressState.label,
    "details.applicant.address.pin": f.pin.label,
  };
}

export function ApplicantStep() {
  const { forms, fieldError } = useEnquiryForm();
  const { register } = useFormContext<EnquiryFormValues>();
  const f = forms.eBond.fields;
  const required = `(${forms.common.requiredMark})`;

  const genderPath = "details.applicant.gender";
  const relationPath = "details.applicant.relation";
  const relativePath = "details.applicant.relativeName";
  const line1Path = "details.applicant.address.line1";
  const villagePath = "details.applicant.address.villageTown";
  const mandalPath = "details.applicant.address.mandal";
  const districtPath = "details.applicant.address.district";
  const statePath = "details.applicant.address.state";
  const pinPath = "details.applicant.address.pin";

  return (
    <div className="flex flex-col gap-5">
      <RadioGroup
        id={fieldId(genderPath)}
        name={genderPath}
        legend={f.gender.label}
        hint={f.gender.why}
        requiredLabel={required}
        error={fieldError(genderPath)}
        options={GENDERS.map((gender) => ({ value: gender.id, label: gender.label }))}
        inputProps={register(genderPath)}
      />

      <Field id={fieldId(relationPath)} label={f.relation.label} error={fieldError(relationPath)} requiredLabel={required}>
        {(control) => (
          <Select {...control} {...register(relationPath)} defaultValue="">
            <option value="">{forms.common.selectPlaceholder}</option>
            {RELATIONS.map((relation) => (
              <option key={relation.id} value={relation.id}>
                {relation.label}
              </option>
            ))}
          </Select>
        )}
      </Field>

      <Field id={fieldId(relativePath)} label={f.relativeName.label} hint={f.relativeName.why} error={fieldError(relativePath)} requiredLabel={required}>
        {(control) => <TextInput {...control} autoComplete="off" {...register(relativePath)} />}
      </Field>

      <Field id={fieldId(line1Path)} label={f.addressLine1.label} error={fieldError(line1Path)} requiredLabel={required}>
        {(control) => <TextInput {...control} autoComplete="street-address" {...register(line1Path)} />}
      </Field>

      <Field id={fieldId(villagePath)} label={f.villageTown.label} error={fieldError(villagePath)} requiredLabel={required}>
        {(control) => <TextInput {...control} autoComplete="address-level2" {...register(villagePath)} />}
      </Field>

      <Field id={fieldId(mandalPath)} label={f.mandal.label} hint={f.mandal.hint} error={fieldError(mandalPath)}>
        {(control) => <TextInput {...control} autoComplete="off" {...register(mandalPath)} />}
      </Field>

      <Field id={fieldId(districtPath)} label={f.addressDistrict.label} error={fieldError(districtPath)} requiredLabel={required}>
        {(control) => <TextInput {...control} autoComplete="off" {...register(districtPath)} />}
      </Field>

      <Field id={fieldId(statePath)} label={f.addressState.label} error={fieldError(statePath)} requiredLabel={required}>
        {(control) => (
          <Select {...control} {...register(statePath)} defaultValue="">
            <option value="">{forms.common.selectPlaceholder}</option>
            {INDIAN_STATE_OPTIONS.map((state) => (
              <option key={state.id} value={state.id}>
                {state.label}
              </option>
            ))}
          </Select>
        )}
      </Field>

      <Field id={fieldId(pinPath)} label={f.pin.label} error={fieldError(pinPath)} requiredLabel={required}>
        {(control) => (
          <TextInput {...control} inputMode="numeric" autoComplete="postal-code" maxLength={6} className="max-w-48" {...register(pinPath)} />
        )}
      </Field>
    </div>
  );
}
