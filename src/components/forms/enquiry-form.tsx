"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Fragment, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type FormEvent, type ReactNode } from "react";
import { FormProvider, useForm, type FieldErrors, type Resolver } from "react-hook-form";
import { ApplicantFields, applicantFieldLabels } from "@/components/forms/applicant-fields";
import { ConsentBlock } from "@/components/forms/consent-block";
import { ContactFields, CONTACT_DEFAULTS } from "@/components/forms/contact-fields";
import { DeliveryField, deliveryFieldLabels } from "@/components/forms/delivery-field";
import { EnquiryFormContext } from "@/components/forms/enquiry-form-context";
import { ErrorSummary, type ErrorSummaryItem } from "@/components/forms/error-summary";
import { FallbackSummaryDialog } from "@/components/forms/fallback-summary-dialog";
import { HoneypotField, HONEYPOT_NAME } from "@/components/forms/honeypot-field";
import { SubmitStatus, type SubmitState } from "@/components/forms/submit-status";
import { TurnstileField, type TurnstileHandle } from "@/components/forms/turnstile-field";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { PRIVACY_POLICY_VERSION } from "@/content/en/legal/versions";
import { SITE } from "@/data/site";
import { track } from "@/lib/analytics/track";
import { AnyEnquiryRequest, type EnquiryServiceKey } from "@/lib/domain/enquiry/schema";
import { SERVICE_KEYS, type ServiceKey } from "@/lib/domain/services/keys";
import { buildSummaryLines } from "@/lib/domain/enquiry/summary-lines";
import { toSummary } from "@/lib/domain/enquiry/summary";
import { dropEmpty, errorText, fieldId, fillTemplate, utmFromSearch, type EnquiryFormValues } from "@/lib/forms/helpers";
import { clearPending, getPendingServerSnapshot, getPendingSnapshot, parsePending, subscribePending } from "@/lib/forms/pending-summary";
import { submitEnquiry, type EnquiryPayload, type SubmitResult } from "@/lib/forms/submit-enquiry";
import type { ErrorsDictionary, FormsDictionary } from "@/lib/i18n/types";

// EnquiryForm (docs/02 A5 and A6, docs/03 A5, docs/04 A4). The shell every service form uses.
//
// It owns: react-hook-form with the service's member of the AnyEnquiryRequest union as the resolver, the
// contact and consent blocks, the honeypot, Turnstile, the submission meta (idempotencyKey, elapsedMs,
// sourcePath, UTM), the error summary, the request itself, the success view, the fallback dialog and
// the enquiry_* analytics events. The service-specific fields are `children`: they register under
// `details.*` with `useFormContext<EnquiryFormValues>()` and read copy and errors from `useEnquiryForm()`.
//
// Contract for field groups (Batch 3):
// - Paths are the Zod paths, ids are `fieldId(path)`, error text is `fieldError(path)`.
// - The form uses `shouldUnregister: true`: a field that is not mounted is not sent. That is what drops
//   the stale branch of a discriminated union (purchaseFor, notice kind). A stepper must therefore keep
//   every step mounted and hide inactive steps with the `hidden` attribute, never unmount them.
// - Blank values (empty string, NaN) are removed before validation, so an optional field left empty is
//   absent and a required one reads "This field is required".
// - Defaults for `details.*` go in `defaultDetails`.

export { useEnquiryForm } from "@/components/forms/enquiry-form-context";
export { fieldId, type EnquiryFormValues } from "@/lib/forms/helpers";

