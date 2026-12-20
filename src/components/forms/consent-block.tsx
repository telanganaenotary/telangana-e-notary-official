"use client";

import Link from "next/link";
import { Fragment, type ReactNode } from "react";
import { useFormContext } from "react-hook-form";
import { useEnquiryForm } from "@/components/forms/enquiry-form-context";
import { Checkbox } from "@/components/ui/checkbox";
import { PRIVACY_POLICY_VERSION } from "@/content/en/legal/versions";
import { fieldId, type EnquiryFormValues } from "@/lib/forms/helpers";
import type { FormsDictionary } from "@/lib/i18n/types";

// ConsentBlock (docs/02 A5, docs/05 A6.2 and A6.3). In order: a collapsed "Why we ask" summary, the
// short DPDP notice (always visible, directly above the checkboxes), the required privacy checkbox
// with a link to the notice, and the optional WhatsApp checkbox, unticked. A hidden input carries the
// policy version, so a form loaded before the notice changed is refused and the person is asked to
// reload (`errors.policy.outdated`). Rendered text is exactly the dictionary text, which is what the
// server hashes into `noticeTextSha256`. The links open in a new tab so the form is not lost.

const LINK = "font-semibold text-teal-700 underline underline-offset-2 hover:text-teal-800";

function NewTabLink({ href, children, note }: { href: string; children: ReactNode; note: string }) {
  return (
    <Link href={href} target="_blank" rel="noopener noreferrer" className={LINK}>
      {children}
      <span className="sr-only"> {note}</span>
    </Link>
  );
}

function Notice({ segments, note }: { segments: FormsDictionary["consent"]["shortNotice"]; note: string }) {
  return (
    <p className="text-small text-text-secondary">
      {segments.map((segment, index) => {
        if (segment.href) {
          return (
            <NewTabLink key={index} href={segment.href} note={note}>
              {segment.text}
            </NewTabLink>
          );
        }
        return segment.strong ? <strong key={index}>{segment.text}</strong> : <Fragment key={index}>{segment.text}</Fragment>;
      })}
    </p>
  );
}

/** The required label with "Privacy Notice" turned into a link. The words are unchanged. */
function PrivacyLabel({ label, href, note }: { label: string; href: string; note: string }) {
  const phrase = "Privacy Notice";
  const at = label.indexOf(phrase);
  if (at < 0) return <>{label}</>;
  return (
    <>
      {label.slice(0, at)}
      <NewTabLink href={href} note={note}>
        {phrase}
      </NewTabLink>
      {label.slice(at + phrase.length)}
    </>
  );
}

export function ConsentBlock() {
  const { forms, fieldError } = useEnquiryForm();
  const { register } = useFormContext<EnquiryFormValues>();
  const consent = forms.consent;
  const note = consent.opensInNewTab;

  return (
    <fieldset className="flex min-w-0 flex-col gap-3">
      <legend className="mb-1 text-h2 font-semibold text-text">{consent.heading}</legend>

      <details className="rounded-control border border-border-subtle bg-surface-alt p-3">
        <summary className="min-h-11 cursor-pointer py-2 font-semibold text-text">{forms.common.whyWeAsk}</summary>
        <p className="mt-2 text-text-secondary">{consent.whyWeAskSummary}</p>
      </details>

      <Notice segments={consent.shortNotice} note={note} />

      <input type="hidden" value={PRIVACY_POLICY_VERSION} {...register("consent.policyVersion")} />
      {fieldError("consent.policyVersion") ? (
        <p role="alert" className="font-semibold text-danger">
          {fieldError("consent.policyVersion")}
        </p>
      ) : null}

      <Checkbox
        id={fieldId("consent.privacyNotice")}
        label={<PrivacyLabel label={consent.privacyLabel} href={consent.fullNoticeLink.href} note={note} />}
        requiredLabel={`(${forms.common.requiredMark})`}
        error={fieldError("consent.privacyNotice")}
        {...register("consent.privacyNotice")}
      />

      <Checkbox id={fieldId("consent.whatsappUpdates")} label={consent.whatsappLabel} {...register("consent.whatsappUpdates")} />
    </fieldset>
  );
}
