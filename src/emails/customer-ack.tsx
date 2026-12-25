import { Link, Text } from "@react-email/components";
import { SITE, SITE_ADDRESS_LINES } from "@/data/site";
import { toEmailSubject } from "@/lib/domain/enquiry/sanitize";
import type { CustomerAckEmailData } from "@/lib/ports/notification-gateway";
import { EMAIL_STYLES, EmailLayout, renderParts, type RenderedEmail } from "./shared/email-layout";

// Customer acknowledgement (docs/04 A7), sent in Stage 2 after a 200. No marketing content and no
// legal advice. No payment is requested here. The next steps follow the remote-assisted flow (docs/11
// positioning note): call-back, requirements and quote, Razorpay link, soft copy and/or dispatch.
//
// The greeting name comes from the customer. It is rendered as escaped text and never linked.

const PRIVACY_URL = `${SITE.origin}/legal/privacy`;

/** The four steps after an enquiry, in order. No payment is requested in this email. */
export const customerAckNextSteps = (hours: string): readonly string[] => [
  `Our team calls you back during support hours (${hours}): a phone call in India, or a WhatsApp call or message if you live abroad.`,
  "On the call we confirm your exact requirements, the supporting documents needed and the price.",
  "Once you agree, we send a secure Razorpay payment link to your registered email and mobile number. Please share documents only through the channel we confirm on the call.",
  "We deliver a soft copy by email or WhatsApp, and/or dispatch the hard copy to your address by India Speed Post or courier (delivery charges extra).",
];

export function customerAckSubject(data: Pick<CustomerAckEmailData, "ref">): string {
  return toEmailSubject(`We received your request ${data.ref} \u00B7 ${SITE.brand}`);
}

export default function CustomerAckEmail({ ref, serviceLabel, firstName }: CustomerAckEmailData) {
  const hours = `${SITE.hours.days}, ${SITE.hours.opens} to ${SITE.hours.closes} IST`;
  return (
    <EmailLayout
      preview={`We received your request ${ref}`}
      footer={
        <>
          <Text style={EMAIL_STYLES.footerText}>{SITE_ADDRESS_LINES.join(", ")}</Text>
          <Text style={EMAIL_STYLES.footerText}>
            {"Privacy notice: "}
            <Link href={PRIVACY_URL}>{PRIVACY_URL}</Link>
          </Text>
          <Text style={EMAIL_STYLES.footerText}>
            {`To withdraw consent or ask us to delete your data, reply to this email or write to ${SITE.email.support}.`}
          </Text>
        </>
      }
    >
      <Text style={EMAIL_STYLES.text}>{`Hello ${firstName},`}</Text>
      <Text style={EMAIL_STYLES.text}>{`We received your request for ${serviceLabel}.`}</Text>
      <Text style={EMAIL_STYLES.text}>{`Your reference: ${ref}`}</Text>
      <Text style={EMAIL_STYLES.heading}>What happens next</Text>
      {customerAckNextSteps(hours).map((step, index) => (
        <Text key={step} style={EMAIL_STYLES.text}>{`${index + 1}. ${step}`}</Text>
      ))}
    </EmailLayout>
  );
}

export async function renderCustomerAckEmail(data: CustomerAckEmailData): Promise<RenderedEmail> {
  return { subject: customerAckSubject(data), ...(await renderParts(<CustomerAckEmail {...data} />)) };
}