interface EnquiryFormProps {
  service: EnquiryServiceKey;
  forms: FormsDictionary;
  errors: ErrorsDictionary;
  /** The service-specific field groups. */
  children?: ReactNode;
  /** Initial values under `details`, for example `{ catalogueItemId }` from `?item=`. */
  defaultDetails?: Record<string, unknown>;
  /** Visible name for an error-summary entry, by field path. Contact fields are handled already. */
  fieldLabel?: (path: string) => string | undefined;
  /** Anchor id of the form section. The "Request this document" link ends in `#request`. */
  id?: string;
  /**
   * A stepper (e-Bond) owns the order: `children` come first and the contact, consent and submit block
   * follows, hidden until the stepper reaches its last step (`setShellHidden` from `useEnquiryForm()`).
   */
  stepped?: boolean;
  /** Service fields placed straight after the contact full name, inside the contact block. */
  afterFullName?: ReactNode;
  /**
   * The form has no full name field: `contact.fullName` is the first party's name
   * (`details.parties.0.fullName`), and `afterFullName` sits where the name would be (advocate notice).
   */
  fullNameFromFirstParty?: boolean;
  /**
   * The request starts with the applicant details (ApplicantFields: full name, relation, gender,
   * address), and the contact block leaves its name field out. A non-stepped form renders the block
   * first, then `afterFullName`; a stepped form (e-Bond) renders it in its own first step.
   */
  applicant?: boolean;
  /**
   * End the request with "How do you want to get this?" (DeliveryField, `details.delivery`), placed
   * after every other field and before consent. A stepped form shows it in its last step.
   */
  delivery?: boolean;
  /** The work email is required (Corporate Legal Desk). */
  emailRequired?: boolean;
}

/** The first party's name, if the details carry one. */
function firstPartyName(details: unknown): string | undefined {
  if (typeof details !== "object" || details === null || !("parties" in details) || !Array.isArray(details.parties)) return undefined;
  const first: unknown = details.parties[0];
  if (typeof first !== "object" || first === null || !("fullName" in first)) return undefined;
  return typeof first.fullName === "string" ? first.fullName : undefined;
}

/** The GA4 enquiry events list the 9 core services only. The Corporate Legal Desk form sends none of them. */
const isCoreService = (service: EnquiryServiceKey): service is ServiceKey => (SERVICE_KEYS as readonly string[]).includes(service);

function memberFor(service: EnquiryServiceKey) {
  const member = AnyEnquiryRequest.options.find((option) => option.shape.service.value === service);
  if (!member) throw new Error(`No enquiry schema for service ${service}`);
  return member;
}

type FormPath = `contact.${string}` | `consent.${string}` | `details.${string}`;
const isFormPath = (path: string): path is FormPath => /^(contact|consent|details)\./.test(path);

const SOURCE_PATH = /^\/[a-z0-9/-]*$/;

/** Every leaf error as `[path, message]`, in the order the resolver reported them. */
function collectErrors(errors: FieldErrors, prefix = ""): [string, string][] {
  const out: [string, string][] = [];
  for (const [key, entry] of Object.entries(errors)) {
    if (typeof entry !== "object" || entry === null) continue;
    const path = prefix ? `${prefix}.${key}` : key;
    if ("message" in entry && typeof entry.message === "string") out.push([path, entry.message]);
    else out.push(...collectErrors(entry as FieldErrors, path));
  }
  return out;
}

const COUNT_OF_MINUTES = (seconds: number): number => Math.max(1, Math.ceil(seconds / 60));

