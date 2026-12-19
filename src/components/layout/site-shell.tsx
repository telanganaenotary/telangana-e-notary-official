import type { ReactNode } from "react";
import type { CommonDictionary } from "@/lib/i18n/types";
import { SITE, SITE_ADDRESS_LINES } from "@/data/site";
import { Footer } from "./footer";
import { Header } from "./header";
import { NonAffiliationStrip } from "./non-affiliation-strip";
import { MAIN_ID, SkipLink } from "./skip-link";

// Public-site chrome inside <body>: SkipLink (first focusable), NonAffiliationStrip, Header,
// <main>, Footer. Shared by src/app/(site)/layout.tsx and src/app/global-not-found.tsx so the
// 404 page carries the same strip and navigation. Never used by the (studio) layout.

/** Footer seal ring: business name and town only (factual, owner-approved). */
export const SEAL_RING_TEXT = `${SITE.legalName} · ${SITE.address.locality} · `.toUpperCase();

export function SiteShell({ dict, children }: { dict: CommonDictionary; children: ReactNode }) {
  return (
    <>
      <SkipLink label={dict.skipLink} />
      <NonAffiliationStrip text={dict.nonAffiliation} />
      <Header dict={dict.header} />
      <main id={MAIN_ID} tabIndex={-1} className="flex-1">
        {children}
      </main>
      <Footer
        dict={dict.footer}
        serviceLabels={dict.serviceLabels}
        addressLines={SITE_ADDRESS_LINES}
        email={SITE.email.support}
        sealRingText={SEAL_RING_TEXT}
      />
    </>
  );
}
