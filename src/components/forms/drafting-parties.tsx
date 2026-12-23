"use client";

import { useEffect } from "react";
import { useFieldArray, useFormContext, type Control } from "react-hook-form";
import { useEnquiryForm } from "@/components/forms/enquiry-form-context";
import { Button } from "@/components/ui/button";
import { Field, TextInput } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import { TextArea } from "@/components/ui/textarea";
import { RELATIONS } from "@/data/stamp/relations";
import { MAX_DRAFTING_PARTIES, MIN_DRAFTING_PARTIES } from "@/lib/domain/enquiry/schema";
import { fieldId, fillTemplate, type EnquiryFormValues } from "@/lib/forms/helpers";
import type { FormsDictionary } from "@/lib/i18n/types";

// DraftingParties (client requests 2026-12): one block per party. Document drafting shows it right after
// the requester's full name; the advocate notice shows it in place of the full name. The first
// `minParties` blocks are always there (2 by default); "+ Add another party" appends more, up to
// MAX_DRAFTING_PARTIES, and each block after the minimum can be removed. When the minimum rises (a
// public notice switched to a legal notice), blank blocks are added to reach it.
// There is deliberately no Aadhaar or other ID-number field (product guardrail 3, docs/05): ID details
// are taken on the call or at signing.

type PartyField = "fullName" | "relation" | "relativeName" | "age" | "address";

/** A blank party. `age` is empty text until typed; `valueAsNumber` turns it into a number. */
export const EMPTY_PARTY = { fullName: "", relation: "", relativeName: "", age: "", address: "" } as const;

/** The default `parties` value: the first and second party, blank. */
export function defaultParties(): Record<PartyField, string>[] {
  return Array.from({ length: MIN_DRAFTING_PARTIES }, () => ({ ...EMPTY_PARTY }));
}

/** "Details of the first party", "... second party", then "Details of party 3" onwards. */
export function partyHeading(forms: FormsDictionary, index: number): string {
  const p = forms.drafting.parties;
  if (index === 0) return p.first;
  if (index === 1) return p.second;
  return fillTemplate(p.otherTemplate, { number: index + 1 });
}

const PARTY_PATH = /^details\.parties\.(\d+)\.(fullName|relation|relativeName|age|address)$/;

/** Error-summary label for a party field path, for example "Details of party 3: Age". */
export function partyFieldLabel(forms: FormsDictionary, path: string, heading = forms.drafting.parties.heading): string | undefined {
  if (path === "details.parties") return heading;
  const match = PARTY_PATH.exec(path);
  if (!match) return undefined;
  const f = forms.drafting.fields;
  const copy: Record<PartyField, string> = {
    fullName: f.partyFullName.label,
    relation: f.partyRelation.label,
    relativeName: f.partyRelativeName.label,
    age: f.partyAge.label,
    address: f.partyAddress.label,
  };
  return `${partyHeading(forms, Number(match[1]))}: ${copy[match[2] as PartyField]}`;
}

/** The slice of the form this component works on. The shell's values are untyped records. */
interface PartiesValues {
  details: { parties: Record<PartyField, string>[] };
}

interface DraftingPartiesProps {
  /** Legend of the block. Defaults to the drafting copy. */
  heading?: string;
  /** Line under the legend. Defaults to the drafting copy. */
  intro?: string;
  /** Blocks that are always shown and cannot be removed. */
  minParties?: number;
}

export function DraftingParties({ heading, intro, minParties = MIN_DRAFTING_PARTIES }: DraftingPartiesProps = {}) {
  const { forms, fieldError } = useEnquiryForm();
  const { control, register } = useFormContext<EnquiryFormValues>();
  // `details` is an untyped record in the shell, so the field array gets the typed view of it.
  const { fields, append, remove } = useFieldArray({ control: control as unknown as Control<PartiesValues>, name: "details.parties" });
  const f = forms.drafting.fields;
  const p = forms.drafting.parties;
  const required = `(${forms.common.requiredMark})`;
  const atLimit = fields.length >= MAX_DRAFTING_PARTIES;

  const missing = Math.max(0, minParties - fields.length);
  useEffect(() => {
    if (missing > 0) append(Array.from({ length: missing }, () => ({ ...EMPTY_PARTY })), { shouldFocus: false });
  }, [missing, append]);

  const addId = fieldId("details.parties.add");

  return (
    <fieldset id={fieldId("details.parties")} className="flex min-w-0 flex-col gap-6">
      <legend className="mb-1 text-h3 font-semibold text-text">{heading ?? p.heading}</legend>
      <p className="text-text-secondary">{intro ?? p.intro}</p>

      {fields.map((field, index) => {
        const path = (name: PartyField) => `details.parties.${index}.${name}` as const;
        const headingId = `${fieldId(`details.parties.${index}`)}-heading`;
        return (
          <section key={field.id} aria-labelledby={headingId} className="flex min-w-0 flex-col gap-4 rounded-card border border-border-subtle p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 id={headingId} className="font-semibold text-text">
                {partyHeading(forms, index)}
              </h3>
              {index >= minParties ? (
                <Button
                  variant="secondary"
                  aria-describedby={headingId}
                  onClick={() => {
                    remove(index);
                    // The button that was pressed is gone, so focus moves to "+ Add another party"
                    // once the list has re-rendered (it reappears if the limit had been reached).
                    requestAnimationFrame(() => document.getElementById(addId)?.focus());
                  }}
                >
                  {p.remove}
                </Button>
              ) : null}
            </div>

            <Field id={fieldId(path("fullName"))} label={f.partyFullName.label} error={fieldError(path("fullName"))} requiredLabel={required}>
              {(control_) => <TextInput {...control_} autoComplete="off" {...register(path("fullName"))} />}
            </Field>

            <Field id={fieldId(path("relation"))} label={f.partyRelation.label} error={fieldError(path("relation"))} requiredLabel={required}>
              {(control_) => (
                <Select {...control_} className="max-w-56" {...register(path("relation"))}>
                  <option value="">{forms.common.selectPlaceholder}</option>
                  {RELATIONS.map((relation) => (
                    <option key={relation.id} value={relation.id}>
                      {relation.label}
                    </option>
                  ))}
                </Select>
              )}
            </Field>

            <Field id={fieldId(path("relativeName"))} label={f.partyRelativeName.label} error={fieldError(path("relativeName"))} requiredLabel={required}>
              {(control_) => <TextInput {...control_} autoComplete="off" {...register(path("relativeName"))} />}
            </Field>

            <Field id={fieldId(path("age"))} label={f.partyAge.label} hint={f.partyAge.hint} error={fieldError(path("age"))} requiredLabel={required}>
              {(control_) => (
                <TextInput {...control_} inputMode="numeric" autoComplete="off" maxLength={3} className="max-w-32" {...register(path("age"), { valueAsNumber: true })} />
              )}
            </Field>

            <Field id={fieldId(path("address"))} label={f.partyAddress.label} error={fieldError(path("address"))} requiredLabel={required}>
              {(control_) => <TextArea {...control_} rows={3} autoComplete="off" {...register(path("address"))} />}
            </Field>
          </section>
        );
      })}

      {atLimit ? (
        <p className="text-small text-text-secondary">{p.limitReached}</p>
      ) : (
        <div>
          <Button
            id={addId}
            variant="secondary"
            onClick={() => append({ ...EMPTY_PARTY }, { focusName: `details.parties.${fields.length}.fullName` })}
          >
            {p.add}
          </Button>
        </div>
      )}
    </fieldset>
  );
}
