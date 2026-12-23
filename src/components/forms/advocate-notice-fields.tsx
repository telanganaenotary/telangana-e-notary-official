"use client";

import { useFormContext } from "react-hook-form";
import { DraftingParties, defaultParties, partyFieldLabel } from "@/components/forms/drafting-parties";
import { useEnquiryForm } from "@/components/forms/enquiry-form-context";
import { BciAcknowledgedField, labelLookup, useWatched } from "@/components/forms/field-controls";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, TextInput } from "@/components/ui/field";
import { RadioGroup } from "@/components/ui/radio-group";
import { Select } from "@/components/ui/select";
import { TextArea } from "@/components/ui/textarea";
import { MIN_NOTICE_PARTIES } from "@/lib/domain/enquiry/schema";
import { fieldId, type EnquiryFormValues } from "@/lib/forms/helpers";
import type { FormsDictionary } from "@/lib/i18n/types";

// AdvocateNoticeFields (docs/03 A5.3 #8). `details.notice` is a union on `kind`: a legal notice or a
// public notice. Each branch is its own component, so only the chosen branch is mounted and the other
// branch's keys are dropped before the request is sent (`shouldUnregister`). The bank return memo date
// is asked only for a dishonoured cheque. The person confirms that the notice is issued only after an
// advocate reviews it and they approve the final text (`advocateReviewAcknowledged`). Reached only
// through the BCI gate (docs/05 2.4). The parties (NoticeParties) replace the contact full name
// (client request 2026-12): ServiceForm puts them in the full-name slot of the contact block.

export const NOTICE_KINDS = ["legal_notice", "public_notice"] as const;
export const LEGAL_NOTICE_TOPICS = [
  "money_recovery",
  "cheque_dishonour",
  "tenancy_eviction",
  "consumer_complaint",
  "breach_of_contract",
  "property_dispute",
  "other",
] as const;
export const PUBLIC_NOTICE_TOPICS = ["name_change", "lost_document", "property_title_objection", "partnership_change", "other"] as const;
const RECIPIENT_TYPES = ["individual", "business", "government_body"] as const;
const PUBLICATIONS = ["telugu_daily", "english_daily", "both", "advise_me"] as const;

const KIND = "details.notice.kind";
const TOPIC = "details.notice.topic";

/** Default `details` for the notice form: two blank parties (a legal notice needs both). */
export function defaultNoticeParties() {
  return defaultParties();
}

/**
 * The parties, shown in place of the full name. A legal notice needs the first and second party; a
 * public notice (name change, lost document) needs only the first, so the second can be removed.
 */
export function NoticeParties() {
  const { forms } = useEnquiryForm();
  const kind = useWatched(KIND, "legal_notice");
  const p = forms.advocate.noticeParties;
  const minParties = kind === "public_notice" ? MIN_NOTICE_PARTIES.public_notice : MIN_NOTICE_PARTIES.legal_notice;
  return <DraftingParties heading={p.heading} intro={p.intro} minParties={minParties} />;
}

/** Visible names for the error summary, by form path. */
export function advocateNoticeFieldLabel(forms: FormsDictionary): (path: string) => string | undefined {
  const f = forms.advocate.fields;
  const known = labelLookup({
    "details.bciAcknowledged": forms.advocate.bciAcknowledged,
    "details.advocateReviewAcknowledged": forms.advocate.advocateReviewAcknowledged,
    "details.notice": f.noticeKind.label,
    "details.notice.kind": f.noticeKind.label,
    "details.notice.topic": f.noticeTopic.label,
    "details.notice.recipientType": f.recipientType.label,
    "details.notice.recipientCity": f.recipientCity.label,
    "details.notice.eventDate": f.eventDate.label,
    "details.notice.bankReturnMemoDate": f.bankReturnMemoDate.label,
    "details.notice.amountInr": f.amount.label,
    "details.notice.briefFacts": f.briefFacts.label,
    "details.notice.publication": f.publication.label,
    "details.notice.district": f.publicNoticeDistrict.label,
  });
  return (path) => known(path) ?? partyFieldLabel(forms, path, forms.advocate.noticeParties.heading);
}

function BriefFacts() {
  const { forms, fieldError } = useEnquiryForm();
  const { register } = useFormContext<EnquiryFormValues>();
  const f = forms.advocate.fields;
  const path = "details.notice.briefFacts";
  return (
    <Field id={fieldId(path)} label={f.briefFacts.label} hint={`${f.briefFacts.hint ?? ""} ${f.briefFacts.why ?? ""}`.trim()} error={fieldError(path)} requiredLabel={`(${forms.common.requiredMark})`}>
      {(control) => <TextArea {...control} rows={6} {...register(path)} />}
    </Field>
  );
}

