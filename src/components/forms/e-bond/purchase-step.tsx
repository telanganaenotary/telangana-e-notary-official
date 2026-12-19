"use client";

import { useFormContext } from "react-hook-form";
import { useEnquiryForm } from "@/components/forms/enquiry-form-context";
import { useWatched, type DetailsPath } from "@/components/forms/field-controls";
import { Field, TextInput } from "@/components/ui/field";
import { RadioGroup } from "@/components/ui/radio-group";
import { TextArea } from "@/components/ui/textarea";
import { fieldId, type EnquiryFormValues } from "@/lib/forms/helpers";
import type { FormsDictionary } from "@/lib/i18n/types";

// e-Bond step 1 (docs/03 A5.3 #1, docs/02 A6 rule 3): who the stamp paper is for. Each branch of the
// `purchaseFor` union shows only its own fields. The branch fields mount and unmount with the choice,
// so `shouldUnregister` drops the ones that are not shown before the form is sent.

export const PURCHASE_FOR_KINDS = ["self", "another_individual", "organisation"] as const;

/** Visible names for the error summary, by form path. */
export function purchaseStepLabels(forms: FormsDictionary): Record<string, string> {
  const f = forms.eBond.fields;
  return {
    "details.purchaseFor": f.purchaseFor.label,
    "details.purchaseFor.kind": f.purchaseFor.label,
    "details.purchaseFor.whomName": f.whomName.label,
    "details.purchaseFor.whomAddress": f.whomAddress.label,
    "details.purchaseFor.organisationName": f.organisationName.label,
    "details.purchaseFor.representativeName": f.representativeName.label,
    "details.purchaseFor.representativeDesignation": f.representativeDesignation.label,
    "details.purchaseFor.organisationAddress": f.organisationAddress.label,
  };
}

export function PurchaseStep() {
  const { forms, fieldError } = useEnquiryForm();
  const { register } = useFormContext<EnquiryFormValues>();
  const kind = useWatched("details.purchaseFor.kind", "self");
  const f = forms.eBond.fields;
  const required = `(${forms.common.requiredMark})`;

  const kindPath = "details.purchaseFor.kind";
  const text = (name: string): DetailsPath => `details.purchaseFor.${name}`;

  return (
    <div className="flex flex-col gap-5">
      <RadioGroup
        id={fieldId(kindPath)}
        name={kindPath}
        legend={f.purchaseFor.label}
        requiredLabel={required}
        error={fieldError(kindPath) ?? fieldError("details.purchaseFor")}
        defaultValue="self"
        options={PURCHASE_FOR_KINDS.map((value) => ({ value, label: forms.eBond.purchaseFor[value] }))}
        inputProps={register(kindPath)}
      />

      {kind === "another_individual" ? (
        <>
          <Field id={fieldId(text("whomName"))} label={f.whomName.label} hint={f.whomName.why} error={fieldError(text("whomName"))} requiredLabel={required}>
            {(control_) => <TextInput {...control_} autoComplete="off" {...register(text("whomName"))} />}
          </Field>
          <Field id={fieldId(text("whomAddress"))} label={f.whomAddress.label} error={fieldError(text("whomAddress"))} requiredLabel={required}>
            {(control_) => <TextArea {...control_} rows={3} autoComplete="off" {...register(text("whomAddress"))} />}
          </Field>
        </>
      ) : null}

      {kind === "organisation" ? (
        <>
          <Field id={fieldId(text("organisationName"))} label={f.organisationName.label} error={fieldError(text("organisationName"))} requiredLabel={required}>
            {(control_) => <TextInput {...control_} autoComplete="organization" {...register(text("organisationName"))} />}
          </Field>
          <Field id={fieldId(text("representativeName"))} label={f.representativeName.label} error={fieldError(text("representativeName"))} requiredLabel={required}>
            {(control_) => <TextInput {...control_} autoComplete="off" {...register(text("representativeName"))} />}
          </Field>
          <Field
            id={fieldId(text("representativeDesignation"))}
            label={f.representativeDesignation.label}
            error={fieldError(text("representativeDesignation"))}
            requiredLabel={required}
          >
            {(control_) => <TextInput {...control_} autoComplete="organization-title" {...register(text("representativeDesignation"))} />}
          </Field>
          <Field id={fieldId(text("organisationAddress"))} label={f.organisationAddress.label} error={fieldError(text("organisationAddress"))} requiredLabel={required}>
            {(control_) => <TextArea {...control_} rows={3} autoComplete="off" {...register(text("organisationAddress"))} />}
          </Field>
        </>
      ) : null}
    </div>
  );
}
