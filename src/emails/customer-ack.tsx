import { Link, Text } from "@react-email/components";
import { SITE, SITE_ADDRESS_LINES } from "@/data/site";
import { toEmailSubject } from "@/lib/domain/enquiry/sanitize";
import type { CustomerAckEmailData } from "@/lib/ports/notification-gateway";
import { EMAIL_STYLES, EmailLayout, renderParts, type RenderedEmail } from "./shared/email-layout";

// Customer acknowledgement (docs/04 A7), sent in Stage 2 after a 200. No marketing content and no
// legal advice. No payment is requested here: a fee, if any, is agreed by phone first.
//
// The greeting name comes from the customer. It is rendered as escaped text and never linked.

const PRIVACY_URL = `${SITE.origin}/legal/privacy`;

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
            {`To withdraw consent or ask us to delete your data, reply to this email or write to ${SITE.email.privacy}.`}
          </Text>
        </>
      }
    >
      <Text style={EMAIL_STYLES.text}>{`Hello ${firstName},`}</Text>
      <Text style={EMAIL_STYLES.text}>{`We received your request for ${serviceLabel}.`}</Text>
      <Text style={EMAIL_STYLES.text}>{`Your reference: ${ref}`}</Text>
      <Text style={EMAIL_STYLES.heading}>What happens next</Text>
      <Text style={EMAIL_STYLES.text}>
        {`We will call you during office hours (${hours}). No payment is taken on this website. If a fee applies, we send a secure Razorpay payment link after speaking with you.`}
      </Text>
    </EmailLayout>
  );
}

export async function renderCustomerAckEmail(data: CustomerAckEmailData): Promise<RenderedEmail> {
  return { subject: customerAckSubject(data), ...(await renderParts(<CustomerAckEmail {...data} />)) };
}
