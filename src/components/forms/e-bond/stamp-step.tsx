"use client";

import { useFormContext, useWatch } from "react-hook-form";
import { useEnquiryForm } from "@/components/forms/enquiry-form-context";
import { Alert } from "@/components/ui/alert";
import { Field, TextInput } from "@/components/ui/field";
import { RadioGroup } from "@/components/ui/radio-group";
import { Select } from "@/components/ui/select";
import { TextArea } from "@/components/ui/textarea";
import { getItem } from "@/data/catalogue";
import { INDIAN_STATE_OPTIONS } from "@/data/geo/indian-states";
import { STAMP_CATEGORIES } from "@/data/stamp/categories";
import { DENOMINATION_IDS, DENOMINATIONS, stampValueInr, type DenominationId } from "@/data/stamp/denominations";
import { COLLECTION_METHODS } from "@/lib/domain/enquiry/schema";
import { fieldId, fillTemplate, type EnquiryFormValues } from "@/lib/forms/helpers";
import type { FormsDictionary } from "@/lib/i18n/types";

// e-Bond step 3 (docs/03 A5.3 #1, section 8): the stamp. `stamp.denomination` has the three owner-
// confirmed branches of the schema: a standard value (six presets), another amount (typed by hand,
// 10 to 5,00,000) and "Help me decide" (no amount, we call back). Only the branch that is chosen is
// mounted, so the others are dropped from the request.
//
// The government stamp value shown is face value x quantity. It is the government face value only:
// no mark-up and no service charge are added here (docs/05 4).

export const DENOMINATION_KINDS = ["preset", "other", "help_me_decide"] as const;
// Delivery options come from the shared schema, doorstep delivery first. None is pre-selected: the
// customer chooses, because delivery carries an extra charge (no dark patterns, docs/05).
export { COLLECTION_METHODS };

const QUANTITY_MIN = 1;
const QUANTITY_MAX = 10;
const OTHER_MIN = 10;
const OTHER_MAX = 500_000;
const DOCUMENT_LABEL_MAX = 80;

export type StampValue =
  | { kind: "amount"; faceValueInr: number; quantity: number; totalInr: number }
  | { kind: "help_me_decide" };

const isQuantity = (value: unknown): value is number =>
  typeof value === "number" && Number.isInteger(value) && value >= QUANTITY_MIN && value <= QUANTITY_MAX;

const isDenominationId = (value: unknown): value is DenominationId =>
  typeof value === "string" && (DENOMINATION_IDS as readonly string[]).includes(value);

/**
 * The government stamp value for what has been entered so far: face value x quantity. `null` until the
 * entry is complete and valid, so the screen never shows a partial or invented figure.
 */
export function stampValueOf(denomination: unknown, quantity: unknown): StampValue | null {
  if (typeof denomination !== "object" || denomination === null) return null;
  const entry = denomination as { kind?: unknown; id?: unknown; amountInr?: unknown };
  if (entry.kind === "help_me_decide") return { kind: "help_me_decide" };
  if (!isQuantity(quantity)) return null;
  if (entry.kind === "preset" && isDenominationId(entry.id)) {
    const totalInr = stampValueInr(entry.id, quantity);
    return { kind: "amount", faceValueInr: totalInr / quantity, quantity, totalInr };
  }
  if (entry.kind === "other") {
    const amount = entry.amountInr;
    if (typeof amount !== "number" || !Number.isInteger(amount) || amount < OTHER_MIN || amount > OTHER_MAX) return null;
    return { kind: "amount", faceValueInr: amount, quantity, totalInr: amount * quantity };
  }
  return null;
}

const rupees = new Intl.NumberFormat("en-IN");

/** "Rs. 2,000 (\u20B9100 \u00D7 2)" as one string, with the working shown. */
export function stampValueFigure(value: Extract<StampValue, { kind: "amount" }>): string {
  return `Rs. ${rupees.format(value.totalInr)} (\u20B9${rupees.format(value.faceValueInr)} \u00D7 ${value.quantity})`;
}

/** The sentence for the live region: the template line plus the working. */
export function stampValueText(forms: FormsDictionary, value: StampValue): string {
  if (value.kind === "help_me_decide") return forms.eBond.helpMeDecideNote;
  const line = fillTemplate(forms.eBond.stampValueTemplate, { amount: rupees.format(value.totalInr), quantity: value.quantity });
  return `${line} (\u20B9${rupees.format(value.faceValueInr)} \u00D7 ${value.quantity})`;
}

/** Visible names for the error summary, by form path. */
export function stampStepLabels(forms: FormsDictionary): Record<string, string> {
  const f = forms.eBond.fields;
  return {
    "details.stamp": f.stampCategory.label,
    "details.stamp.category": f.stampCategory.label,
    "details.stamp.denomination": f.denomination.label,
    "details.stamp.denomination.kind": f.denomination.label,
    "details.stamp.denomination.id": f.denomination.label,
    "details.stamp.denomination.amountInr": f.otherAmount.label,
    "details.stamp.quantity": f.quantity.label,
    "details.stamp.documentType": f.documentType.label,
    "details.stamp.documentType.label": f.documentType.label,
    "details.stamp.documentType.catalogueId": f.documentType.label,
    "details.stamp.purpose": f.purpose.label,
    "details.stamp.placeOfUse": f.placeState.label,
    "details.stamp.placeOfUse.state": f.placeState.label,
    "details.stamp.placeOfUse.district": f.placeDistrict.label,
    "details.collection": f.collection.label,
  };
}

