# 05 · Indian Law and Regulatory Compliance

> **Status:** these are engineering compliance specifications and draft copy prepared from the statutes and the owner's reference documents. They are **not legal advice**. A Telangana-enrolled advocate must review and sign off all copy in §2 and §6, and the open questions in §10, before launch (Execution Plan, Day 10). Copy is versioned in `src/content/en/legal/versions.ts`. Any change bumps `PRIVACY_POLICY_VERSION` or `TERMS_VERSION`.

---

## 1. Compliance matrix

| Law / rule | Obligation relevant to this site | Implementation | Owner action |
|---|---|---|---|
| **Advocates Act 1961 + BCI Rules, Part VI Ch. II, Rule 36** (and the 2008 amendment allowing limited website information) | Advocates must not solicit or advertise. Websites may carry only name, address, contact, enrolment number, qualifications and areas of practice. No touting, no fee-sharing with non-advocates | User-initiated acknowledgement gate; no ratings, testimonials, rankings, superlatives or success claims; profiles limited to permitted fields; advocate fees agreed and paid directly between client and advocate | Written consent and enrolment details from each advocate. Counsel to confirm the referral arrangement has no fee-sharing |
| **Notaries Act 1952 + Notaries Rules 1956** | Notarial acts only by an appointed notary, in person, with register entries | "Notarise Now" is an in-person appointment request; no seals or "notarised" labels are generated; notary details shown only with the notary's consent | Name, registration number and validity of the partner notary |
| **IT Act 2000, s.1(4) + First Schedule** | Electronic records and signatures do not apply to negotiable instruments (other than cheques), powers of attorney, trusts, wills, and contracts for sale or conveyance of immovable property | No e-sign offered. Drafts only; execution on paper with wet signatures | — |
| **Indian Stamp Act 1899 (as applicable in Telangana) + Telangana stamp rules and vendor licence conditions** | Stamp paper sold by licensed vendors at face value; correct duty depends on the instrument and State schedule | Face value shown as a separate "Government stamp value" line; no mark-up; "Help me decide" option; no online issuance; in-person collection | Vendor licence number for display. Counsel to confirm a separate service charge is permitted |
| **State Emblem of India (Prohibition of Improper Use) Act 2005; Emblems and Names (Prevention of Improper Use) Act 1950** | No emblem use and no names implying government patronage | Logo rules (docs/02 §3); non-affiliation strip on every page; banned-words lint | — |
| **DPDP Act 2023 + DPDP Rules 2025** (notified 13 Nov 2025; most obligations from **13 May 2027**) | Notice, consent, purpose limitation, security safeguards, breach intimation, erasure, grievance redressal, children's data | §6 in full, implemented from launch rather than waiting for May 2027 | Appoint the grievance contact; privacy and grievance requests use the single public address `support@telanganaenotary.com` |
| **Consumer Protection Act 2019 + Consumer Protection (E-Commerce) Rules 2020** | Seller identity; grievance officer (acknowledge within 48 h, resolve within 1 month); price breakdown; refund and cancellation terms; no unfair practices | §7 | Grievance officer name and designation |
| **CCPA Guidelines for Prevention and Regulation of Dark Patterns 2023** | No false urgency, basket sneaking, confirm-shaming, forced action, hidden costs | docs/02 §6 rule 6; review checklist | — |
| **Aadhaar Act 2016, s.29 + related regulations** | Restrictions on collecting, storing and sharing Aadhaar numbers | No Aadhaar fields; validators reject 12-digit Aadhaar-like and PAN-like values in every free-text field | — |
| **Razorpay merchant onboarding (KYC) policies** | Live website with mandatory policy pages and contact details | §8 | Business phone number; PAN, bank, GST details |

---

## 2. Exact site copy (static, in `src/content/en/*`)

### 2.1 Site-wide disclaimer (footer and `/legal/disclaimer`)

> Telangana eNotary is a brand of **Shree Krishna Non Judicial Stamp**, a private business in Sirpur Kagaznagar, Komaram Bheem Asifabad district, Telangana. This is **not** a website of the Government of India, the Government of Telangana, the Registration & Stamps Department, MeeSeva or any court.
>
> We provide document preparation and application-assistance services. Notarial acts are performed only in person by a Notary appointed under the Notaries Act, 1952; we do not offer online or remote notarisation. Non-judicial stamp paper is sold at its government face value by a licensed stamp vendor. Legal advice and representation are provided only by independent advocates enrolled with a State Bar Council. Government applications are filed only through official channels, and government fees are paid to the department concerned.
>
> Submitting a request does not guarantee approval, registration or any particular outcome. Information on this website is general and is not legal advice. "eNotary" is our brand name and does not mean that documents are notarised online.

