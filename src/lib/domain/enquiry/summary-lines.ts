import { getItem } from "@/data/catalogue";
import { TELANGANA_DISTRICT_LABELS, type TelanganaDistrictId } from "@/data/geo/telangana-districts";
import { INDIAN_STATE_LABELS, type IndianStateId } from "@/data/geo/indian-states";
import { getDepartment } from "@/data/meeseva/departments";
import { STAMP_CATEGORIES } from "@/data/stamp/categories";
import { DENOMINATIONS } from "@/data/stamp/denominations";
import { GENDERS, RELATIONS } from "@/data/stamp/relations";
import { assertNever } from "@/lib/assert-never";
import { formatInternational } from "@/lib/phone";
import type { CollectionMethod, EnquiryRequest, PanCardDetails } from "./schema";

// Human-readable lines for an enquiry (docs/03 A4.1 `summary`). Used by the admin email, the
// 429 and 503 summaries and the fallback dialog. Labels are English. Values are already sanitised
// by the schema. Pure TypeScript.

export interface SummaryLine {
  readonly label: string;
  readonly value: string;
}

const yesNo = (value: boolean): string => (value ? "Yes" : "No");
const lookup = <T extends { id: string; label: string }>(list: readonly T[], id: string): string =>
  list.find((entry) => entry.id === id)?.label ?? id;
