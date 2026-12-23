"use client";

import { useMemo } from "react";
import { BciAcknowledgementGate } from "@/components/compliance/bci-acknowledgement-gate";
import { AdvocateNoticeFields, advocateNoticeFieldLabel, defaultNoticeParties, NoticeParties } from "@/components/forms/advocate-notice-fields";
import { AffidavitFields, AFFIDAVIT_KINDS, affidavitFieldLabel } from "@/components/forms/affidavit-fields";
import { DraftingFields, DRAFTING_KINDS, draftingFieldLabel } from "@/components/forms/drafting-fields";
import { DraftingParties, defaultParties } from "@/components/forms/drafting-parties";
import { EBondStepper, eBondFieldLabel } from "@/components/forms/e-bond/e-bond-stepper";
import { EnquiryForm } from "@/components/forms/enquiry-form";
import { HireAdvocateFields, hireAdvocateFieldLabel } from "@/components/forms/hire-advocate-fields";
import { LegalSuggestionFields, legalSuggestionFieldLabel } from "@/components/forms/legal-suggestion-fields";
import { MeeSevaFields, meesevaFieldLabel } from "@/components/forms/meeseva-fields";
import { NotariseFields, notariseFieldLabel } from "@/components/forms/notarise-fields";
import { PanCardFields, panCardFieldLabel } from "@/components/forms/pan-card-fields";
import { getItem } from "@/data/catalogue";
import type { CatalogueItem, CatalogueKind } from "@/data/catalogue/types";
import { assertNever } from "@/lib/assert-never";
import { ADVOCATE_SERVICES, type ServiceKey } from "@/lib/domain/services/keys";
import type { ErrorsDictionary, FormsDictionary, MeeSevaDictionary, ServicesStaticDictionary } from "@/lib/i18n/types";

// ServiceForm (docs/02 A5, docs/06 6): the client island that is loaded when `#request` is near. It maps
// the service to <EnquiryForm> and that service's field group, with an exhaustive `switch`.
//
// - The three advocate services sit behind the BCI acknowledgement gate (docs/05 2.4). Once the person
//   accepts, `bciAcknowledged: true` is the form default, so the schema's `mustBeTrue` passes.
// - `?item=<catalogue id>` is read here, in the browser, never from the server's page props, so the page
//   itself stays static and cacheable. An ID that is unknown or of the wrong kind for the service is
//   ignored.
// - No server modules: dictionaries arrive as props from the page, like `EnquiryForm`.
// - Six services start with the applicant details (`applicant`, client request 2026-12): e-Bond,
//   notarise, drafting, affidavit, MeeSeva and PAN. The three advocate services do not.
// - Seven services end with `delivery` ("How do you want to get this?", client request 2026-12): the
//   six above and the advocate notice. Legal suggestion and hire an advocate do not.

export interface ServiceFormProps {
  service: ServiceKey;
  forms: FormsDictionary;
  errors: ErrorsDictionary;
  /** Gate copy and the e-Bond declaration (docs/05 2.4 and 2.5). */
  servicesStatic: Pick<ServicesStaticDictionary, "bciGate" | "eBondDeclaration">;
  /** Checklist copy for the MeeSeva form. */
  meeseva: MeeSevaDictionary["checklist"];
  /** Heading shown above the form once the BCI gate is accepted. Defaults to the common request heading. */
  revealedHeading?: string;
  /** Where "Go back" leads on the BCI gate. */
  backHref?: string;
}

const ALL_KINDS: readonly CatalogueKind[] = ["affidavit", "deed", "agreement", "nri"];
const DEFAULT_BACK_HREF = "/services";

export function isAdvocateService(service: ServiceKey): service is (typeof ADVOCATE_SERVICES)[number] {
  return (ADVOCATE_SERVICES as readonly ServiceKey[]).includes(service);
}

/** The catalogue kinds an `?item=` link may select for a service. Empty: the service has no catalogue field. */
export function itemKindsFor(service: ServiceKey): readonly CatalogueKind[] {
  switch (service) {
    case "e-bond-paper":
      return ALL_KINDS;
    case "document-drafting":
      return DRAFTING_KINDS;
    case "affidavit":
      return AFFIDAVIT_KINDS;
    case "notarise-now":
    case "meeseva-application":
    case "legal-suggestion":
    case "hire-an-advocate":
    case "advocate-notice":
    case "pan-card":
      return [];
    default:
      return assertNever(service);
  }
}

