# Draft: 9th service "NSDL PAN Card" (revision 2, for client approval)

Status: **BUILT (2026-12-22)** with the defaults below. Card art: `public/media/services/pan-card.svg`; screenshots: `docs/plans/screens/10-pan-card/`.
Still needed before launch: client sign-off on the copy, the PAN agent question (Q1), and the Sanity seed of `coreService-pan-card`.

## Confirmed by the client

- "NSDL" means **PAN only**. No TAN, demat or other NSDL services.
- Only **2 request types**: **new PAN** and **PAN correction**.
- Only **2 applicant types**: **individual** and **business**.
- The website never asks for an OTP (or any Aadhaar or PAN number).
- Positioning: Telangana eNotary provides **support and guidance** for NSDL PAN applications. It is not NSDL and does not issue PAN.

Background for the copy: NSDL e-Governance Infrastructure Ltd was renamed **Protean eGov Technologies Ltd** in 2021. People still search for "NSDL PAN", so the copy says "NSDL (now Protean)". PAN is allotted by the **Income Tax Department**.

## Still open (defaults used below if the client does not answer)

| # | Question | Default |
|---|---|---|
| Q1 | Is the operator a registered PAN agent with Protean (NSDL)? If yes, the agent ID | Not registered: the copy says applications are filed through the official NSDL (Protean) channels |
| Q2 | Homepage position | 9th, after "General Notice by Advocate" |
| Q3 | Service charge and turnaround to show | Fees "shared when we call you back"; preparation usually within 1 working day |

---

## 1. Identity (code constants, permanent once live)

| Item | Value |
|---|---|
| `serviceKey` / slug | `pan-card` (URL `/services/pan-card`) |
| Card title (Sanity, editable) | NSDL PAN Card |
| Sub-label (code, not editable) | Support and guidance for new PAN and PAN correction. Not affiliated with NSDL (Protean) or the Income Tax Department. |
| Display order | 9 |
| Sanity document ID | `coreService-pan-card` |

The slug stays generic because it can never change. The visible title carries "NSDL", and the sub-label states the non-affiliation directly under it.

## 2. Page content

**Short description:**
> Support and guidance for new PAN and PAN correction applications, for individuals and businesses, filed through the official NSDL (Protean) channels.

**Description:**
1. Tell us whether you need a new PAN or a correction to your existing PAN details, and whether it is for an individual or a business. We call you back and explain which documents you need.
2. We guide you through the NSDL (now Protean) PAN application and help you prepare the form and supporting documents. The application is filed through the official NSDL (Protean) channels, and the Income Tax Department decides whether a PAN is allotted or corrected.
3. Any OTP or e-Sign step is completed by you on the NSDL (Protean) site. We never ask for your OTP, Aadhaar number or PAN number.

**Statutory note** (code, shown under the H1):
> PAN is allotted by the Income Tax Department. Applications are processed by Protean eGov Technologies Ltd (formerly NSDL e-Governance). Telangana eNotary is an independent private service that provides support and guidance only. It is not affiliated with NSDL, Protean or the Income Tax Department. Government fees are paid at actuals. Requirements can change; the live NSDL (Protean) application site is final.

**Turnaround:** "Application prepared usually within one working day after your documents are complete" (1 working day). PAN allotment time is decided by the Income Tax Department and is not promised.

**Fee guidance** (all "shared when we call you back" until the client gives prices):

| Item | Paid to |
|---|---|
| PAN application fee (paid at actuals) | The government department |
| Service charge (confirmed with you before payment) | Telangana eNotary |
| Delivery by India Speed Post or courier (only for hard copies) | Telangana eNotary |

**Documents we may need:**
- Usually: proof of identity (individual) or of the authorised signatory (business)
- Usually: proof of address
- Usually: proof of date of birth (individual) or date of registration (business)
- If applicable: two recent passport-size colour photographs (individual, paper application)
- If applicable: registration certificate, partnership deed, trust deed or incorporation certificate (business)
- If applicable: your existing PAN card (correction; keep it ready, do not type the number in the form)
- If applicable: proof of the corrected detail, such as a marriage certificate or gazette notification (correction)

**FAQs:**
1. *Is this the NSDL website?* No. Telangana eNotary is an independent private service. We provide support and guidance, and the application is filed through the official NSDL (Protean) channels.
2. *Do you issue the PAN?* No. The Income Tax Department allots PAN. We help with the application and documents only.
3. *Will you ask for my OTP?* No. Any OTP or e-Sign step is completed by you on the NSDL (Protean) site. Never share an OTP with anyone.
4. *Can a business apply?* Yes. Companies, firms, LLPs, trusts and other entities can apply for a new PAN or a correction. We confirm the documents on the call.
5. *Can I correct only one detail?* Yes. Choose the details you want corrected and we tell you which proof each one needs.

**SEO:** title "NSDL PAN card support in Telangana"; description "Support and guidance for new PAN and PAN correction for individuals and businesses. Not affiliated with NSDL (Protean) or the Income Tax Department."

## 3. Enquiry form fields (no ID numbers, no OTP, no uploads)

| Field | Type | Options |
|---|---|---|
| `requestType` | choice, required | New PAN · PAN correction |
| `applicantType` | choice, required | Individual · Business |
| `businessType` | choice, required only for Business | Company · Partnership firm or LLP · Trust · HUF · Society or association · Other |
| `detailsToCorrect` | multi-select, at least 1, shown only for PAN correction | Name · Date of birth or registration · Father's name (individual) · Address · Photo or signature (individual) · Mobile or email |
| `notes` | free text, optional, max 500 | Anything else we should know (do not enter PAN, Aadhaar or OTP) |

Plus the standard contact block (including India or abroad), consent and Turnstile used by every service.

## 4. Code changes needed (for the developer)

- `SERVICE_KEYS` and slug map; `displayOrder` max 8 → 9 in the Zod content schema and the Sanity schema
- `CORE_SERVICE_DOC_IDS`, seed script, and a one-off seed of `coreService-pan-card`
- `services-fallback.ts`, `services-static.ts` (sub-label, statutory note), header/footer labels in `common.ts`
- New `PanCardDetails` member in the enquiry `discriminatedUnion`, its form field group, `forms.ts` copy, admin email and WhatsApp summary lines
- Static params and unknown-slug allowlist redirects in `next.config.ts`; route count 64 → 65 and tagged routes 11 → 12 in `check:budgets`
- Homepage card grid (currently laid out for 8 cards), service media image, sitemap, unit and e2e tests
- Steering and docs: `product.md` "8 core services, fixed set" becomes 9
