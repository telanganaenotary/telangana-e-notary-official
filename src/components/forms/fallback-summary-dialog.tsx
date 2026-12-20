"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { buttonClasses, Button } from "@/components/ui/button";
import { fillTemplate, mailtoHref } from "@/lib/forms/helpers";
import { savePending } from "@/lib/forms/pending-summary";
import type { FormsDictionary } from "@/lib/i18n/types";

// FallbackSummaryDialog (docs/02 A5, docs/01 A6). Opened after a 503, a 429 or a network failure, so
// the person never loses what they typed: a read-only summary to copy, and a mailto: link to the
// support address with the summary in the body. A native <dialog> opened with showModal() gives the
// focus trap, Esc to close and the inert page behind it. Focus starts on the heading and returns to
// the submit button on close. The summary is also saved in sessionStorage (this tab only), so a
// reload does not lose it; EnquiryForm offers it again after a reload.

interface FallbackSummaryDialogProps {
  open: boolean;
  /** Plain text, at most 3,000 characters (docs/03 A5.4). */
  summary: string;
  /** The reference, when the server issued one (a 503). */
  reference?: string;
  /** The service key, kept with the stored summary. */
  service: string;
  supportEmail: string;
  dict: FormsDictionary["fallbackDialog"];
  onClose: () => void;
  /** Receives focus after the dialog closes. */
  returnFocusTo?: RefObject<HTMLElement | null>;
}

export function FallbackSummaryDialog({ open, summary, reference, service, supportEmail, dict, onClose, returnFocusTo }: FallbackSummaryDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const textarea = useRef<HTMLTextAreaElement>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const node = dialog.current;
    if (!node) return;
    if (open && !node.open) {
      node.showModal();
      heading.current?.focus();
      savePending({ service, summary, ...(reference ? { ref: reference } : {}) });
    } else if (!open && node.open) {
      node.close();
    }
  }, [open, service, summary, reference]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
    } catch {
      // Clipboard blocked: select the text so Ctrl+C or the system menu can copy it.
      textarea.current?.focus();
      textarea.current?.select();
    }
  }

  function handleClose() {
    setCopied(false);
    onClose();
    returnFocusTo?.current?.focus();
  }

  const subject = fillTemplate(dict.mailSubjectTemplate, { ref: reference ?? "" }).trim();

  return (
    <dialog
      ref={dialog}
      onClose={handleClose}
      aria-labelledby="fallback-dialog-heading"
      className="m-auto w-[min(40rem,calc(100%-2rem))] rounded-card border border-border-control bg-white p-5 text-text backdrop:bg-navy-950/60 md:p-6"
    >
      <h2 id="fallback-dialog-heading" ref={heading} tabIndex={-1} className="text-h2 font-semibold focus:outline-none">
        {dict.heading}
      </h2>
      <p className="mt-2">{reference ? fillTemplate(dict.body, { email: supportEmail, ref: reference }) : fillTemplate(dict.bodyNoRef, { email: supportEmail })}</p>

      <label htmlFor="fallback-summary" className="mt-4 block font-semibold">
        {dict.summaryLabel}
      </label>
      <textarea
        id="fallback-summary"
        ref={textarea}
        readOnly
        rows={10}
        value={summary}
        className="mt-1.5 block min-h-40 w-full resize-y rounded-control border border-border-control bg-surface-alt p-3 font-mono text-small"
      />

      <div className="mt-4 flex flex-wrap gap-3">
        <Button onClick={copy}>{copied ? dict.copied : dict.copy}</Button>
        <a href={mailtoHref(supportEmail, subject, summary)} className={buttonClasses("secondary")}>
          {dict.emailIt}
        </a>
        <Button variant="secondary" onClick={() => dialog.current?.close()}>
          {dict.close}
        </Button>
      </div>
      <p aria-live="polite" className="sr-only">
        {copied ? dict.copied : ""}
      </p>
    </dialog>
  );
}
