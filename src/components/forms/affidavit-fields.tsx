"use client";

import { useFormContext } from "react-hook-form";
import { useEnquiryForm } from "@/components/forms/enquiry-form-context";
import { CataloguePicker, labelLookup, YesNoField } from "@/components/forms/field-controls";
import { Field, TextInput } from "@/components/ui/field";
import { RadioGroup } from "@/components/ui/radio-group";
import { Select } from "@/components/ui/select";
import { TextArea } from "@/components/ui/textarea";
import type { CatalogueKind } from "@/data/catalogue/types";
import { DENOMINATIONS } from "@/data/stamp/denominations";
import { fieldId, type EnquiryFormValues } from "@/lib/forms/helpers";
import type { FormsDictionary } from "@/lib/i18n/types";

// AffidavitFields (docs/03 A5.3 #4). An affidavit title from the catalogue (`?item=` pre-selects it) or
// a custom title; one of the two is required. Where it will be signed matters for NRIs: before an
// Indian consulate, or before a notary abroad with an apostille (docs/06 NRI hub). The last field is the
// affidavit's stamp value, from the six presets (Rs. 10 to Rs. 1,000; client request 2026-12).

export const AFFIDAVIT_KINDS: readonly CatalogueKind[] = ["affidavit"];

const EXECUTION_PLACES = ["office_india", "abroad_consulate", "abroad_notary_apostille", "not_sure"] as const;

/** Visible names for the error summary, by form path. */
export function affidavitFieldLabel(forms: FormsDictionary): (path: string) => string | undefined {
  const f = forms.affidavit.fields;
  return labelLookup({
    "details.catalogueItemId": f.catalogueItem.label,
    "details.customTitle": f.customTitle.label,
    "details.purpose": f.purpose.label,
    "details.deponentIsApplicant": f.deponentIsApplicant.label,
    "details.executionPlace": f.executionPlace.label,
    "details.denomination": f.denomination.label,
  });
}

export function AffidavitFields() {
  const { forms, fieldError } = useEnquiryForm();
  const { register } = useFormContext<EnquiryFormValues>();
  const f = forms.affidavit.fields;
  const required = `(${forms.common.requiredMark})`;

  return (
    <div className="flex min-w-0 flex-col gap-5">
      <CataloguePicker path="details.catalogueItemId" kinds={AFFIDAVIT_KINDS} copy={f.catalogueItem} />

      <Field id={fieldId("details.customTitle")} label={f.customTitle.label} hint={f.customTitle.hint} error={fieldError("details.customTitle")}>
        {(control) => <TextInput {...control} autoComplete="off" {...register("details.customTitle")} />}
      </Field>


      <Field id={fieldId("details.purpose")} label={f.purpose.label} hint={f.purpose.why} error={fieldError("details.purpose")} requiredLabel={required}>
        {(control) => <TextArea {...control} rows={4} {...register("details.purpose")} />}
      </Field>

      <YesNoField path="details.deponentIsApplicant" copy={f.deponentIsApplicant} />

      <RadioGroup
        id={fieldId("details.executionPlace")}
        name="details.executionPlace"
        legend={f.executionPlace.label}
        requiredLabel={required}
        error={fieldError("details.executionPlace")}
        options={EXECUTION_PLACES.map((value) => ({ value, label: forms.affidavit.executionPlace[value] }))}
        inputProps={register("details.executionPlace")}
      />

      <Field id={fieldId("details.denomination")} label={f.denomination.label} hint={f.denomination.hint} error={fieldError("details.denomination")} requiredLabel={required}>
        {(control) => (
          <Select {...control} className="max-w-56" defaultValue="" {...register("details.denomination")}>
            <option value="">{forms.common.selectPlaceholder}</option>
            {DENOMINATIONS.map((denomination) => (
              <option key={denomination.id} value={denomination.id}>
                {denomination.label}
              </option>
            ))}
          </Select>
        )}
      </Field>
    </div>
  );
}