/** The catalogue item named by `?item=` in a query string, if it exists and suits the service. */
export function itemFromSearch(search: string, service: ServiceKey): CatalogueItem | undefined {
  const kinds = itemKindsFor(service);
  if (kinds.length === 0) return undefined;
  const id = new URLSearchParams(search).get("item");
  if (!id || id.length > 120) return undefined;
  const item = getItem(id);
  return item && kinds.includes(item.kind) ? item : undefined;
}

/** Initial values under `details`. The union discriminators are set so the right branch shows first. */
export function defaultDetailsFor(service: ServiceKey, item?: CatalogueItem): Record<string, unknown> {
  switch (service) {
    case "e-bond-paper":
      return {
        purchaseFor: { kind: "self" },
        stamp: {
          denomination: { kind: "preset" },
          ...(item ? { documentType: { catalogueId: item.id, label: item.title.slice(0, 80) } } : {}),
        },
      };
    case "document-drafting":
      return { parties: defaultParties(), ...(item ? { catalogueItemId: item.id } : {}) };
    case "affidavit":
      return item ? { catalogueItemId: item.id } : {};
    case "advocate-notice":
      return { bciAcknowledged: true, parties: defaultNoticeParties(), notice: { kind: "legal_notice" } };
    case "legal-suggestion":
    case "hire-an-advocate":
      return { bciAcknowledged: true };
    case "notarise-now":
    case "meeseva-application":
    case "pan-card":
      return {};
    default:
      return assertNever(service);
  }
}

function FormFor({ service, forms, errors, servicesStatic, meeseva }: ServiceFormProps) {
  // Read in the browser only: this island is never rendered on the server.
  const item = useMemo(() => (typeof window === "undefined" ? undefined : itemFromSearch(window.location.search, service)), [service]);
  const defaultDetails = useMemo(() => defaultDetailsFor(service, item), [service, item]);
  const common = { forms, errors, defaultDetails };

  switch (service) {
    case "e-bond-paper":
      return (
        <EnquiryForm service={service} stepped applicant delivery fieldLabel={eBondFieldLabel(forms)} {...common}>
          <EBondStepper declaration={servicesStatic.eBondDeclaration} />
        </EnquiryForm>
      );
    case "notarise-now":
      return (
        <EnquiryForm service={service} applicant delivery fieldLabel={notariseFieldLabel(forms)} {...common}>
          <NotariseFields />
        </EnquiryForm>
      );
    case "document-drafting":
      return (
        <EnquiryForm service={service} applicant delivery fieldLabel={draftingFieldLabel(forms)} afterFullName={<DraftingParties />} {...common}>
          <DraftingFields />
        </EnquiryForm>
      );
    case "affidavit":
      return (
        <EnquiryForm service={service} applicant delivery fieldLabel={affidavitFieldLabel(forms)} {...common}>
          <AffidavitFields />
        </EnquiryForm>
      );
    case "meeseva-application":
      return (
        <EnquiryForm service={service} applicant delivery fieldLabel={meesevaFieldLabel(forms)} {...common}>
          <MeeSevaFields checklist={meeseva} />
        </EnquiryForm>
      );
    case "legal-suggestion":
      return (
        <EnquiryForm service={service} fieldLabel={legalSuggestionFieldLabel(forms)} {...common}>
          <LegalSuggestionFields />
        </EnquiryForm>
      );
    case "hire-an-advocate":
      return (
        <EnquiryForm service={service} fieldLabel={hireAdvocateFieldLabel(forms)} {...common}>
          <HireAdvocateFields />
        </EnquiryForm>
      );
    case "advocate-notice":
      return (
        <EnquiryForm service={service} fieldLabel={advocateNoticeFieldLabel(forms)} afterFullName={<NoticeParties />} fullNameFromFirstParty delivery {...common}>
          <AdvocateNoticeFields />
        </EnquiryForm>
      );
    case "pan-card":
      return (
        <EnquiryForm service={service} applicant delivery fieldLabel={panCardFieldLabel(forms)} {...common}>
          <PanCardFields />
        </EnquiryForm>
      );
    default:
      return assertNever(service);
  }
}

export function ServiceForm(props: ServiceFormProps) {
  const { service, forms, servicesStatic, revealedHeading = forms.common.requestHeading, backHref = DEFAULT_BACK_HREF } = props;
  if (isAdvocateService(service)) {
    return (
      <BciAcknowledgementGate service={service} dict={servicesStatic.bciGate} revealedHeading={revealedHeading} backHref={backHref}>
        <FormFor {...props} />
      </BciAcknowledgementGate>
    );
  }
  return <FormFor {...props} />;
}

export default ServiceForm;
