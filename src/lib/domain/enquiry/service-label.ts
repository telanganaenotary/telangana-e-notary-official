import { common } from "@/content/en/common";
import { corporateDesk } from "@/content/en/corporate-desk";
import { CORPORATE_DESK_SERVICE, type EnquiryServiceKey } from "./schema";

// Display name of an enquiry's service for emails, WhatsApp templates and logs. The 9 core services
// use the static labels in common.ts. The Corporate Legal Desk is an enquiry-only service and carries
// its own label in its content module.

export function enquiryServiceLabel(service: EnquiryServiceKey): string {
  return service === CORPORATE_DESK_SERVICE ? corporateDesk.enquiryLabel : common.serviceLabels[service];
}