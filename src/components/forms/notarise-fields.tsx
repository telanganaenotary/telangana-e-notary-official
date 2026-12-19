"use client";

import { useFormContext } from "react-hook-form";
import { useEnquiryForm } from "@/components/forms/enquiry-form-context";
import { labelLookup, useWatched } from "@/components/forms/field-controls";
import { Alert } from "@/components/ui/alert";
import { Field, TextInput } from "@/components/ui/field";
import { RadioGroup } from "@/components/ui/radio-group";
import { Select } from "@/components/ui/select";
import { TextArea } from "@/components/ui/textarea";
import { fieldId, type EnquiryFormValues } from "@/lib/forms/helpers";
import type { FormsDictionary } from "@/lib/i18n/types";

// NotariseFields (docs/03 A5.3 #2). Notarisation is in person only. A person in India picks a working
// day (Monday to Saturday, within 60 days) and a slot. A person who lives abroad does not: the date
// and slot pickers are not mounted (so they are not sent) and execution guidance is shown instead,
// because our team calls back (by WhatsApp for NRIs) in the IST window chosen in the contact block.
// The residency choice is read from `contact.residency.kind`. `inPersonNote` says the Notary acts in
// person at a place and time confirmed on the call; documents are shared with the team after the
// call-back, never in this form.

const DOCUMENT_KINDS = ["affidavit", "agreement", "declaration", "true_copy_attestation", "power_of_attorney", "other"] as const;
const DOCUMENT_STATUSES = ["ready_printed", "need_drafting", "need_stamp_paper"] as const;
const SLOTS = ["10-12", "12-14", "14-16", "16-19"] as const;
const IST_OFFSET_MS = 330 * 60_000;
const DAY_MS = 86_400_000;
const WINDOW_DAYS = 60;

/** A calendar date in India as YYYY-MM-DD, `daysAhead` days after today. */
export function istDate(daysAhead: number, now: Date = new Date()): string {
  return new Date(now.getTime() + IST_OFFSET_MS + daysAhead * DAY_MS).toISOString().slice(0, 10);
}

/** Visible names for the error summary, by form path. */
export function notariseFieldLabel(forms: FormsDictionary): (path: string) => string | undefined {
  const f = forms.notarise.fields;
  return labelLookup({
    "details.documentKind": f.documentKind.label,
    "details.documentStatus": f.documentStatus.label,
    "details.signatories": f.signatories.label,
    "details.preferredDate": f.preferredDate.label,
    "details.preferredSlot": f.preferredSlot.label,
    "details.notes": f.notes.label,
  });
}

export function NotariseFields() {
  const { forms, fieldError } = useEnquiryForm();
  const { register } = useFormContext<EnquiryFormValues>();
  const residency = useWatched("contact.residency.kind", "india");
  const f = forms.notarise.fields;
  const required = `(${forms.common.requiredMark})`;

  return (
    <div className="flex min-w-0 flex-col gap-5">
      <p className="text-text-secondary">{forms.notarise.inPersonNote}</p>

      <Field id={fieldId("details.documentKind")} label={f.documentKind.label} error={fieldError("details.documentKind")} requiredLabel={required}>
        {(control_) => (
          <Select {...control_} {...register("details.documentKind")} defaultValue="">
            <option value="">{forms.common.selectPlaceholder}</option>
            {DOCUMENT_KINDS.map((value) => (
              <option key={value} value={value}>
                {forms.notarise.documentKind[value]}
              </option>
            ))}
          </Select>
        )}
      </Field>

      <RadioGroup
        id={fieldId("details.documentStatus")}
        name="details.documentStatus"
        legend={f.documentStatus.label}
        requiredLabel={required}
        error={fieldError("details.documentStatus")}
        options={DOCUMENT_STATUSES.map((value) => ({ value, label: forms.notarise.documentStatus[value] }))}
        inputProps={register("details.documentStatus")}
      />

      <Field id={fieldId("details.signatories")} label={f.signatories.label} hint={f.signatories.hint} error={fieldError("details.signatories")} requiredLabel={required}>
        {(control_) => (
          <TextInput {...control_} inputMode="numeric" autoComplete="off" className="max-w-32" {...register("details.signatories", { valueAsNumber: true })} />
        )}
      </Field>

      {residency === "abroad" ? (
        <Alert tone="info">{forms.notarise.abroadExecutionGuidance}</Alert>
      ) : (
        <>
          <Field id={fieldId("details.preferredDate")} label={f.preferredDate.label} hint={f.preferredDate.hint} error={fieldError("details.preferredDate")} requiredLabel={required}>
            {(control_) => (
              <TextInput
                {...control_}
                type="date"
                min={istDate(0)}
                max={istDate(WINDOW_DAYS)}
                autoComplete="off"
                className="max-w-56"
                {...register("details.preferredDate")}
              />
            )}
          </Field>

          <RadioGroup
            id={fieldId("details.preferredSlot")}
            name="details.preferredSlot"
            legend={f.preferredSlot.label}
            requiredLabel={required}
            error={fieldError("details.preferredSlot")}
            options={SLOTS.map((value) => ({ value, label: forms.notarise.preferredSlot[value] }))}
            inputProps={register("details.preferredSlot")}
          />
        </>
      )}

      <Field id={fieldId("details.notes")} label={f.notes.label} hint={f.notes.hint} error={fieldError("details.notes")}>
        {(control_) => <TextArea {...control_} rows={3} {...register("details.notes")} />}
      </Field>
    </div>
  );
}