function LegalNoticeBranch() {
  const { forms, fieldError } = useEnquiryForm();
  const { register } = useFormContext<EnquiryFormValues>();
  const topic = useWatched(TOPIC, "");
  const f = forms.advocate.fields;
  const required = `(${forms.common.requiredMark})`;

  return (
    <>
      <Field id={fieldId(TOPIC)} label={f.noticeTopic.label} error={fieldError(TOPIC)} requiredLabel={required}>
        {(control_) => (
          <Select {...control_} {...register(TOPIC)} defaultValue="">
            <option value="">{forms.common.selectPlaceholder}</option>
            {LEGAL_NOTICE_TOPICS.map((value) => (
              <option key={value} value={value}>
                {forms.advocate.legalNoticeTopic[value]}
              </option>
            ))}
          </Select>
        )}
      </Field>

      <RadioGroup
        id={fieldId("details.notice.recipientType")}
        name="details.notice.recipientType"
        legend={f.recipientType.label}
        requiredLabel={required}
        error={fieldError("details.notice.recipientType")}
        options={RECIPIENT_TYPES.map((value) => ({ value, label: forms.advocate.recipientType[value] }))}
        inputProps={register("details.notice.recipientType")}
      />

      <Field id={fieldId("details.notice.recipientCity")} label={f.recipientCity.label} error={fieldError("details.notice.recipientCity")} requiredLabel={required}>
        {(control_) => <TextInput {...control_} autoComplete="off" {...register("details.notice.recipientCity")} />}
      </Field>

      <Field id={fieldId("details.notice.eventDate")} label={f.eventDate.label} hint={f.eventDate.hint} error={fieldError("details.notice.eventDate")}>
        {(control_) => <TextInput {...control_} type="date" autoComplete="off" className="max-w-56" {...register("details.notice.eventDate")} />}
      </Field>

      {topic === "cheque_dishonour" ? (
        <Field id={fieldId("details.notice.bankReturnMemoDate")} label={f.bankReturnMemoDate.label} hint={f.bankReturnMemoDate.hint} error={fieldError("details.notice.bankReturnMemoDate")}>
          {(control_) => <TextInput {...control_} type="date" autoComplete="off" className="max-w-56" {...register("details.notice.bankReturnMemoDate")} />}
        </Field>
      ) : null}

      <Field id={fieldId("details.notice.amountInr")} label={f.amount.label} hint={f.amount.hint} error={fieldError("details.notice.amountInr")}>
        {(control_) => (
          <TextInput {...control_} inputMode="numeric" autoComplete="off" className="max-w-56" {...register("details.notice.amountInr", { valueAsNumber: true })} />
        )}
      </Field>

      <BriefFacts />
    </>
  );
}

function PublicNoticeBranch() {
  const { forms, fieldError } = useEnquiryForm();
  const { register } = useFormContext<EnquiryFormValues>();
  const f = forms.advocate.fields;
  const required = `(${forms.common.requiredMark})`;

  return (
    <>
      <Field id={fieldId(TOPIC)} label={f.noticeTopic.label} error={fieldError(TOPIC)} requiredLabel={required}>
        {(control_) => (
          <Select {...control_} {...register(TOPIC)} defaultValue="">
            <option value="">{forms.common.selectPlaceholder}</option>
            {PUBLIC_NOTICE_TOPICS.map((value) => (
              <option key={value} value={value}>
                {forms.advocate.publicNoticeTopic[value]}
              </option>
            ))}
          </Select>
        )}
      </Field>

      <RadioGroup
        id={fieldId("details.notice.publication")}
        name="details.notice.publication"
        legend={f.publication.label}
        requiredLabel={required}
        error={fieldError("details.notice.publication")}
        options={PUBLICATIONS.map((value) => ({ value, label: forms.advocate.publication[value] }))}
        inputProps={register("details.notice.publication")}
      />

      <Field id={fieldId("details.notice.district")} label={f.publicNoticeDistrict.label} error={fieldError("details.notice.district")} requiredLabel={required}>
        {(control_) => <TextInput {...control_} autoComplete="off" {...register("details.notice.district")} />}
      </Field>

      <BriefFacts />
    </>
  );
}

export function AdvocateNoticeFields() {
  const { forms, fieldError } = useEnquiryForm();
  const { register, setValue } = useFormContext<EnquiryFormValues>();
  const kind = useWatched(KIND, "legal_notice");
  const f = forms.advocate.fields;
  const required = `(${forms.common.requiredMark})`;
  const kindField = register(KIND);

  return (
    <div className="flex min-w-0 flex-col gap-5">
      <BciAcknowledgedField />

      <RadioGroup
        id={fieldId(KIND)}
        name={KIND}
        legend={f.noticeKind.label}
        requiredLabel={required}
        error={fieldError(KIND) ?? fieldError("details.notice")}
        defaultValue="legal_notice"
        options={NOTICE_KINDS.map((value) => ({ value, label: forms.advocate.noticeKind[value] }))}
        inputProps={{
          ...kindField,
          onChange: (event) => {
            // The two branches use different topic lists: a topic left over from the other one is not valid here.
            (setValue as (name: string, value: unknown) => void)(TOPIC, "");
            return kindField.onChange(event);
          },
        }}
      />

      {kind === "public_notice" ? <PublicNoticeBranch key="public_notice" /> : <LegalNoticeBranch key="legal_notice" />}

      <Checkbox
        id={fieldId("details.advocateReviewAcknowledged")}
        label={forms.advocate.advocateReviewAcknowledged}
        requiredLabel={required}
        error={fieldError("details.advocateReviewAcknowledged")}
        {...register("details.advocateReviewAcknowledged")}
      />
    </div>
  );
}
