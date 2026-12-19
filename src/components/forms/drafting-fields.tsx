"use client";

import { useFormContext, useWatch } from "react-hook-form";
import { useEnquiryForm } from "@/components/forms/enquiry-form-context";
import { CataloguePicker, labelLookup, YesNoField } from "@/components/forms/field-controls";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, TextInput } from "@/components/ui/field";
import { TextArea } from "@/components/ui/textarea";
import type { CatalogueKind } from "@/data/catalogue/types";
import { fieldId, type EnquiryFormValues } from "@/lib/forms/helpers";
import type { FormsDictionary } from "@/lib/i18n/types";

// DraftingFields (docs/03 A5.3 #3). The document is a deed, agreement or NRI title picked from the
// catalogue (`?item=` from a catalogue page pre-selects it, see ServiceForm), or a custom title. One of
// the two is required. The kinds here are the ones the schema accepts (`isKind(['deed','agreement','nri'])`).

export const DRAFTING_KINDS: readonly CatalogueKind[] = ["deed", "agreement", "nri"];

const NEEDS = ["stampPaper", "notarisation", "registrationGuidance"] as const;

/** Visible names for the error summary, by form path. */
export function draftingFieldLabel(forms: FormsDictionary): (path: string) => string | undefined {
  const f = forms.drafting.fields;
  return labelLookup({
    "details.catalogueItemId": f.catalogueItem.label,
    "details.customTitle": f.customTitle.label,
    "details.partiesCount": f.partiesCount.label,
    "details.involvesImmovableProperty": f.involvesImmovableProperty.label,
    "details.propertyDistrict": f.propertyDistrict.label,
    "details.briefFacts": f.briefFacts.label,
    "details.needs": f.needs.label,
    "details.needs.stampPaper": forms.drafting.needs.stampPaper,
    "details.needs.notarisation": forms.drafting.needs.notarisation,
    "details.needs.registrationGuidance": forms.drafting.needs.registrationGuidance,
  });
}

export function DraftingFields() {
  const { forms, fieldError } = useEnquiryForm();
  const { control, register } = useFormContext<EnquiryFormValues>();
  const immovable = useWatch({ control, name: "details.involvesImmovableProperty" });
  const f = forms.drafting.fields;
  const required = `(${forms.common.requiredMark})`;

  return (
    <div className="flex min-w-0 flex-col gap-5">
      <CataloguePicker path="details.catalogueItemId" kinds={DRAFTING_KINDS} copy={f.catalogueItem} />

      <Field id={fieldId("details.customTitle")} label={f.customTitle.label} hint={f.customTitle.hint} error={fieldError("details.customTitle")}>
        {(control_) => <TextInput {...control_} autoComplete="off" {...register("details.customTitle")} />}
      </Field>

      <Field id={fieldId("details.partiesCount")} label={f.partiesCount.label} hint={f.partiesCount.hint} error={fieldError("details.partiesCount")} requiredLabel={required}>
        {(control_) => (
          <TextInput {...control_} inputMode="numeric" autoComplete="off" className="max-w-32" {...register("details.partiesCount", { valueAsNumber: true })} />
        )}
      </Field>

      <YesNoField path="details.involvesImmovableProperty" copy={f.involvesImmovableProperty} />

      {immovable === true ? (
        <Field id={fieldId("details.propertyDistrict")} label={f.propertyDistrict.label} hint={f.propertyDistrict.hint} error={fieldError("details.propertyDistrict")}>
          {(control_) => <TextInput {...control_} autoComplete="off" {...register("details.propertyDistrict")} />}
        </Field>
      ) : null}

      <Field id={fieldId("details.briefFacts")} label={f.briefFacts.label} hint={`${f.briefFacts.hint ?? ""} ${f.briefFacts.why ?? ""}`.trim()} error={fieldError("details.briefFacts")} requiredLabel={required}>
        {(control_) => <TextArea {...control_} rows={5} {...register("details.briefFacts")} />}
      </Field>

      <fieldset id={fieldId("details.needs")} className="flex min-w-0 flex-col gap-1">
        <legend className="mb-1 font-semibold text-text">{f.needs.label}</legend>
        {NEEDS.map((need) => (
          <Checkbox key={need} id={fieldId(`details.needs.${need}`)} label={forms.drafting.needs[need]} {...register(`details.needs.${need}`)} />
        ))}
      </fieldset>
    </div>
  );
}