export function StampStep() {
  const { forms, fieldError } = useEnquiryForm();
  const { control, register, getValues, setValue } = useFormContext<EnquiryFormValues>();
  const stamp = useWatch({ control, name: "details.stamp" }) as { denomination?: { kind?: string }; quantity?: unknown } | undefined;
  const kind = stamp?.denomination?.kind ?? "preset";
  const value = stampValueOf(stamp?.denomination, stamp?.quantity);
  const f = forms.eBond.fields;
  const required = `(${forms.common.requiredMark})`;

  const categoryPath = "details.stamp.category";
  const kindPath = "details.stamp.denomination.kind";
  const idPath = "details.stamp.denomination.id";
  const amountPath = "details.stamp.denomination.amountInr";
  const quantityPath = "details.stamp.quantity";
  const docLabelPath = "details.stamp.documentType.label";
  const docIdPath = "details.stamp.documentType.catalogueId";
  const purposePath = "details.stamp.purpose";
  const placeStatePath = "details.stamp.placeOfUse.state";
  const placeDistrictPath = "details.stamp.placeOfUse.district";
  const collectionPath = "details.collection";

  const docLabel = register(docLabelPath);

  return (
    <div className="flex flex-col gap-5">
      <Field id={fieldId(categoryPath)} label={f.stampCategory.label} error={fieldError(categoryPath)} requiredLabel={required}>
        {(control_) => (
          <Select {...control_} {...register(categoryPath)} defaultValue="">
            <option value="">{forms.common.selectPlaceholder}</option>
            {STAMP_CATEGORIES.map((category) => (
              <option key={category.id} value={category.id}>
                {category.label}
              </option>
            ))}
          </Select>
        )}
      </Field>

      <RadioGroup
        id={fieldId(kindPath)}
        name={kindPath}
        legend={f.denomination.label}
        hint={f.denomination.hint}
        requiredLabel={required}
        error={fieldError(kindPath) ?? fieldError("details.stamp.denomination")}
        defaultValue="preset"
        options={DENOMINATION_KINDS.map((option) => ({ value: option, label: forms.eBond.denominationKind[option] }))}
        inputProps={register(kindPath)}
      />

      {kind === "preset" ? (
        <Field id={fieldId(idPath)} label={f.denomination.label} error={fieldError(idPath)} requiredLabel={required}>
          {(control_) => (
            <Select {...control_} {...register(idPath)} defaultValue="">
              <option value="">{forms.common.selectPlaceholder}</option>
              {DENOMINATIONS.map((denomination) => (
                <option key={denomination.id} value={denomination.id}>
                  {denomination.label}
                </option>
              ))}
            </Select>
          )}
        </Field>
      ) : null}

      {kind === "other" ? (
        <Field id={fieldId(amountPath)} label={f.otherAmount.label} hint={f.otherAmount.hint} error={fieldError(amountPath)} requiredLabel={required}>
          {(control_) => (
            <TextInput {...control_} inputMode="numeric" autoComplete="off" className="max-w-56" {...register(amountPath, { valueAsNumber: true })} />
          )}
        </Field>
      ) : null}

      {kind === "help_me_decide" ? <Alert tone="info">{forms.eBond.helpMeDecideNote}</Alert> : null}

      <Field id={fieldId(quantityPath)} label={f.quantity.label} hint={f.quantity.hint} error={fieldError(quantityPath)} requiredLabel={required}>
        {(control_) => (
          <TextInput {...control_} inputMode="numeric" autoComplete="off" className="max-w-32" {...register(quantityPath, { valueAsNumber: true })} />
        )}
      </Field>

      <p aria-live="polite" className="min-h-6 font-semibold text-text">
        {value && value.kind === "amount" ? stampValueText(forms, value) : ""}
      </p>

      <Field id={fieldId(docLabelPath)} label={f.documentType.label} hint={f.documentType.hint} error={fieldError(docLabelPath)} requiredLabel={required}>
        {(control_) => (
          <TextInput
            {...control_}
            autoComplete="off"
            {...docLabel}
            onChange={(event) => {
              // A catalogue ID stays only while the text is still that catalogue title.
              const linked = getValues(docIdPath);
              if (typeof linked === "string" && linked !== "") {
                const title = getItem(linked)?.title.slice(0, DOCUMENT_LABEL_MAX);
                if (title === undefined || event.target.value.trim() !== title) (setValue as (name: string, value: unknown) => void)(docIdPath, "");
              }
              return docLabel.onChange(event);
            }}
          />
        )}
      </Field>
      <input type="hidden" {...register(docIdPath)} />

      <Field id={fieldId(purposePath)} label={f.purpose.label} hint={f.purpose.why} error={fieldError(purposePath)} requiredLabel={required}>
        {(control_) => <TextArea {...control_} rows={4} {...register(purposePath)} />}
      </Field>

      <Field id={fieldId(placeStatePath)} label={f.placeState.label} error={fieldError(placeStatePath)} requiredLabel={required}>
        {(control_) => (
          <Select {...control_} {...register(placeStatePath)} defaultValue="telangana">
            <option value="">{forms.common.selectPlaceholder}</option>
            {INDIAN_STATE_OPTIONS.map((state) => (
              <option key={state.id} value={state.id}>
                {state.label}
              </option>
            ))}
          </Select>
        )}
      </Field>

      <Field id={fieldId(placeDistrictPath)} label={f.placeDistrict.label} error={fieldError(placeDistrictPath)} requiredLabel={required}>
        {(control_) => <TextInput {...control_} autoComplete="off" {...register(placeDistrictPath)} />}
      </Field>

      <RadioGroup
        id={fieldId(collectionPath)}
        name={collectionPath}
        legend={f.collection.label}
        hint={f.collection.hint}
        requiredLabel={required}
        error={fieldError(collectionPath)}
        options={COLLECTION_METHODS.map((option) => ({ value: option, label: forms.eBond.collection[option] }))}
        inputProps={register(collectionPath)}
      />
    </div>
  );
}
