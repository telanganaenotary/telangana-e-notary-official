"use client";

import { Controller, useFormContext, useWatch } from "react-hook-form";
import { useEnquiryForm } from "@/components/forms/enquiry-form-context";
import { labelLookup } from "@/components/forms/field-controls";
import { ChecklistInteractive, type ChecklistAnswer } from "@/components/meeseva/checklist-interactive";
import { Field } from "@/components/ui/field";
import { RadioGroup } from "@/components/ui/radio-group";
import { Select } from "@/components/ui/select";
import { TextArea } from "@/components/ui/textarea";
import { MEESEVA_DEPARTMENTS } from "@/data/meeseva/departments";
import { fieldId, type EnquiryFormValues } from "@/lib/forms/helpers";
import type { FormsDictionary, MeeSevaDictionary } from "@/lib/i18n/types";

// MeeSevaFields (docs/03 A5.3 #5, docs/02 4.5). Department, then a service of that department, then
// the checklist of the service: every document is answered "I have it" or "Need help" before the
// request can be sent (the schema refuses a missing or unknown item). The checklist is controlled
// by `details.checklist`. It is reset whenever the department or the service changes, because the
// schema rejects answers for items that do not belong to the service.
//
// `ChecklistInteractive` gets the department, so `meeseva_checklist_completed` fires once when the
// last item is answered.
//
// No document is uploaded or numbered here: the checklist hint says documents are verified and shared
// securely with our team after the call-back (forms.meeseva.fields.checklist.hint).

// Remote-first: the call-back option comes first (docs/11 positioning note). The enum is unchanged.
const VISIT = ["callback_first", "visit_office"] as const;

const checklistItemLabels = new Map<string, string>(
  MEESEVA_DEPARTMENTS.flatMap((department) => department.services.flatMap((service) => service.checklist.map((item) => [item.id, item.label] as const))),
);

/** Visible names for the error summary, by form path. A checklist item is named by its own label. */
export function meesevaFieldLabel(forms: FormsDictionary): (path: string) => string | undefined {
  const f = forms.meeseva.fields;
  const fixed = labelLookup({
    "details.departmentId": f.department.label,
    "details.serviceId": f.service.label,
    "details.checklist": f.checklist.label,
    "details.preferredVisit": f.preferredVisit.label,
    "details.notes": f.notes.label,
  });
  return (path) => fixed(path) ?? (path.startsWith("details.checklist.") ? checklistItemLabels.get(path.slice("details.checklist.".length)) : undefined);
}

interface MeeSevaFieldsProps {
  /** Copy for the checklist component, from the MeeSeva dictionary. */
  checklist: MeeSevaDictionary["checklist"];
}

export function MeeSevaFields({ checklist }: MeeSevaFieldsProps) {
  const { forms, fieldError } = useEnquiryForm();
  const { control, register, setValue } = useFormContext<EnquiryFormValues>();
  const departmentId = useWatch({ control, name: "details.departmentId", defaultValue: "" }) as string;
  const serviceId = useWatch({ control, name: "details.serviceId", defaultValue: "" }) as string;
  const f = forms.meeseva.fields;
  const required = `(${forms.common.requiredMark})`;

  const department = MEESEVA_DEPARTMENTS.find((entry) => entry.id === departmentId);
  const service = department?.services.find((entry) => entry.id === serviceId);

  const departmentField = register("details.departmentId");
  const serviceField = register("details.serviceId");
  const checklistPath = "details.checklist";

  return (
    <div className="flex min-w-0 flex-col gap-5">
      <Field id={fieldId("details.departmentId")} label={f.department.label} error={fieldError("details.departmentId")} requiredLabel={required}>
        {(control_) => (
          <Select
            {...control_}
            {...departmentField}
            defaultValue=""
            onChange={(event) => {
              setValue("details.serviceId", "");
              setValue(checklistPath, {});
              return departmentField.onChange(event);
            }}
          >
            <option value="">{forms.common.selectPlaceholder}</option>
            {MEESEVA_DEPARTMENTS.map((entry) => (
              <option key={entry.id} value={entry.id}>
                {entry.title}
              </option>
            ))}
          </Select>
        )}
      </Field>

      <Field id={fieldId("details.serviceId")} label={f.service.label} error={fieldError("details.serviceId")} requiredLabel={required}>
        {(control_) => (
          <Select
            {...control_}
            {...serviceField}
            defaultValue=""
            onChange={(event) => {
              setValue(checklistPath, {});
              return serviceField.onChange(event);
            }}
          >
            <option value="">{forms.common.selectPlaceholder}</option>
            {(department?.services ?? []).map((entry) => (
              <option key={entry.id} value={entry.id}>
                {entry.title}
              </option>
            ))}
          </Select>
        )}
      </Field>

      {department && service ? (
        <div id={fieldId(checklistPath)} tabIndex={-1} className="flex flex-col gap-3">
          <h3 className="text-h3 font-semibold text-text">{f.checklist.label}</h3>
          <p className="text-text-muted">{f.checklist.hint}</p>
          {fieldError(checklistPath) ? <p className="font-semibold text-danger">{fieldError(checklistPath)}</p> : null}
          <Controller
            control={control}
            name={checklistPath}
            defaultValue={{}}
            render={({ field }) => {
              const answers = (typeof field.value === "object" && field.value !== null ? field.value : {}) as Record<string, ChecklistAnswer | undefined>;
              return (
                <ChecklistInteractive
                  items={service.checklist}
                  values={answers}
                  onChange={(itemId, answer) => field.onChange({ ...answers, [itemId]: answer })}
                  dict={checklist}
                  idPrefix={fieldId(checklistPath)}
                  department={department.id}
                  errors={Object.fromEntries(service.checklist.map((item) => [item.id, fieldError(`${checklistPath}.${item.id}`)]))}
                />
              );
            }}
          />
        </div>
      ) : null}

      <RadioGroup
        id={fieldId("details.preferredVisit")}
        name="details.preferredVisit"
        legend={f.preferredVisit.label}
        requiredLabel={required}
        error={fieldError("details.preferredVisit")}
        options={VISIT.map((value) => ({ value, label: forms.meeseva.preferredVisit[value] }))}
        inputProps={register("details.preferredVisit")}
      />

      <Field id={fieldId("details.notes")} label={f.notes.label} hint={f.notes.hint} error={fieldError("details.notes")}>
        {(control_) => <TextArea {...control_} rows={3} {...register("details.notes")} />}
      </Field>
    </div>
  );
}