### 2.2 Non-affiliation strip (every page, top)

> Independent private service. Not a Government of Telangana website.

### 2.3 Per-service statutory notes (rendered as `StatutoryNote` under each H1; not CMS-editable)

| Service | Note |
|---|---|
| e-bond-paper | Non-judicial stamp paper is sold at its government face value by a licensed stamp vendor and must be collected in person or by your authorised representative. We do not generate or print stamp paper online. The correct stamp value depends on your document and the applicable Telangana stamp law. If you are unsure, choose "Help me decide". |
| notarise-now | Notarisation happens in person before a Notary appointed under the Notaries Act, 1952, who verifies your identity and records the act in the notarial register. This website only books an appointment. No document is notarised online. |
| document-drafting | We prepare drafts based on the details you give us. Some documents must be executed on stamp paper, signed by hand and registered at the Sub-Registrar office. Electronic signatures are not valid for powers of attorney, wills, trusts or property sale and conveyance documents. For complex matters, please consult an advocate. |
| affidavit | An affidavit is a sworn statement of facts. It does not by itself create legal rights and is not a substitute for a certificate or court order. The receiving authority decides the format it accepts. Making a false statement on oath is an offence. |
| meeseva-application | We help you prepare documents for MeeSeva services. Applications are filed through official MeeSeva channels, and the department concerned decides the outcome. Government fees are paid at actuals. Requirements can change; the live MeeSeva screen is final. *(If the operator is an authorised MeeSeva centre, replace the first sentence with: "We are an authorised MeeSeva centre, ID ____.")* |
| legal-suggestion | This is a request to consult an independent advocate. It is not legal advice from Telangana eNotary. Any advice is given by the advocate after they accept your request. |
| hire-an-advocate | We pass your request to an independent advocate enrolled with a State Bar Council. The advocate decides whether to accept it and agrees fees directly with you. We do not rank or recommend advocates. |
| advocate-notice | A legal or public notice is drafted, signed and issued only by an advocate after reviewing your facts and documents, and only after you approve the final text. Statutory time limits may apply; the advocate will confirm them. |

### 2.4 BCI acknowledgement gate (shown before advocate-related content and forms)

> **Before you continue: Bar Council of India Rules**
>
> The Bar Council of India does not permit advocates to solicit work or advertise. By selecting "I agree", you confirm that:
> - you are seeking information about independent advocates on your own initiative, and no one has solicited or induced you through this website;
> - the information here is general and is not legal advice, and using this website does not create an advocate–client relationship;
> - Telangana eNotary (Shree Krishna Non Judicial Stamp) is not a law firm and does not provide legal services. It only passes your request to an independent advocate, who decides whether to accept it and agrees fees directly with you.
>
> **[I agree, continue]**  **[Go back]**

The acknowledgement is stored in `sessionStorage` for that session and recorded as `bciAcknowledged: true` in the consent proof carried by the admin alert email.

### 2.5 e-Bond paper declaration (form, required checkbox)

> I confirm that the information I have provided is true and correct to the best of my knowledge. I understand that stamp paper is sold at its government face value by a licensed stamp vendor, that it must be collected in person or by my authorised representative, and that the correct stamp value depends on the document and the applicable law.

### 2.6 Fee display note (every fee panel)

> Government charges (stamp value, MeeSeva or department fees, registration fees) are paid at actuals and are not our income. Our service charges are shown separately and confirmed with you before any payment. We never take payment on this website. If a fee applies, we send a secure Razorpay payment link after speaking with you.

---

## 3. BCI Rule 36 checklist (blocks launch if any item fails)

- [ ] No words: best, top, leading, expert, specialist, No.1, guaranteed, assured result, 100 %, cheapest, free consultation. Lint-enforced.
- [ ] No testimonials, star ratings, reviews, client lists, case results or win rates.
- [ ] No ranking, sorting or "featured" placement of advocates. If more than one advocate is listed, order is alphabetical.
- [ ] Advocate profiles (if shown) contain only: name, enrolment number and State Bar Council, qualifications, areas of practice, languages, office address, and a contact *through the site form*. No photos with gowns or bands in a promotional style, and no fees.
- [ ] Advocate content and forms appear only after the gate (§2.4).
- [ ] No paid ads or SEO targeting naming individual advocates. Service pages describe the operator's coordination service only.
- [ ] Advocate fees are agreed and collected by the advocate directly. Razorpay links from the operator cover only the operator's own documentation and coordination charges (§10 Q2).
- [ ] No WhatsApp or SMS broadcasts promoting advocates.

