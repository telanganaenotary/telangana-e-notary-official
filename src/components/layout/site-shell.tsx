import type { ReactNode } from "react";
import type { CommonDictionary } from "@/lib/i18n/types";
import { SITE } from "@/data/site";
import { readBusinessPhones } from "@/lib/business-phone";
import { Footer } from "./footer";
import { Header } from "./header";
import { MAIN_ID, SkipLink } from "./skip-link";

// Public-site chrome inside <body>: SkipLink (first focusable), Header, <main>, Footer. Shared by
// src/app/(site)/layout.tsx and src/app/global-not-found.tsx so the 404 page carries the same
// navigation. Never used by the (studio) layout.
// No top non-affiliation strip on any page (owner decision; do not re-add it). The footer
// disclaimer on every page carries the full non-affiliation statement.
// The chrome carries no legal business name and no street address (docs/11 positioning note):
// those appear only on /contact and /legal/*.

export function SiteShell({ dict, children }: { dict: CommonDictionary; children: ReactNode }) {
  return (
    <>
      <SkipLink label={dict.skipLink} />
      <Header dict={dict.header} />
      <main id={MAIN_ID} tabIndex={-1} className="flex-1">
        {children}
      </main>
      <Footer
        dict={dict.footer}
        serviceLabels={dict.serviceLabels}
        email={SITE.email.support}
        phones={readBusinessPhones()}
        sealRingText={dict.footer.sealRingText}
        social={SITE.social}
      />
    </>
  );
}
