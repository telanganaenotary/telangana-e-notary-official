import { getItem } from "@/data/catalogue";
import { TELANGANA_DISTRICT_LABELS, type TelanganaDistrictId } from "@/data/geo/telangana-districts";
import { INDIAN_STATE_LABELS, type IndianStateId } from "@/data/geo/indian-states";
import { getDepartment } from "@/data/meeseva/departments";
import { STAMP_CATEGORIES } from "@/data/stamp/categories";
import { DENOMINATIONS } from "@/data/stamp/denominations";
import { GENDERS, RELATIONS } from "@/data/stamp/relations";
import { assertNever } from "@/lib/assert-never";
import { formatInternational } from "@/lib/phone";
import type { AnyEnquiryRequest, Applicant, CorporateDeskDetails, DeliveryMethod, DraftingParty, EnquiryRequest, PanCardDetails } from "./schema";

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
/** Admin-facing delivery labels: the doorstep option names the extra charge so the quote includes it. */
const DELIVERY_LABELS: Readonly<Record<DeliveryMethod, string>> = {
  soft_copy_and_doorstep: "Soft copy + doorstep delivery by India Post (delivery charges extra)",
  soft_copy_only: "Soft copy only",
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

/** Admin-facing Corporate Legal Desk labels. A missing key is a type error, so every option is covered. */
const CORPORATE_ROLE_LABELS: Readonly<Record<CorporateDeskDetails["roleDepartment"], string>> = {
  founder_director: "Founder / Director",
  legal_compliance: "Legal / Compliance",
  procurement_sales: "Procurement / Sales",
  admin_operations: "Admin / Operations",
  hr_people_ops: "HR / People Ops",
  finance: "Finance",
  other: "Other",
};
const CORPORATE_REQUIREMENT_LABELS: Readonly<Record<CorporateDeskDetails["requirementCategory"], string>> = {
  tenders_gem_psu: "Government Tenders, GeM & PSU Paperwork",
  leases_operations: "Commercial Leases & Operations",
  b2b_contracts_stamping: "B2B Contracts & Stamping",
  external_legal_notices: "External Legal Notices",
  hr_high_stakes: "HR High-Stakes Exceptions",
  other_corporate: "Other Corporate Documentation",
};

const district = (id: string): string => TELANGANA_DISTRICT_LABELS[id as TelanganaDistrictId] ?? id;
const state = (id: string): string => INDIAN_STATE_LABELS[id as IndianStateId] ?? id;
/** "First party", "Second party", then "Party 3" onwards (document drafting, advocate notice). */
const partyLabel = (index: number): string => (index === 0 ? "First party" : index === 1 ? "Second party" : `Party ${index + 1}`);

/** Applicant details asked first on six services: relation and relative, gender, address on one line. */
function applicantLines(a: Applicant): SummaryLine[] {
  return [
    { label: "Relation", value: `${lookup(RELATIONS, a.relation)} ${a.relativeName}` },
    { label: "Gender", value: lookup(GENDERS, a.gender) },
    { label: "Applicant address", value: a.address.replace(/\s*\n\s*/g, ", ") },
  ];
}

/** The party count, then one line per party: name, relation and relative, age, address. */
function partyLines(parties: readonly DraftingParty[]): SummaryLine[] {
  return [
    { label: "Parties", value: String(parties.length) },
    ...parties.map((party, index) => ({
      label: partyLabel(index),
      value: `${party.fullName}, ${lookup(RELATIONS, party.relation)} ${party.relativeName}, age ${party.age}, ${party.address.replace(/\s*\n\s*/g, ", ")}`,
    })),
  ];
}

export type Residency =
  | { readonly kind: "india"; readonly district: string }
  | { readonly kind: "abroad"; readonly country: string; readonly timeZone: string; readonly callbackWindowIst: string };

/** Location text: a Telangana district, or country and time zone for an NRI. */
export function describeLocation(residency: Residency): string {
  return residency.kind === "india"
    ? district(residency.district)
    : `${residency.country} (${residency.timeZone}), call back ${residency.callbackWindowIst} IST`;
}

function contactLines(contact: AnyEnquiryRequest["contact"]): SummaryLine[] {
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
    ...optional("Document type", s.documentType?.label),
    ...optional("Purpose", s.purpose),
    { label: "Place of use", value: `${s.placeOfUse.district}, ${state(s.placeOfUse.state)}` },
    { label: "Declaration accepted", value: yesNo(d.declarationAccepted) },
  );
  return lines;
}

/** Service-specific lines. Exhaustive over the 9 services. */
function detailLines(request: AnyEnquiryRequest): SummaryLine[] {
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
    case "corporate-desk": {
      const d = request.details;
      return [
        { label: "Company", value: d.companyName },
        { label: "Role / department", value: CORPORATE_ROLE_LABELS[d.roleDepartment] },
        { label: "Requirement category", value: CORPORATE_REQUIREMENT_LABELS[d.requirementCategory] },
        ...optional("City", d.city),
        { label: "Requirement", value: d.requirement },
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
        ...partyLines(d.parties),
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
        { label: "Purpose", value: d.purpose },
        { label: "Deponent is the applicant", value: yesNo(d.deponentIsApplicant) },
        { label: "Execution place", value: humanise(d.executionPlace) },
        { label: "Affidavit denomination", value: `Rs. ${DENOMINATIONS.find((entry) => entry.id === d.denomination)?.faceValueInr ?? d.denomination}` },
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
        ...optional("FSC number", d.fscNumber),
        ...optional("Notes", d.notes),
      ];
    }
    case "corporate-desk": {
      const d = request.details;
      return [
        { label: "Company", value: d.companyName },
        { label: "Role / department", value: CORPORATE_ROLE_LABELS[d.roleDepartment] },
        { label: "Requirement category", value: CORPORATE_REQUIREMENT_LABELS[d.requirementCategory] },
        ...optional("City", d.city),
        { label: "Requirement", value: d.requirement },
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
        ...partyLines(d.parties),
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
    case "corporate-desk": {
      const d = request.details;
      return [
        { label: "Company", value: d.companyName },
        { label: "Role / department", value: CORPORATE_ROLE_LABELS[d.roleDepartment] },
        { label: "Requirement category", value: CORPORATE_REQUIREMENT_LABELS[d.requirementCategory] },
        ...optional("City", d.city),
        { label: "Requirement", value: d.requirement },
      ];
    }
    default:
      return assertNever(request);
  }
}

/** The lines for a parsed request: contact block, then the service details, then the delivery choice. */
export function buildSummaryLines(request: AnyEnquiryRequest): readonly SummaryLine[] {
  // The applicant details come straight after the contact block, before the service details.
  const applicant = "applicant" in request.details ? applicantLines(request.details.applicant) : [];
  // The delivery choice is the last question on seven services, so it is the last line too.
  const delivery = "delivery" in request.details ? [{ label: "Delivery", value: DELIVERY_LABELS[request.details.delivery] }] : [];
  return [...contactLines(request.contact), ...applicant, ...detailLines(request), ...delivery];
}
