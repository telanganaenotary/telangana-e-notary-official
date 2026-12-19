import type { DocumentsDictionary } from "@/lib/i18n/types";

// /documents hub, kind index and category hubs (docs/02 4.4, docs/06). Category titles and intros
// come from src/data/catalogue/categories.ts. Item captions come from the item's own title and caveat.

export const documents = {
  hub: {
    meta: {
      title: "Find your document: affidavits, deeds and agreements",
      description:
        "Search affidavit, deed and agreement titles used in India and by NRIs, then request the one you need from Telangana e-Notary. We help remotely across Telangana.",
    },
    title: "Find your document",
    lead: "Search for the title you need, or browse by type. The receiving office decides the format it accepts, so check it before you draft.",
    searchLabel: "Search 650+ document titles",
    searchHint: "For example: rent agreement, income affidavit, power of attorney",
    resultsCountTemplate: "{count} results",
    noResults: "No titles match your search. Try a shorter word, or request a custom document from the service page.",
    kindsHeading: "Browse by type",
    loading: "Loading titles\u2026",
    loadFailed: "The titles could not load. Please reload the page and try again.",
    moreResultsTemplate: "Showing the first {shown} of {count}. Type more words to narrow the list.",
  },

  kinds: {
    affidavit: {
      tabLabel: "Affidavits",
      meta: {
        title: "Affidavit titles: 14 categories for India and NRIs",
        description:
          "Browse affidavit titles in 14 categories, from name and identity to property, education, banking, passports and court use, including NRI affidavits.",
      },
      title: "Affidavits",
      lead: "An affidavit is a sworn statement of facts. Browse the categories to find the title closest to your purpose, then check the receiving authority\u2019s format.",
      categoriesHeading: "Affidavit categories",
    },
    deed: {
      tabLabel: "Deeds",
      meta: {
        title: "Deed titles: property, power of attorney and family",
        description:
          "Browse deed titles in 5 categories: property and land, power of attorney, partnership, family and succession, and financial and security deeds.",
      },
      title: "Deeds",
      lead: "Deeds record transfers, authority and arrangements. Stamp duty and registration depend on the State and the facts, so confirm both before signing.",
      categoriesHeading: "Deed categories",
    },
    agreement: {
      tabLabel: "Agreements",
      meta: {
        title: "Agreement titles: rental, loan, business and more",
        description:
          "Browse agreement titles in 10 categories, including property, rental and lease, loan, business, employment, family, education and digital agreements.",
      },
      title: "Agreements",
      lead: "Agreements record the terms between parties. Pick the closest title, then tell us the facts on the call-back and we prepare a draft.",
      categoriesHeading: "Agreement categories",
    },
    nri: {
      tabLabel: "NRI documents",
      meta: {
        title: "NRI deed and agreement titles",
        description:
          "Twenty deed and agreement titles commonly used by NRIs for property, power of attorney, family, banking and sponsorship matters in India.",
      },
      title: "NRI documents",
      lead: "Titles commonly used by Non-Resident Indians. Documents signed abroad may need notarisation, apostille or consular attestation, and Indian stamping.",
      categoriesHeading: "NRI document categories",
    },
  },

  category: {
    metaTitleTemplate: "{category}",
    metaDescriptionTemplate: "{category}: browse titles and request the one you need from Telangana e-Notary, handled remotely.",
    itemsHeading: "Titles in this category",
    requestCta: "Request this document",
    caveatLabel: "Caveat",
    nriBadge: "Used by NRIs",
    hintsHeading: "What this may involve",
    hints: {
      stamp_paper: "May need stamp paper",
      notary: "May need notarisation",
      registration_likely: "Registration is likely",
      consular_or_apostille: "May need consular attestation or apostille",
      court_format: "Follows court format",
      self_declaration_may_suffice: "A self-declaration may be enough",
      prescribed_form_first: "Check for a prescribed form first",
    },
    verifyNote:
      "This list helps you identify the likely title. Stamp duty, registration and the format the receiving authority accepts depend on the document and the State, so confirm them first.",
    itemCountTemplate: "{count} titles",
  },
} as const satisfies DocumentsDictionary;