---

## 4. Stamp Act and stamp-vendor checklist

- [ ] Stamp face value is displayed and collected **without any premium**.
- [ ] Service charges (drafting, typing, coordination), if permitted, are invoiced separately and labelled "Service charge (Shree Krishna Non Judicial Stamp)".
- [ ] No online "generation", "download" or "print" of stamp paper. No images of stamp paper with serial numbers.
- [ ] The purchaser and "for whom" details mirror the vendor register fields (docs/03 §8). The vendor records them in the official portal in person.
- [ ] "Help me decide" routes to a human. The site never auto-computes stamp duty in Phase 1.
- [ ] Licence number displayed in the footer and on About: "Licensed Non-Judicial Stamp Vendor, Licence No. ____".
- [ ] Refund wording follows Chapter V of the Indian Stamp Act, 1899 (allowances for spoiled and unused stamps, through the Collector and subject to time limits). The operator does not refund face value itself.

## 5. Notaries Act and IT Act checklist

- [ ] Every "Notarise" surface says "in person". There is no video, remote or "instant" wording.
- [ ] No notary seal or signature images anywhere.
- [ ] The partner notary's details appear only with their written consent, and only the facts listed in §3 for advocates.
- [ ] Drafting pages state the First Schedule exclusions in plain language (§2.3).
- [ ] NRI pages explain execution abroad: before an Indian consular officer, or before a foreign notary with apostille or legalisation as required, followed by stamping in India within the time allowed by law. The final word goes to the receiving authority.

---

## 6. DPDP Act 2023 and DPDP Rules 2025

The Data Fiduciary is **Shree Krishna Non Judicial Stamp** (proprietor Ranjeet Yadav). It is not a Significant Data Fiduciary. In Phase 1 there is **no website database**. Enquiry data exists only in the admin mailbox, the optional archive mailbox (BCC) and the owner's WhatsApp alert chat. **Sanity holds no personal data** and is not a processor of enquiry data.

### 6.1 Personal data inventory

| Data | Where collected | Purpose | Where it ends up | Processors |
|---|---|---|---|---|
| Name, phone, email (optional), preferred contact and language | All forms | Respond to the request, call back | Admin mailbox, archive mailbox, admin WhatsApp chat | Resend, Meta, Vercel (transit) |
| District / country of residence, time zone | All forms | Routing, call-back time | Admin and archive mailboxes | Resend |
| Applicant's relation, relative's name, gender, address (one free-text box; client request 2026-12) | e-bond-paper, notarise-now, document-drafting, affidavit, meeseva-application, pan-card | Papers in the applicant's name; vendor register fields for the stamp sale | Admin and archive mailboxes | Resend |
| Organisation and representative details | e-bond-paper (organisation) | Same | Admin and archive mailboxes | Resend |
| Each party's name, relation, relative's name, age, residential address (no Aadhaar or other ID numbers; client decision 2026-12, option A) | document-drafting, advocate-notice (the first party's name is also the requester's name there) | Prepare the draft or brief the advocate with the correct party details | Admin and archive mailboxes | Resend |
| Food Security Card (ration card) number, optional (client request 2026-12; Aadhaar-like values are refused) | meeseva-application | Prepare the MeeSeva paperwork | Admin and archive mailboxes | Resend |
| Free-text facts about a matter | drafting, affidavit, advocate services | Prepare the document / brief the advocate | Admin and archive mailboxes | Resend |
| Consent proof (timestamp, policy version, notice hash, opt-ins) | All forms | Demonstrate consent (s.6(10)) | Admin and archive mailboxes (in each alert email) | Resend |
| Customer acknowledgement | Forms with an email or WhatsApp opt-in | Confirm receipt | Customer's own inbox / WhatsApp | Resend, Meta |
| IP address | All forms | Bot protection and rate limiting | **Not stored.** Sent to Cloudflare for Turnstile; HMAC in Redis ≤ 24 h | Cloudflare, Upstash |
| Usage data (pages, device type, approximate location, PII-free events) | All pages, production only | Site statistics | Google Analytics 4 (first-party `_ga` cookie; ad storage denied) | Google |

**Not collected:** Aadhaar, PAN, passport, voter ID or bank numbers (inputs are blocked and free text is screened); ID scans or any files; health data (forms warn users not to enter it); children's data (the age confirmation is required).

