import { common } from "@/content/en/common";
import { orPending, SITE } from "@/data/site";
import type { LegalDocument } from "@/lib/i18n/types";

import { DISCLAIMER_VERSION } from "./versions";

// Site-wide disclaimer (docs/05 2.1) and government-affiliation rules (docs/05 9).
// The three footer paragraphs are reused here, so the two cannot drift. The legal-name attribution
// is added here only: the footer, header and home page carry no legal name (docs/11 positioning note).
// Draft copy: a Telangana-enrolled advocate must review it before launch (docs/05 header).

const [who, services, outcome] = common.footer.disclaimer;

export const disclaimer = {
  version: DISCLAIMER_VERSION,
  title: "Disclaimer",
  metaDescription:
    "Telangana e-Notary is an independent private service offering remote document support. It is not a government, MeeSeva or court website, and it offers no online notarisation.",
  updatedOn: "2026-12-31",
  sections: [
    {
      id: "who-we-are",
      heading: "Who we are",
      paragraphs: [
        who,
        `${SITE.brand} is a trading name of ${SITE.legalName} (proprietor ${SITE.proprietor}).`,
        services,
        outcome,
      ],
    },
    {
      id: "not-government",
      heading: "No government affiliation",
      paragraphs: [
        "We are an independent private service. We do not use the State Emblem of India, the Telangana State emblem, department logos or any wording that suggests government patronage.",
        "Where this website links to a government site, the link is labelled \u201cofficial website (opens the Government site)\u201d. That site belongs to the government and is outside our control.",
      ],
    },
    {
      id: "stamp-vendor",
      heading: "Stamp paper",
      paragraphs: [
        `${SITE.legalName} is a licensed non-judicial stamp vendor. Licence No. ${orPending(SITE.stampVendorLicenceNo)}.`,
        "Stamp paper is sold at its government face value, and any service charge is shown separately. We do not generate, print or issue stamp paper online. The physical paper is dispatched by India Speed Post or courier (delivery charges extra), or collected in person by you or your authorised representative.",
      ],
    },
    {
      id: "notarisation",
      heading: "Notarisation",
      paragraphs: [
        "Notarisation happens in person before a Notary appointed under the Notaries Act, 1952, who verifies your identity and records the act in the notarial register. We prepare the papers and help you book an appointment, and every signatory appears in person. No document is notarised online, and we show no notary seal or signature on this website.",
      ],
    },
    {
      id: "no-legal-advice",
      heading: "Not legal advice",
      paragraphs: [
        "The information on this website is general. It is not legal advice, and using this website does not create an advocate\u2013client relationship.",
        `${SITE.brand} is not a law firm. Advice and representation come only from independent advocates enrolled with a State Bar Council. An advocate decides whether to accept your request and agrees fees directly with you.`,
      ],
    },
    {
      id: "documents-and-execution",
      heading: "Documents and execution",
      paragraphs: [
        "We prepare drafts from the details you give us. Whether a document needs stamp paper, registration, witnesses or attestation depends on its substance, the applicable State law and the receiving authority. The receiving authority decides the format it accepts.",
        "Electronic signatures are not valid for powers of attorney, wills, trusts or contracts for the sale or conveyance of immovable property. Such documents are signed by hand on paper.",
      ],
    },
    {
      id: "accuracy",
      heading: "Accuracy of information",
      paragraphs: [
        "We take care to keep catalogues and checklists current, but requirements change by service, district and authority. Treat our lists as preparation help. The receiving office, or the live MeeSeva application screen, is final.",
      ],
    },
  ],
} as const satisfies LegalDocument;
