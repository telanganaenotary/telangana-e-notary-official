import type { CatalogueCategory, CatalogueKind } from "./types";

// URL segment per catalogue kind (docs/06 A1: /documents/[kind]).
export const CATALOGUE_KIND_SEGMENTS = {
  affidavit: "affidavits",
  deed: "deeds",
  agreement: "agreements",
  nri: "nri",
} as const satisfies Record<CatalogueKind, string>;
export type CatalogueKindSegment = (typeof CATALOGUE_KIND_SEGMENTS)[CatalogueKind];

/** Kind order for /documents tabs and generateStaticParams. */
export const CATALOGUE_KINDS = ["affidavit", "deed", "agreement", "nri"] as const satisfies readonly CatalogueKind[];

/**
 * The 30 category hubs (14 affidavit + 5 deed + 10 agreement + 1 NRI; docs/03 section 6).
 * IDs and slugs are permanent. Titles come from the source PDF headings; intros are original copy.
 */
export const CATALOGUE_CATEGORIES: readonly CatalogueCategory[] = [
  {
    id: "aff-identity",
    kind: "affidavit",
    slug: "identity-name-civil-status",
    title: "Personal identity, name, signature and civil-status affidavits",
    intro: "Affidavits in this group record who you are and how your name, date of birth, address or marital status appears in your records. They cover name changes, one-and-the-same-person declarations, record discrepancies and lost identity papers. The receiving office decides the exact wording, so confirm its format before drafting.",
    order: 1,
  },
  {
    id: "aff-family",
    kind: "affidavit",
    slug: "birth-death-family-marriage",
    title: "Birth, death, family, marriage and relationship affidavits",
    intro: "These affidavits state facts about births, deaths, family members, marriages and relationships. Families use them for legal-heir claims, delayed registrations, pension and insurance dependency, spouse and guardian declarations. An affidavit supports an application but does not replace a certificate or court order, so check what the receiving authority accepts.",
    order: 2,
  },
  {
    id: "aff-property",
    kind: "affidavit",
    slug: "property-land-inheritance",
    title: "Property, land, housing, revenue and inheritance affidavits",
    intro: "Property affidavits state facts about ownership, possession, boundaries, succession and land records. They are often filed with mutation requests, registration, lost title deeds and legal-heir transfers. An affidavit does not create or transfer title. A registered deed may still be needed, so confirm requirements with the revenue or registration office.",
    order: 3,
  },
  {
    id: "aff-education",
    kind: "affidavit",
    slug: "education-students-scholarships",
    title: "Education, students, examinations and scholarships",
    intro: "Students and parents use these affidavits for study gaps, name or date-of-birth corrections in school records, lost certificates, anti-ragging undertakings and scholarship declarations. Each school, board, university or scholarship office prescribes its own wording. Ask the institution for its format and attestation rules before you draft or sign.",
    order: 4,
  },
  {
    id: "aff-employment",
    kind: "affidavit",
    slug: "employment-service-pension",
    title: "Employment, service, government recruitment and pension",
    intro: "This group covers sworn statements about jobs, service history, pension and recruitment eligibility. Examples include employment gaps, unemployment, no-dual-employment, family pension dependency and lost service records. Employers and pension offices set their own formats, and some require a prescribed form instead of an affidavit.",
    order: 5,
  },
  {
    id: "aff-income",
    kind: "affidavit",
    slug: "income-residence-welfare",
    title: "Income, residence, category, welfare and public benefits",
    intro: "Use these affidavits where an office asks for a sworn statement of income, residence, family status or eligibility for a welfare benefit. Many authorities issue prescribed certificates for caste, domicile, EWS or disability. An affidavit of facts does not substitute for those certificates, so check the scheme rules first.",
    order: 6,
  },
  {
    id: "aff-banking",
    kind: "affidavit",
    slug: "banking-finance-insurance",
    title: "Banking, finance, loans, insurance and investments",
    intro: "Banks, insurers and registrars ask for affidavits when records do not match or documents are lost. This group covers KYC mismatches, lost passbooks and policies, claims by legal heirs, source-of-funds statements and loan declarations. Many institutions also want an indemnity bond, so ask for their own format before drafting.",
    order: 7,
  },
  {
    id: "aff-passport",
    kind: "affidavit",
    slug: "passport-visa-immigration",
    title: "Passport, visa, immigration and travel (India and overseas)",
    intro: "Passport offices, embassies and immigration authorities sometimes accept affidavits for name discrepancies, parental consent, marital status, sponsorship and travel declarations. Rules change often and several offices prescribe their own annexures. Check the current instructions of the receiving office before you draft or attest anything.",
    order: 8,
  },
  {
    id: "aff-nri",
    kind: "affidavit",
    slug: "nri-overseas-consular",
    title: "NRI, overseas Indian and consular-use affidavits",
    intro: "Overseas Indians use these affidavits for property, banking, family, pension and consular matters in India. Execution may need an Indian consular officer, a foreign notary with apostille, or stamping after arrival in India. Rules differ by country and mission, so confirm the receiving office's requirements before signing abroad.",
    order: 9,
  },
  {
    id: "aff-business",
    kind: "affidavit",
    slug: "business-trade-company-tax",
    title: "Business, trade, company, tax and commercial affidavits",
    intro: "Business owners use affidavits for proprietorship and partnership facts, trade licences, GST and PAN corrections, tender eligibility and lost business records. Registrars and tax offices usually prescribe their own forms and supporting papers. Confirm the format and attestation rules with the receiving office before drafting.",
    order: 10,
  },
  {
    id: "aff-police",
    kind: "affidavit",
    slug: "police-lost-documents-public-records",
    title: "Police, lost documents, accidents and public-record corrections",
    intro: "These affidavits cover lost documents, vehicle transfers, accident facts and corrections to public records. They are usually filed with a police complaint, an RTO, a municipal office or a service provider. Some offices require a police acknowledgement as well, so check the full list of papers before you start.",
    order: 11,
  },
  {
    id: "aff-court",
    kind: "affidavit",
    slug: "court-litigation-legal-proceedings",
    title: "Court, litigation, family disputes and legal proceedings",
    intro: "Court affidavits support pleadings, applications, evidence, bail, compromise and matrimonial matters. Courts apply their own rules on format, verification and attestation, and an advocate should settle the content of any affidavit filed in a case. This list helps you identify the likely title only.",
    order: 12,
  },
  {
    id: "aff-health",
    kind: "affidavit",
    slug: "health-disability-medical-declarations",
    title: "Health, disability, insurance, medical and personal declarations",
    intro: "This group lists sworn statements connected to medical dependency, reimbursement, insurance claims, treatment consent and disability facts. A medical certificate or prescribed form is often required instead of, or along with, an affidavit. Ask the hospital, insurer or authority what it accepts before drafting.",
    order: 13,
  },
  {
    id: "aff-housing",
    kind: "affidavit",
    slug: "housing-utilities-local-bodies",
    title: "Housing, utilities, tenancy, local bodies and miscellaneous",
    intro: "Tenants, landlords and householders use these affidavits for utility connections, municipal and panchayat records, tax corrections, premises use and civic services. Each utility or local body sets its own format and supporting documents. Confirm the wording and attestation rules with the office before drafting.",
    order: 14,
  },
  {
    id: "deed-property",
    kind: "deed",
    slug: "property-land",
    title: "Property and land deeds",
    intro: "Property and land deeds transfer, share, charge or record rights in immovable property. Sale, gift, partition, release, lease and mortgage deeds appear here with their common variants. Stamp duty and registration depend on the State and the facts, so confirm both before signing. We help with drafting and preparation.",
    order: 15,
  },
  {
    id: "deed-poa",
    kind: "deed",
    slug: "power-of-attorney",
    title: "Power of attorney deeds and instruments",
    intro: "A power of attorney authorises another person to act for you. General, special, property, sale and development versions differ in scope, as do revocation and ratification instruments. Stamp duty and registration rules depend on the State and the powers given, so confirm both before signing.",
    order: 16,
  },
  {
    id: "deed-partnership",
    kind: "deed",
    slug: "partnership-business-deeds",
    title: "Partnership and business deeds",
    intro: "Partnership and business deeds set out how partners join, leave, change terms or dissolve a firm, and how goodwill and LLP terms are recorded. They affect tax, liability and registration filings. Stamp duty varies by State and by the contents of the deed, so confirm it before signing.",
    order: 17,
  },
  {
    id: "deed-family",
    kind: "deed",
    slug: "family-succession-deeds",
    title: "Family and succession deeds",
    intro: "Family and succession deeds cover arrangements, partitions, releases, gifts, maintenance, trusts, wills and codicils. Wills and codicils are drafting-only items with no stamp duty, and registration is optional, subject to counsel review. Other items in this group may need stamping and registration, depending on State law.",
    order: 18,
  },
  {
    id: "deed-financial",
    kind: "deed",
    slug: "financial-security-deeds-bonds",
    title: "Financial and security deeds and bonds",
    intro: "Guarantee, indemnity, surety, security and administration instruments sit in this group. They record a promise to pay, perform or compensate if something goes wrong. The right form, stamp value and any court or bank requirement depend on the purpose, so confirm them before signing.",
    order: 19,
  },
  {
    id: "agr-property",
    kind: "agreement",
    slug: "property-agreements",
    title: "Property agreements",
    intro: "Property agreements record the terms before or alongside a transfer, development or shared use of land and buildings. They include agreements of sale, development, easement, access and possession. Stamp duty and registration depend on the State and the contents, so confirm them before signing.",
    order: 20,
  },
  {
    id: "agr-rental",
    kind: "agreement",
    slug: "rental-lease",
    title: "Rental and lease agreements",
    intro: "Rental and lease agreements set out rent, deposit, duration and use for homes, shops, offices, vehicles and equipment. Longer or higher-value leases may need registration, and stamp duty varies by State. Confirm the term, rent and local rules before you sign.",
    order: 21,
  },
  {
    id: "agr-loan",
    kind: "agreement",
    slug: "loan-financial",
    title: "Loan and financial agreements",
    intro: "Loan and financial agreements record who lends, how much, at what interest and how repayment or security works. They include family loans, repayment and settlement terms, pledges and hypothecation. Stamp duty depends on the instrument and State, so confirm it before signing.",
    order: 22,
  },
  {
    id: "agr-business",
    kind: "agreement",
    slug: "partnership-business",
    title: "Partnership and business agreements",
    intro: "Business agreements cover joint ventures, shareholdings, franchises, supply, service, confidentiality, outsourcing and settlement. Careful drafting of scope, payment, term and exit protects every side. Stamp duty and any registration depend on the State and the contents, so confirm them before signing.",
    order: 23,
  },
  {
    id: "agr-employment",
    kind: "agreement",
    slug: "employment-service",
    title: "Employment and service agreements",
    intro: "Employment and service agreements set out duties, pay, notice, training and conduct for employees, contractors and domestic staff. Terms such as service bonds and restrictions must be reasonable and lawful. Stamp duty varies by State, so confirm requirements before signing.",
    order: 24,
  },
  {
    id: "agr-family",
    kind: "agreement",
    slug: "family-marriage",
    title: "Family and marriage agreements",
    intro: "Family and marriage agreements record arrangements on maintenance, custody, visitation, separation, settlement and consent. Courts may review or need to approve some of these terms. Take legal advice on rights and enforceability, and confirm stamp requirements for your State, before signing.",
    order: 25,
  },
  {
    id: "agr-education",
    kind: "agreement",
    slug: "education-student",
    title: "Education and student agreements",
    intro: "Education agreements cover admission, coaching, fee refunds, training, sponsorship, internships and apprenticeships. They record fees, duration, obligations and refund terms between students and institutions. Read the refund and exit terms carefully, and confirm stamp requirements for your State before signing.",
    order: 26,
  },
  {
    id: "agr-agri",
    kind: "agreement",
    slug: "agricultural-rural",
    title: "Agricultural and rural agreements",
    intro: "Agricultural agreements cover cultivation, crop-sharing, farm management, water and borewell sharing, equipment hire, produce sale and common property use. Clear terms on share, duration and access prevent disputes. Land and tenancy rules differ by State, so confirm them before signing.",
    order: 27,
  },
  {
    id: "agr-vehicle",
    kind: "agreement",
    slug: "vehicle-movable-property",
    title: "Vehicle and movable property agreements",
    intro: "Vehicle and movable property agreements cover sale, hire, lease, loan, hypothecation, storage, custody, bailment and repair. They record price, delivery, risk and return terms. Transfers of registered vehicles also follow RTO procedure, so confirm those steps and stamp requirements before signing.",
    order: 28,
  },
  {
    id: "agr-ip",
    kind: "agreement",
    slug: "ip-digital",
    title: "Intellectual property and digital agreements",
    intro: "Intellectual property and digital agreements cover assignment and licensing of copyright, trademarks and patents, plus software, websites, data, creative work and influencer terms. Clear scope, territory, term and payment matter. Some assignments need written terms to be effective, so take care with the wording.",
    order: 29,
  },
  {
    id: "nri-deeds",
    kind: "nri",
    slug: "nri-deeds-and-agreements",
    title: "NRI-related deed and agreement titles",
    intro: "These titles are commonly used by Non-Resident Indians for property sale, gift, partition, power of attorney, management, loans, sponsorship and estate matters. Documents signed abroad may need notarisation, apostille or consular attestation, and Indian stamping. Confirm each requirement with the receiving office before signing.",
    order: 30,
  },
];

/** Category slugs per kind, in display order. Single source for redirects and generateStaticParams. */
export function categorySlugsByKind(): Record<CatalogueKind, readonly string[]> {
  const out: Record<CatalogueKind, string[]> = { affidavit: [], deed: [], agreement: [], nri: [] };
  for (const c of [...CATALOGUE_CATEGORIES].sort((a, b) => a.order - b.order)) out[c.kind].push(c.slug);
  return out;
}
