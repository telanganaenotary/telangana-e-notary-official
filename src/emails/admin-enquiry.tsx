import { Text } from "@react-email/components";
import { describeLocation, type SummaryLine } from "@/lib/domain/enquiry/summary-lines";
import type { EnquiryRecord } from "@/lib/domain/enquiry/record";
import { toEmailSubject } from "@/lib/domain/enquiry/sanitize";
import { enquiryServiceLabel } from "@/lib/domain/enquiry/service-label";
import type { AdminEnquiryEmailData } from "@/lib/ports/notification-gateway";
import { EMAIL_STYLES, EmailLayout, renderParts, type RenderedEmail } from "./shared/email-layout";

// Admin alert (docs/04 A7). The body has the reference, the IST time, the service, a contact block,
// every summary line, the consent proof, the customer's WhatsApp opt-in and the Turnstile state.
// It has NO delivery status: this email is sent in parallel with the admin WhatsApp alert, so it
// cannot know that result (docs/04 A7).
//
// Customer text is rendered only as React text children (escaped) and is never turned into a link.

export const ADMIN_FOOTER = "Internal record. Contains personal data. Do not forward. Delete per the retention schedule.";

const IST_FORMAT = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

/** `18 Dec 2026, 10:30 IST`. Falls back to the raw value when it is not a date. */
export function formatIst(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? iso : `${IST_FORMAT.format(date)} IST`;
}

/** `[ref] New {service} request · {district or country}`. No customer name: subjects show on lock screens. */
export function adminEnquirySubject(record: EnquiryRecord): string {
  const { residency } = record.customer;
  const place = residency.kind === "india" ? describeLocation(residency) : residency.country;
  return toEmailSubject(`[${record.ref}] New ${enquiryServiceLabel(record.service)} request \u00B7 ${place}`);
}

/**
 * `buildSummaryLines` starts with the contact lines (Name, Phone in international format, optional
 * Email, Location, Preferred contact, Preferred language). They form the contact block, so the
 * wording matches the summary exactly. The rest are the request details. Together they are every
 * summary line, once. tests/unit/emails.test.tsx checks that none is lost for all 9 services.
 */
const contactLineCount = (record: EnquiryRecord): number => (record.customer.email ? 6 : 5);

export function contactLines(record: EnquiryRecord): readonly SummaryLine[] {
  return record.summary.slice(0, contactLineCount(record));
}

export function detailLines(record: EnquiryRecord): readonly SummaryLine[] {
  return record.summary.slice(contactLineCount(record));
}

const yesNo = (value: boolean): string => (value ? "Yes" : "No");

function Line({ label, value }: { label: string; value: string }) {
  return <Text style={{ ...EMAIL_STYLES.text, margin: "0 0 4px", whiteSpace: "pre-wrap" }}>{`${label}: ${value}`}</Text>;
}

function Heading({ children }: { children: string }) {
  return <Text style={EMAIL_STYLES.heading}>{children}</Text>;
}

export default function AdminEnquiryEmail({ record }: AdminEnquiryEmailData) {
  const { consent } = record;
  return (
    <EmailLayout
      preview={`New ${enquiryServiceLabel(record.service)} request ${record.ref}`}
      footer={<Text style={EMAIL_STYLES.footerText}>{ADMIN_FOOTER}</Text>}
    >
      <Heading>New request</Heading>
      <Line label="Reference" value={record.ref} />
      <Line label="Submitted" value={formatIst(record.submittedAt)} />
      <Line label="Service" value={enquiryServiceLabel(record.service)} />

      <Heading>Contact</Heading>
      {contactLines(record).map((line) => (
        <Line key={line.label} label={line.label} value={line.value} />
      ))}

      <Heading>Request details</Heading>
      {detailLines(record).map((line, index) => (
        <Line key={`${index}-${line.label}`} label={line.label} value={line.value} />
      ))}

      <Heading>Consent proof</Heading>
      <Line label="Consent given" value={formatIst(consent.timestamp)} />
      <Line label="Policy version" value={consent.policyVersion} />
      <Line label="Notice SHA-256" value={consent.noticeTextSha256} />
      <Line label="BCI acknowledgement" value={yesNo(consent.bciAcknowledged)} />

      <Heading>Channels</Heading>
      <Line label="Customer WhatsApp opt-in" value={yesNo(consent.whatsappOptIn)} />
      <Line label="Turnstile" value={record.turnstile} />
      <Line label="Source page" value={record.source.path} />
    </EmailLayout>
  );
}

export async function renderAdminEnquiryEmail(data: AdminEnquiryEmailData): Promise<RenderedEmail> {
  return { subject: adminEnquirySubject(data.record), ...(await renderParts(<AdminEnquiryEmail {...data} />)) };
}