### 6.2 Short notice (rendered directly above the consent checkboxes on every form)

> **How we use your details.** We use your name, phone number, email (if given), location and the details you enter only to respond to this request: to call you back, prepare your documents, book a notary appointment, or pass your request to an independent advocate, and to keep records required by law. We share them only with our service providers: Resend (email), Meta WhatsApp (messages, only if you opt in), Cloudflare (spam protection), Upstash (abuse prevention) and Vercel (hosting). Google Analytics receives anonymous usage statistics only, never your form details. Some of these providers process data outside India. **Please do not enter Aadhaar, PAN, bank or medical details.** You can withdraw consent, or ask us to correct or erase your data, at any time by writing to support@telanganaenotary.com or using our [Grievance page](/legal/grievance). You can also complain to the Data Protection Board of India. [Full Privacy Notice](/legal/privacy)

### 6.3 Consent controls (exact labels)

- **Required:** ☐ *I am 18 or older. I have read the Privacy Notice and consent to Shree Krishna Non Judicial Stamp (Telangana eNotary) processing the details above for this request.*
- **Optional, unticked:** ☐ *Send me updates about this request on WhatsApp at the number above. You can reply STOP at any time.*

Recorded proof (in every admin alert email and its archive BCC copy): `accepted`, server `timestamp` (UTC ISO), `policyVersion`, `noticeTextSha256` (hash of the exact §6.2 + §6.3 strings rendered), `whatsappOptIn`, `bciAcknowledged`.

Withdrawal is as easy as giving consent: an email to `support@telanganaenotary.com`, the Grievance page, or "STOP" on WhatsApp for messaging consent (handled automatically by `/api/whatsapp/webhook`).

### 6.4 Erasure process (manual, owner)

1. Request received (email or grievance page). Verify the requester by calling back the phone number given in the enquiry, and acknowledge within 48 hours.
2. Search the **admin mailbox** and the **archive mailbox** for the `TEN-…` ref (or the phone number). Delete every matching message, then empty the mailbox trash.
3. Delete the matching alert message(s) in the owner's WhatsApp chat with the business number.
4. Upstash keys hold only hashes and expire within 24 hours, so no action is needed. GA4 holds no form data.
5. Reply to the requester confirming erasure, within 7 days of verification.

DPDP Rules 2025, Rule 8(3) (one-year retention of processing logs) commences on 13 May 2027. Until then an erasure request deletes every copy. Counsel will advise on Rule 8(3) handling before that date (§10 Q6). Phase 2's database will keep a PII-free processing stub (docs/07).

### 6.5 Retention hygiene (manual, monthly, owner)

| Store | Rule | How |
|---|---|---|
| Admin mailbox | Leads not converted (label `TEN/Closed` without `TEN/Completed`): delete **6 months** after closing. Completed engagements: delete **24 months** after completion (consumer-claim limitation period) | Monthly mailbox search by label and date (e.g. `label:TEN/Closed older_than:6m`) |
| Archive mailbox (`ADMIN_ARCHIVE_EMAIL`) | Delete messages older than **24 months**. Erasure requests per §6.4 | Monthly search `older_than:24m` |
| Owner's WhatsApp alert chat | Disappearing messages set to **90 days** on the chat with the business number | One-time setting |
| Upstash Redis | ≤ 24 h TTL, hashes only | Automatic |
| Vercel runtime logs | 1 hour (Hobby), PII-free by design | Automatic |
| GA4 | Data retention set to **2 months**; no form data | One-time setting |
| Resend / Meta | Per each provider's retention; no content export is kept | — |

### 6.6 Security safeguards (Rule 6 alignment)

Encryption in transit (HTTPS/HSTS) and at rest (vendor-managed); secrets only in server env vars; access to both mailboxes limited to the owner; 2-step verification on Google (both mailboxes), Sanity, Vercel, Resend, Meta and Razorpay accounts; no mailbox auto-forwarding; PII-free logs and analytics; Aadhaar/PAN input blocking; quarterly secret rotation; this document as the written policy.

### 6.7 Personal data breach response

1. Contain: change mailbox passwords and revoke sessions; rotate the Resend, WhatsApp and Upstash secrets.
2. Assess the affected enquiries from the mailboxes (count and data types).
3. **Intimate the Data Protection Board without delay, and give a detailed report within 72 hours.**
4. Inform affected Data Principals without delay: what happened, the likely impact, what we did, what they can do, and a contact.
5. Record the incident in a private log kept outside the website and outside Sanity.