const humanise = (id: string): string => {
  const text = id.replaceAll("_", " ").replaceAll("-", " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
};
/** Admin-facing delivery labels: the courier option names the extra charge so the quote includes it. */
const COLLECTION_LABELS: Readonly<Record<CollectionMethod, string>> = {
  courier_speed_post: "Doorstep delivery by India Speed Post or courier (delivery charges extra)",
  in_person_office: "Collect at the office",
  authorised_person: "Authorised representative collects",
};

/** Admin-facing PAN labels. A missing key is a type error, so every option is covered. */
const PAN_REQUEST_LABELS: Readonly<Record<PanCardDetails["requestType"], string>> = {
  new_pan: "New PAN",
  correction: "PAN correction",
};
const PAN_BUSINESS_LABELS: Readonly<Record<NonNullable<PanCardDetails["businessType"]>, string>> = {
  company: "Company",
  firm_llp: "Partnership firm or LLP",
  trust: "Trust",
  huf: "HUF",
  society_association: "Society or association",
  other: "Other",
};
const PAN_CORRECTION_LABELS: Readonly<Record<NonNullable<PanCardDetails["detailsToCorrect"]>[number], string>> = {
  name: "Name",
  dob_or_registration: "Date of birth or registration",
  fathers_name: "Father's name",
  address: "Address",
  photo_signature: "Photo or signature",
  contact_details: "Mobile or email",
};

const district = (id: string): string => TELANGANA_DISTRICT_LABELS[id as TelanganaDistrictId] ?? id;
const state = (id: string): string => INDIAN_STATE_LABELS[id as IndianStateId] ?? id;

export type Residency =
  | { readonly kind: "india"; readonly district: string }
  | { readonly kind: "abroad"; readonly country: string; readonly timeZone: string; readonly callbackWindowIst: string };

/** Location text: a Telangana district, or country and time zone for an NRI. */
export function describeLocation(residency: Residency): string {
  return residency.kind === "india"
    ? district(residency.district)
    : `${residency.country} (${residency.timeZone}), call back ${residency.callbackWindowIst} IST`;
}

function contactLines(contact: EnquiryRequest["contact"]): SummaryLine[] {
  const lines: SummaryLine[] = [
    { label: "Name", value: contact.fullName },
    { label: "Phone", value: formatInternational(contact.phone.e164) },
  ];
  if (contact.email) lines.push({ label: "Email", value: contact.email });
  lines.push(
    { label: "Location", value: describeLocation(contact.residency) },
    { label: "Preferred contact", value: humanise(contact.preferredContact) },
    { label: "Preferred language", value: contact.preferredLanguage },
  );
  return lines;
}

function catalogueTitle(id: string | undefined, custom: string | undefined): string {
  return (id ? getItem(id)?.title : undefined) ?? custom ?? "";
}

function optional(label: string, value: string | number | undefined): SummaryLine[] {
  return value === undefined || value === "" ? [] : [{ label, value: String(value) }];
}

function eBondLines(d: Extract<EnquiryRequest, { service: "e-bond-paper" }>["details"]): SummaryLine[] {
  const lines: SummaryLine[] = [];
  const buyer = d.purchaseFor;
  switch (buyer.kind) {
    case "self":
      lines.push({ label: "Purchase for", value: "Self" });
      break;
    case "another_individual":
      lines.push(
        { label: "Purchase for", value: "Another individual" },
        { label: "Whom (name)", value: buyer.whomName },
        { label: "Whom (address)", value: buyer.whomAddress },
      );
      break;
    case "organisation":
      lines.push(
        { label: "Purchase for", value: "Organisation" },
        { label: "Organisation", value: buyer.organisationName },
        { label: "Representative", value: `${buyer.representativeName}, ${buyer.representativeDesignation}` },
        { label: "Organisation address", value: buyer.organisationAddress },
      );
      break;
    default:
      return assertNever(buyer);
  }

  const a = d.applicant;
  const address = [a.address.line1, a.address.villageTown, a.address.mandal, a.address.district, state(a.address.state), a.address.pin]
    .filter(Boolean)
    .join(", ");
  lines.push(
    { label: "Gender", value: lookup(GENDERS, a.gender) },
    { label: "Relation", value: `${lookup(RELATIONS, a.relation)} ${a.relativeName}` },
    { label: "Applicant address", value: address },
  );

  const s = d.stamp;
  const den = s.denomination;
  switch (den.kind) {
    case "preset": {
      const preset = DENOMINATIONS.find((entry) => entry.id === den.id);
      lines.push({ label: "Denomination", value: preset ? `Rs. ${preset.faceValueInr}` : den.id });
      break;
    }
    case "other":
      lines.push({ label: "Denomination", value: `Other: Rs. ${den.amountInr}` });
      break;
    case "help_me_decide":
      lines.push({ label: "Denomination", value: "Help me decide" });
      break;
    default:
      return assertNever(den);
  }
  lines.push(
    { label: "Stamp category", value: lookup(STAMP_CATEGORIES, s.category) },
    { label: "Quantity", value: String(s.quantity) },
    { label: "Document type", value: s.documentType.label },
    { label: "Purpose", value: s.purpose },
    { label: "Place of use", value: `${s.placeOfUse.district}, ${state(s.placeOfUse.state)}` },
    { label: "Delivery", value: COLLECTION_LABELS[d.collection] },
    { label: "Declaration accepted", value: yesNo(d.declarationAccepted) },
  );
  return lines;
}

/** Service-specific lines. Exhaustive over the 9 services. */
function detailLines(request: EnquiryRequest): SummaryLine[] {
  switch (request.service) {
    case "e-bond-paper":
      return eBondLines(request.details);
    case "notarise-now": {
      const d = request.details;
      return [
        { label: "Document kind", value: humanise(d.documentKind) },
        { label: "Document status", value: humanise(d.documentStatus) },
        { label: "Signatories", value: String(d.signatories) },
        ...optional("Preferred date", d.preferredDate),
        ...optional("Preferred slot", d.preferredSlot),
        ...optional("Notes", d.notes),
      ];
    }
    case "document-drafting": {
      const d = request.details;
      const needs = [
        d.needs.stampPaper && "stamp paper",
        d.needs.notarisation && "notarisation",
        d.needs.registrationGuidance && "registration guidance",
      ].filter(Boolean);
      return [
        { label: "Document", value: catalogueTitle(d.catalogueItemId, d.customTitle) },
        { label: "Parties", value: String(d.partiesCount) },
        { label: "Immovable property", value: yesNo(d.involvesImmovableProperty) },
        ...optional("Property district", d.propertyDistrict),
        { label: "Brief facts", value: d.briefFacts },
        { label: "Also needs", value: needs.length > 0 ? needs.join(", ") : "None" },
      ];
    }
    case "affidavit": {
      const d = request.details;
      return [
        { label: "Affidavit", value: catalogueTitle(d.catalogueItemId, d.customTitle) },
        { label: "Receiving authority", value: d.receivingAuthority },
        { label: "Purpose", value: d.purpose },
        { label: "Deponent is the applicant", value: yesNo(d.deponentIsApplicant) },
        { label: "Execution place", value: humanise(d.executionPlace) },
        { label: "Needs stamp paper", value: yesNo(d.needStampPaper) },
      ];
    }
    case "meeseva-application": {
      const d = request.details;
      const department = getDepartment(d.departmentId);
      const service = department?.services.find((s) => s.id === d.serviceId);
      const labelOf = (id: string) => service?.checklist.find((item) => item.id === id)?.label ?? id;
      const answers = Object.entries(d.checklist).map(
        ([id, answer]) => `${labelOf(id)}: ${answer === "have" ? "I have it" : "Need help"}`,
      );
      return [
        { label: "Department", value: department?.title ?? d.departmentId },
        { label: "Service", value: service?.title ?? d.serviceId },
        { label: "Checklist", value: answers.join("; ") },
        { label: "Preferred visit", value: humanise(d.preferredVisit) },
        ...optional("Notes", d.notes),
      ];
    }
    case "legal-suggestion": {
      const d = request.details;
      return [
        { label: "BCI acknowledged", value: yesNo(d.bciAcknowledged) },
        { label: "Issue area", value: humanise(d.issueArea) },
        { label: "Brief facts", value: d.briefFacts },
        { label: "Urgency", value: humanise(d.urgency) },
        ...optional("Deadline", d.deadlineDate),
        { label: "Consultation mode", value: humanise(d.consultationMode) },
      ];
    }
    case "hire-an-advocate": {
      const d = request.details;
      return [
        { label: "BCI acknowledged", value: yesNo(d.bciAcknowledged) },
        { label: "Practice area", value: humanise(d.practiceArea) },
        { label: "Matter stage", value: humanise(d.matterStage) },
        { label: "Forum", value: humanise(d.forum) },
        ...optional("Court location", d.courtLocation),
        ...optional("Case number", d.caseNumber),
        { label: "Brief facts", value: d.briefFacts },
        { label: "Consultation mode", value: humanise(d.consultationMode) },
        { label: "Languages", value: d.languages.join(", ") },
      ];
    }
    case "advocate-notice": {
      const d = request.details;
      const notice = d.notice;
      const common: SummaryLine[] = [
        { label: "BCI acknowledged", value: yesNo(d.bciAcknowledged) },
        { label: "Advocate review acknowledged", value: yesNo(d.advocateReviewAcknowledged) },
      ];
      if (notice.kind === "legal_notice") {
        return [
          ...common,
          { label: "Notice type", value: "Legal notice" },
          { label: "Topic", value: humanise(notice.topic) },
          { label: "Recipient type", value: humanise(notice.recipientType) },
          { label: "Recipient city", value: notice.recipientCity },
          ...optional("Event date", notice.eventDate),
          ...optional("Bank return memo date", notice.bankReturnMemoDate),
          ...optional("Amount", notice.amountInr === undefined ? undefined : `Rs. ${notice.amountInr}`),
          { label: "Brief facts", value: notice.briefFacts },
        ];
      }
      return [
        ...common,
        { label: "Notice type", value: "Public notice" },
        { label: "Topic", value: humanise(notice.topic) },
        { label: "Publication", value: humanise(notice.publication) },
        { label: "District", value: notice.district },
        { label: "Brief facts", value: notice.briefFacts },
      ];
    }
    case "pan-card": {
      const d = request.details;
      return [
        { label: "PAN request", value: PAN_REQUEST_LABELS[d.requestType] },
        { label: "Applicant", value: d.applicantType === "business" ? "Business" : "Individual" },
        ...optional("Business type", d.businessType === undefined ? undefined : PAN_BUSINESS_LABELS[d.businessType]),
        ...optional("Details to correct", d.detailsToCorrect?.map((field) => PAN_CORRECTION_LABELS[field]).join(", ")),
        ...optional("Notes", d.notes),
      ];
    }
    default:
      return assertNever(request);
  }
}

/** The lines for a parsed request: contact block, then the service details. */
export function buildSummaryLines(request: EnquiryRequest): readonly SummaryLine[] {
  return [...contactLines(request.contact), ...detailLines(request)];
}