export function EnquiryForm({ service, forms, errors, children, defaultDetails, fieldLabel, id = "request", stepped = false, afterFullName, fullNameFromFirstParty = false, applicant = false, delivery = false, emailRequired = false }: EnquiryFormProps) {
  const member = useMemo(() => memberFor(service), [service]);
  const [shellHidden, setShellHidden] = useState(stepped);
  /** Bumped by "new request" so a stepper starts again at its first step. */
  const [epoch, setEpoch] = useState(0);

  const formRef = useRef<HTMLFormElement>(null);
  const summaryRef = useRef<HTMLDivElement>(null);
  const turnstile = useRef<TurnstileHandle>(null);
  const token = useRef<string | null>(null);
  const idempotencyKey = useRef<string | null>(null);
  const startedAt = useRef(0);
  const startedTracked = useRef(false);
  const returnFocus = useRef<HTMLElement | null>(null);

  const [status, setStatus] = useState<SubmitState>({ kind: "idle" });
  const [summary, setSummary] = useState<{ items: readonly ErrorSummaryItem[]; tick: number }>({ items: [], tick: 0 });
  const [dialog, setDialog] = useState<{ open: boolean; summary: string; reference?: string }>({ open: false, summary: "" });

  const pendingRaw = useSyncExternalStore(subscribePending, getPendingSnapshot, getPendingServerSnapshot);
  const restored = useMemo(() => parsePending(pendingRaw), [pendingRaw]);

  useEffect(() => {
    startedAt.current = Date.now();
  }, []);

  const getKey = useCallback((): string => {
    idempotencyKey.current ??= globalThis.crypto.randomUUID();
    return idempotencyKey.current;
  }, []);

  /** The submission meta, read at validation time so it is always current. */
  const buildMeta = useCallback((): EnquiryPayload["meta"] & Record<string, unknown> => {
    const honeypot = formRef.current?.elements.namedItem(HONEYPOT_NAME);
    const path = window.location.pathname;
    return {
      idempotencyKey: getKey(),
      ...(token.current ? { turnstileToken: token.current } : {}),
      hp: honeypot instanceof HTMLInputElement ? honeypot.value : "",
      elapsedMs: Math.max(0, Date.now() - startedAt.current),
      sourcePath: SOURCE_PATH.test(path) ? path : "/",
      ...(() => {
        const utm = utmFromSearch(window.location.search);
        return utm ? { utm } : {};
      })(),
    };
  }, [getKey]);

  /** What is validated and sent: the typed values without blanks, plus `service` and `meta`. */
  const buildPayload = useCallback(
    (values: Partial<EnquiryFormValues>): EnquiryPayload => {
      const { service: _ignored, meta: _meta, ...rest } = values;
      void _ignored;
      void _meta;
      const cleaned = dropEmpty(rest) ?? {};
      if (fullNameFromFirstParty) {
        // The name the admin and the acknowledgement use is the first party's. When it is blank the
        // party field reports the error, so the hidden contact name is left out of the summary below.
        const name = firstPartyName(cleaned.details);
        cleaned.contact = { ...cleaned.contact, ...(name ? { fullName: name } : {}) };
      }
      return { ...cleaned, service, meta: buildMeta() };
    },
    [buildMeta, service, fullNameFromFirstParty],
  );

  // The schema is the authority. The cast is on our own resolver type: react-hook-form's generics
  // cannot express "the input type of whichever union member this service is".
  const resolver = useMemo<Resolver<EnquiryFormValues>>(() => {
    const inner = zodResolver(member) as unknown as Resolver<Record<string, unknown>>;
    return (values, context, options) =>
      inner(buildPayload(values), context, options as never) as ReturnType<Resolver<EnquiryFormValues>>;
  }, [member, buildPayload]);

  const methods = useForm<EnquiryFormValues>({
    resolver,
    shouldUnregister: true,
    shouldFocusError: false, // focus goes to the error summary instead
    defaultValues: {
      contact: CONTACT_DEFAULTS,
      consent: { privacyNotice: false, whatsappUpdates: false, policyVersion: PRIVACY_POLICY_VERSION },
      details: defaultDetails ?? {},
    },
  });
  const { handleSubmit, setError, reset, getValues } = methods;

  // After a failed submit, the summary exists in the DOM and takes focus. `tick` re-focuses it when
  // the same errors come back.
  useEffect(() => {
    if (summary.tick > 0) summaryRef.current?.focus();
  }, [summary.tick]);

  const labelFor = useCallback(
    (path: string): string | undefined => {
      const contact = forms.contact.fields;
      const known: Record<string, string> = {
        "contact.fullName": contact.fullName.label,
        "contact.phone.national": contact.phone.label,
        "contact.phone": contact.phone.label,
        "contact.email": contact.email.label,
        "contact.preferredContact": contact.preferredContact.label,
        "contact.preferredLanguage": contact.preferredLanguage.label,
        "contact.residency.kind": contact.residencyKind.label,
        "contact.residency.district": contact.district.label,
        "contact.residency.country": contact.country.label,
        "contact.residency.timeZone": contact.timeZone.label,
        "contact.residency.callbackWindowIst": contact.callbackWindow.label,
        ...(applicant ? applicantFieldLabels(forms) : {}),
        ...(delivery ? deliveryFieldLabels(forms) : {}),
      };
      return known[path] ?? fieldLabel?.(path);
    },
    [forms, fieldLabel, applicant, delivery],
  );

  function toItems(entries: readonly (readonly [string, string])[]): ErrorSummaryItem[] {
    // Without a name field, a name error is already shown on the first party's name.
    const shown = fullNameFromFirstParty ? entries.filter(([path]) => path !== "contact.fullName") : entries;
    return shown.map(([path, key]) => {
      if (path === "meta.turnstileToken") return { id: "meta-turnstileToken", message: forms.turnstile.pending };
      if (path.startsWith("meta.") || path === "service" || path === "_form") {
        return { id: id, message: errorText(errors, path === "meta.hp" ? "errors.submission.invalid" : key) };
      }
      const label = labelFor(path);
      return { id: fieldId(path), ...(label ? { label } : {}), message: errorText(errors, key) };
    });
  }

  function showSummary(items: readonly ErrorSummaryItem[]) {
    setSummary((previous) => ({ items, tick: previous.tick + 1 }));
  }

  function openFallback(text: string, reference?: string) {
    setDialog({ open: true, summary: text, ...(reference ? { reference } : {}) });
  }

  /** The summary built in the browser, for a failure where the server sent none. */
  function clientSummary(payload: EnquiryPayload): string {
    const parsed = member.safeParse(payload);
    return parsed.success ? toSummary({ summary: buildSummaryLines(parsed.data) }) : "";
  }

  function newToken() {
    token.current = null;
    turnstile.current?.reset(); // a token is single use; ask for a fresh one after every attempt
  }

  function fail(state: "not_delivered" | "throttled" | "forbidden" | "invalid" | "network", message: string) {
    if (isCoreService(service)) track("enquiry_failed", { service, state });
    setStatus({ kind: "failure", message });
  }

  function handleResult(result: SubmitResult, payload: EnquiryPayload) {
    switch (result.state) {
      case "accepted":
      case "duplicate": {
        clearPending();
        if (isCoreService(service)) track("enquiry_submitted", { service });
        setSummary({ items: [], tick: 0 });
        setStatus({ kind: "success", ref: result.ref, duplicate: result.state === "duplicate" });
        newToken();
        return;
      }
      case "invalid": {
        const entries: [string, string][] = [];
        for (const [path, keys] of Object.entries(result.fieldErrors)) {
          const key = keys[0] ?? "errors.field.invalid";
          entries.push([path, key]);
          if (isFormPath(path)) setError(path, { type: "server", message: key });
        }
        showSummary(toItems(entries));
        fail("invalid", forms.failure.invalid);
        break;
      }
      case "forbidden":
        fail("forbidden", forms.failure.turnstile);
        break;
      case "throttled":
        fail("throttled", fillTemplate(forms.failure.throttledTemplate, { minutes: COUNT_OF_MINUTES(result.retryAfterS) }));
        openFallback(result.summary || clientSummary(payload));
        break;
      case "not_delivered":
        fail("not_delivered", forms.fallbackDialog.heading);
        openFallback(result.summary || clientSummary(payload), result.ref);
        break;
      case "network":
        fail("network", forms.failure.network);
        openFallback(clientSummary(payload));
        break;
    }
    newToken();
  }

  async function onValid() {
    if (status.kind === "submitting") return;
    const payload = buildPayload(getValues());
    setSummary({ items: [], tick: 0 });
    setStatus({ kind: "submitting" });
    const result = await submitEnquiry(payload);
    handleResult(result, payload);
  }

  function onInvalid(fieldErrors: FieldErrors<EnquiryFormValues>) {
    showSummary(toItems(collectErrors(fieldErrors)));
    setStatus({ kind: "idle" });
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    if (isCoreService(service)) track("enquiry_submit_attempted", { service });
    const submitter = event.nativeEvent instanceof SubmitEvent ? event.nativeEvent.submitter : null;
    returnFocus.current = submitter instanceof HTMLElement ? submitter : null;
    return handleSubmit(onValid, onInvalid)(event);
  }

  function startNewRequest() {
    idempotencyKey.current = null;
    startedAt.current = Date.now();
    reset();
    setShellHidden(stepped);
    setEpoch((previous) => previous + 1);
    newToken();
    setStatus({ kind: "idle" });
    setSummary({ items: [], tick: 0 });
    formRef.current?.scrollIntoView({ block: "start" });
  }

  /** The delivery choice (if any), consent, honeypot, Turnstile, the data warning and the submit button: always the end of the form. */
  const tail = (
    <>
      {delivery ? <DeliveryField /> : null}
      <ConsentBlock />
      <HoneypotField label={forms.honeypot.label} />
      <p className="text-small text-text-secondary">{forms.common.sensitiveDataWarning}</p>
      <TurnstileField
        ref={turnstile}
        service={service}
        dict={forms.turnstile}
        onToken={(value) => {
          token.current = value;
        }}
      />
      <div>
        <Button type="submit" loading={status.kind === "submitting"}>
          {status.kind === "submitting" ? forms.common.submitting : forms.common.submit}
        </Button>
      </div>
    </>
  );

  const success = status.kind === "success";
  const showRestored = restored !== null && restored.service === service && !dialog.open && !success;

  return (
    <EnquiryFormContext.Provider
      value={{ service, forms, errors, submitting: status.kind === "submitting", ...(stepped ? { setShellHidden } : {}) }}
    >
      <FormProvider {...methods}>
        <section id={id} className="scroll-mt-24">
          {showRestored ? (
            <Alert tone="notice" className="mb-4">
              <p>{forms.fallbackDialog.restoredNote}</p>
              <Button variant="secondary" className="mt-3" onClick={() => openFallback(restored.summary, restored.ref)}>
                {forms.fallbackDialog.restoredShow}
              </Button>
            </Alert>
          ) : null}

          <form
            ref={formRef}
            noValidate
            hidden={success}
            onSubmit={onSubmit}
            onFocusCapture={() => {
              if (startedTracked.current) return;
              startedTracked.current = true;
              if (isCoreService(service)) track("enquiry_started", { service });
            }}
            className="relative flex flex-col gap-8"
          >
            <ErrorSummary ref={summaryRef} heading={forms.common.errorSummaryHeading} items={summary.items} />
            {stepped ? (
              <>
                <Fragment key={epoch}>{children}</Fragment>
                <div hidden={shellHidden} className="flex flex-col gap-8">
                  <ContactFields hideFullName={applicant} />
                  {tail}
                </div>
              </>
            ) : (
              <>
                {applicant ? (
                  <>
                    <ApplicantFields />
                    {afterFullName}
                    <ContactFields hideFullName />
                  </>
                ) : (
                  <ContactFields afterFullName={afterFullName} hideFullName={fullNameFromFirstParty} emailRequired={emailRequired} />
                )}
                {children}
                {tail}
              </>
            )}
          </form>

          <SubmitStatus state={status} dict={forms} onNewRequest={startNewRequest} />

          <FallbackSummaryDialog
            open={dialog.open}
            summary={dialog.summary}
            {...(dialog.reference ? { reference: dialog.reference } : {})}
            service={service}
            supportEmail={SITE.email.support}
            dict={forms.fallbackDialog}
            returnFocusTo={returnFocus}
            onClose={() => setDialog((previous) => ({ ...previous, open: false }))}
          />
        </section>
      </FormProvider>
    </EnquiryFormContext.Provider>
  );
}