### 6.8 Full Privacy Notice (`/legal/privacy`), required sections

Who we are (fiduciary, address, `support@telanganaenotary.com` email) · data we collect (table §6.1) · purposes · legal basis (consent; legitimate uses under s.7 where applicable) · processors and cross-border processing (Resend, Meta, Cloudflare, Upstash, Vercel, Google Analytics; data may be processed outside India) · analytics (GA4 with a first-party `_ga` cookie, ads and Google Signals off, no form data, 2-month retention, block or clear in browser settings) · retention (§6.5) · your rights: access, correction, completion, update, erasure, grievance redressal, nomination (ss.11–14) · how to withdraw consent · children (service for 18+ only) · security · breach notification · grievance contact (§7) · complaint to the Data Protection Board of India · version and effective date.

---

## 7. Consumer Protection (E-Commerce) Rules 2020 checklist

- [ ] Seller identity on About, Contact and the footer: legal name, proprietor, full office address, business email, business phone (not personal), GSTIN if registered.
- [ ] **Grievance Officer** on `/legal/grievance` and in the footer: name, designation, email `support@telanganaenotary.com`, office address. "We acknowledge complaints within 48 hours and resolve them within one month."
- [ ] Price breakdown per service: Government charges | Service charge | Advocate or notary fee (paid to them), in INR including taxes where applicable.
- [ ] Refund and cancellation policy (`/legal/refund-policy`): service charges refundable in full before work starts and pro-rata after drafting starts; non-refundable after delivery, notarisation or filing; government charges per statutory procedures only; advocate fees per the advocate's terms; refunds go to the original payment method within 7 working days of approval.
- [ ] Service delivery policy (`/legal/service-delivery`, Razorpay's "shipping" requirement): no physical shipping by default; collection at the office; drafts by email; indicative timelines only.
- [ ] Terms of Service (`/legal/terms`): scope of services, no guarantee of outcome, user responsibilities (truthful information), limitation of liability, governing law (India), jurisdiction (courts at Komaram Bheem Asifabad / Telangana, per counsel).
- [ ] No fake reviews, no manipulated prices, no pre-ticked consent, no false urgency.

## 8. Razorpay KYC readiness

| Requirement | Where |
|---|---|
| Live HTTPS site on the business domain with working navigation | Production by Day 5 (legal pages ship first) |
| About Us with the business description matching the KYC business type | `/about` |
| Contact Us: registered address, business email, business phone, hours | `/contact` |
| Terms and Conditions | `/legal/terms` |
| Privacy Policy | `/legal/privacy` |
| Refund and Cancellation Policy | `/legal/refund-policy` |
| Shipping / Delivery Policy | `/legal/service-delivery` |
| Prices visible in INR | Service fee panels |
| Business category | "Services: documentation / legal support". Confirm with Razorpay. Recommend collecting **stamp face value at the counter** (cash/UPI), and using Razorpay links only for service charges, to avoid processing government dues through the gateway (§10 Q3) |

## 9. Government-affiliation rules

- [ ] No Ashoka emblem, Satyameva Jayate, Telangana state emblem or Kakatiya arch, and no department logos or screenshots showing them. The stamp-portal photo is internal reference only and is never published.
- [ ] No "Govt", "Official", "Department", "Authorised by Government", "MeeSeva Portal" wording (unless an authorised-centre ID is displayed).
- [ ] Links to official portals are labelled "official website (opens the Government site)". `rel="noopener"`.

---

## 10. Questions for counsel and owner (answer by Day 10)

1. Does the stamp-vendor licence permit charging a separate service fee for drafting or coordination alongside stamp sales?
2. Is the advocate referral arrangement free of fee-sharing? Should advocate fees be paid only to the advocate's own account?
3. Can government charges (stamp face value, MeeSeva fees) be collected through the operator's Razorpay account, or only at the counter?
4. Is the operator an authorised MeeSeva centre? (This changes §2.3 copy.)
5. Is "Telangana eNotary" acceptable as a brand given the Emblems and Names Act 1950? Is the disclaimer sufficient?
6. Confirm the 6- and 24-month mailbox retention periods, and how to meet Rule 8(3) (one-year processing logs, from 13 May 2027) when Phase 1 has no database.
7. Jurisdiction clause for the Terms.
8. Is a consent banner needed for GA4 running with analytics storage granted (first-party `_ga` cookie, all ad storage denied, no form data, disclosed in the Privacy Notice from version 2026-12-30)? If yes, set `analytics_storage` back to denied by default and update it from the banner.
