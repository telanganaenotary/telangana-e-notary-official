"use client";

import { useFormContext } from "react-hook-form";
import { useEnquiryForm } from "@/components/forms/enquiry-form-context";
import { stampValueFigure, stampValueOf } from "@/components/forms/e-bond/stamp-step";
import { Checkbox } from "@/components/ui/checkbox";
import { INDIAN_STATE_LABELS, type IndianStateId } from "@/data/geo/indian-states";
import { STAMP_CATEGORIES } from "@/data/stamp/categories";
import { DENOMINATIONS } from "@/data/stamp/denominations";
import { GENDERS, RELATIONS } from "@/data/stamp/relations";
import { fieldId, type EnquiryFormValues } from "@/lib/forms/helpers";
import type { FormsDictionary } from "@/lib/i18n/types";

// e-Bond step 4 (docs/02 A7 WCAG 3.3.4, docs/05 2.5): a read-only review of everything entered, then
// the required accuracy declaration. The review reads the form values when the step is shown. The
// declaration checkbox is always mounted (also while the step is hidden) so its value is never lost.

export interface ReviewRow {
  label: string;
  value: string;
}

export interface ReviewSection {
  heading: string;
  rows: readonly ReviewRow[];
}

type Bag = Readonly<Record<string, unknown>>;

const bag = (value: unknown): Bag => (typeof value === "object" && value !== null ? (value as Bag) : {});
const text = (value: unknown): string => (typeof value === "string" || typeof value === "number" ? String(value).trim() : "");

/** Visible name of the declaration for the error summary. */
export function reviewStepLabels(forms: FormsDictionary): Record<string, string> {
  return { "details.declarationAccepted": forms.eBond.fields.declaration.label };
}

/** The entered values as labelled rows, grouped like the steps. Blank answers read "Not provided". */
export function buildReviewSections(forms: FormsDictionary, detailsInput: unknown): ReviewSection[] {
  const details = bag(detailsInput);
  const f = forms.eBond.fields;
  const none = forms.eBond.notProvided;
  const row = (label: string, value: string): ReviewRow => ({ label, value: value === "" ? none : value });

  const purchase = bag(details.purchaseFor);
  const kind = text(purchase.kind);
  const purchaseRows: ReviewRow[] = [
    row(f.purchaseFor.label, kind in forms.eBond.purchaseFor ? forms.eBond.purchaseFor[kind as keyof typeof forms.eBond.purchaseFor] : ""),
  ];
  if (kind === "another_individual") {
    purchaseRows.push(row(f.whomName.label, text(purchase.whomName)), row(f.whomAddress.label, text(purchase.whomAddress)));
  } else if (kind === "organisation") {
    purchaseRows.push(
      row(f.organisationName.label, text(purchase.organisationName)),
      row(f.representativeName.label, text(purchase.representativeName)),
      row(f.representativeDesignation.label, text(purchase.representativeDesignation)),
      row(f.organisationAddress.label, text(purchase.organisationAddress)),
    );
  }

  const applicant = bag(details.applicant);
  const address = bag(applicant.address);
  const stateLabel = (id: unknown) => INDIAN_STATE_LABELS[text(id) as IndianStateId] ?? "";
  const addressLine = [text(address.line1), text(address.villageTown), text(address.mandal), text(address.district), stateLabel(address.state), text(address.pin)]
    .filter((part) => part !== "")
    .join(", ");
  const applicantRows: ReviewRow[] = [
    row(f.gender.label, GENDERS.find((g) => g.id === applicant.gender)?.label ?? ""),
    row(f.relation.label, RELATIONS.find((r) => r.id === applicant.relation)?.label ?? ""),
    row(f.relativeName.label, text(applicant.relativeName)),
    row(f.addressLine1.label, addressLine),
  ];

  const stamp = bag(details.stamp);
  const denomination = bag(stamp.denomination);
  const documentType = bag(stamp.documentType);
  const place = bag(stamp.placeOfUse);
  const value = stampValueOf(stamp.denomination, stamp.quantity);
  const denominationText =
    denomination.kind === "preset"
      ? (DENOMINATIONS.find((d) => d.id === denomination.id)?.label ?? "")
      : denomination.kind === "other"
        ? text(denomination.amountInr) === ""
          ? ""
          : `${forms.eBond.denominationKind.other}: \u20B9${text(denomination.amountInr)}`
        : denomination.kind === "help_me_decide"
          ? forms.eBond.denominationKind.help_me_decide
          : "";
  const collection = text(details.collection);
  const stampRows: ReviewRow[] = [
    row(f.stampCategory.label, STAMP_CATEGORIES.find((c) => c.id === stamp.category)?.label ?? ""),
    row(f.denomination.label, denominationText),
    row(f.quantity.label, text(stamp.quantity)),
    row(forms.eBond.stampValueLabel, value?.kind === "amount" ? stampValueFigure(value) : value ? forms.eBond.helpMeDecideNote : ""),
    row(f.documentType.label, text(documentType.label)),
    row(f.purpose.label, text(stamp.purpose)),
    row(
      f.placeState.label,
      [text(place.district), stateLabel(place.state)].filter((part) => part !== "").join(", "),
    ),
    row(f.collection.label, collection in forms.eBond.collection ? forms.eBond.collection[collection as keyof typeof forms.eBond.collection] : ""),
  ];

  return [
    { heading: forms.eBond.steps[0], rows: purchaseRows },
    { heading: forms.eBond.steps[1], rows: applicantRows },
    { heading: forms.eBond.steps[2], rows: stampRows },
  ];
}

interface ReviewStepProps {
  /** True while this step is shown. The review is built only then, from the current values. */
  active: boolean;
  /** The required declaration text (docs/05 2.5), from the static services dictionary. */
  declaration: string;
}

export function ReviewStep({ active, declaration }: ReviewStepProps) {
  const { forms, fieldError } = useEnquiryForm();
  const { register, getValues } = useFormContext<EnquiryFormValues>();
  const path = "details.declarationAccepted";
  const sections = active ? buildReviewSections(forms, getValues("details")) : [];

  return (
    <div className="flex flex-col gap-6">
      <p className="text-text-secondary">{forms.eBond.reviewIntro}</p>

      {sections.map((section) => (
        <section key={section.heading} aria-label={section.heading} className="rounded-card border border-border-subtle bg-white p-4">
          <h3 className="mb-2 text-h3 font-semibold text-text">{section.heading}</h3>
          <dl className="grid gap-3 md:grid-cols-[minmax(0,14rem)_1fr]">
            {section.rows.map((entry) => (
              <div key={entry.label} className="contents">
                <dt className="font-semibold text-text-secondary">{entry.label}</dt>
                <dd className="break-words text-text">{entry.value}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}

      <Checkbox
        id={fieldId(path)}
        label={declaration}
        requiredLabel={`(${forms.common.requiredMark})`}
        error={fieldError(path)}
        {...register(path)}
      />
    </div>
  );
}
