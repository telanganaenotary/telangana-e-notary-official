---
inclusion: always
---

# Product: Telangana eNotary

## Identity

| Item | Value |
|---|---|
| Brand | **Telangana eNotary** (wordmark `TELANGANA eNOTARY`) |
| Domain | `https://telanganaenotary.com` (canonical, apex, HTTPS only) |
| Operator (legal seller) | **Shree Krishna Non Judicial Stamp**, proprietor Ranjeet Yadav |
| Office | Near Rajiv Nagar Board, opposite Forest Office, Sirpur Kagaznagar, Komaram Bheem Asifabad district, Telangana (PIN to be confirmed) |
| Launch | Production live by **Thursday 31 December 2026** |
| Phase 1 nature | Static-first (SSG + on-demand ISR) lead-generation and enquiry website on **Vercel Hobby**. No database: enquiries go to the owner as an admin email (plus an optional archive BCC) and an admin WhatsApp alert. Payments are offline Razorpay Payment Links sent by the admin after a consultation. |
| Phase 1 running cost | ₹0/month platform cost (Vercel Hobby, Sanity Free, Upstash/Resend/Turnstile/GA4 free tiers). WhatsApp is the only metered item (~₹0.14 per message) |

The brand name contains "eNotary". India has no legal framework for remote or online notarisation, so every surface that mentions notarisation must say that notarial acts happen **in person before a Notary appointed under the Notaries Act, 1952**. See `docs/05-INDIAN-LAW-COMPLIANCE.md`.

## What the product is and is not

- It **is** an independent private service-assistance website. It helps people pick the right document, prepare drafts, buy non-judicial stamp paper from a licensed vendor, book in-person notarisation, get MeeSeva paperwork ready, and reach independent advocates.
- It **is not** a Government of Telangana website, a MeeSeva portal, a Notary office, a law firm, or an e-stamp issuer. It never issues, prints or "generates" official stamp paper, seals or certificates online.

## The 9 core services (fixed set; order is the homepage card order)

| # | `serviceKey` / slug | Card title (owner-editable in Sanity) | Mandatory sub-label (static, not editable) | Phase 1 conversion |
|---|---|---|---|---|
| 1 | `e-bond-paper` | Generate estamp paper / bond paper | Request non-judicial stamp paper from a licensed stamp vendor. Not generated online. | Stamp request form that mirrors the Telangana Registration & Stamps "Sale of Stamps" vendor screen |
| 2 | `notarise-now` | Notarise Now | Book in-person notarisation. No online notarisation. | Appointment request |
| 3 | `document-drafting` | Generate Document | Draft preparation for deeds and agreements, including documents for NRIs | Drafting enquiry linked to a catalogue item |
| 4 | `affidavit` | Affidavit | Affidavit titles for India and NRIs, grouped by purpose | Affidavit enquiry linked to a catalogue item |
| 5 | `meeseva-application` | MeeSeva Application | Paperwork help for MeeSeva services across departments. Applications are filed through official MeeSeva channels. | Interactive document checklist that must be completed before the form submits |
| 6 | `legal-suggestion` | Legal Suggestion | Request a consultation with an independent advocate. Not legal advice. | Consultation request after the BCI acknowledgement |
| 7 | `hire-an-advocate` | Hire an Advocate | Connect with an independent advocate. No ratings or rankings. | Consultation request after the BCI acknowledgement |
| 8 | `advocate-notice` | General Notice by Advocate | Legal or public notice drafted and issued only by an advocate after their review | Notice request after the BCI acknowledgement |
| 9 | `pan-card` | NSDL PAN Card | Support and guidance for new PAN and PAN correction. Not affiliated with NSDL (Protean) or the Income Tax Department. | PAN enquiry: new PAN or correction, individual or business. Never a PAN, Aadhaar or OTP value |

Slugs and `serviceKey`s are code constants. They never change in the CMS. Changing one means a code change plus a 308 redirect.

**No sub-service counts (owner decision 2026-12-23).** The site never shows how many titles, categories, departments or MeeSeva services sit inside the core services: no "24 services", "150+", "14 categories" or "N results". "9 core services" is allowed. The MeeSeva checklist progress line ("3 of 7 documents answered") is allowed, because it tracks the visitor's own form. `tests/unit/no-catalogue-counts.test.ts` guards the copy.

## Target personas

1. **Local citizen** (Sirpur Kagaznagar, Komaram Bheem Asifabad, Mancherial, Bellampalli, Asifabad). Uses an entry-level Android phone on 4G, reads Telugu, Hindi, Urdu or basic English, and usually needs stamp paper, a rental agreement, an affidavit for school or MeeSeva, or notarisation. Needs: plain language, big tap targets, confidence that nothing is "official" when it isn't, and a call back.
2. **MeeSeva applicant.** Wants to know exactly which papers to bring before visiting. Needs: a per-department checklist they can tick off, and "I don't have this" help.
3. **NRI / overseas Indian** (US, UK, UAE and the Gulf, Australia, Canada, Singapore). Has property or family in Telangana and needs a POA, relinquishment, affidavit, or a consular or apostille path. Needs: international phone input, time-zone-aware call-back windows, and clear execution-abroad guidance.
4. **Small business or landlord.** Needs partnership deeds, rent or lease agreements, and notices.
5. **Owner/admin** (single operator, mostly on a phone). Gets an instant WhatsApp and email alert for each enquiry, tracks enquiries with mailbox labels (Phase 2 adds a dashboard), sends Razorpay links by hand, and updates the 9 service pages in Studio.

## Sanity CMS ownership boundary (strict: 1 responsibility, zero PII)

Sanity runs on the **Free plan** with **public** datasets (`production`, `development`). Public datasets are readable by anyone, so Sanity holds **only public website content**.

| Lives in Sanity (public dataset, public content only) | Lives in code (`src/data/*`, `src/content/en/*`) |
|---|---|
| `coreService` × 9: title, slug (read-only), descriptions, turnaround, fee guidance, required proofs, FAQs, active/paused, display order, per-service SEO | Homepage hero and trust copy, About, Contact, all legal pages and disclaimers, the per-service statutory sub-labels and compliance notes, header/footer service labels |
| — | 300+ affidavit catalogue, 150+ deed/agreement catalogue, 20 NRI titles, 9-department MeeSeva directory and checklists, stamp denominations and categories, business identity |

| Enquiry data (PII) lives in | Never in |
|---|---|
| The admin alert email (`ADMIN_ALERT_EMAIL`), the optional archive mailbox (`ADMIN_ARCHIVE_EMAIL` BCC), and the owner's WhatsApp alert chat | Sanity, Vercel logs, GA4, the repository, CI artifacts |

Sanity has exactly one document type: `coreService`. There is no `enquiry` schema, no Enquiry Tracker, and no Sanity write token in the website. A request to move statutory copy into the CMS, or to store anything non-public in Sanity, needs explicit owner sign-off. CMS edits bypass legal review, and the datasets are public.

## Non-negotiable guardrails

1. **No government impersonation.** No State Emblem of India, no Telangana Government logo, no "Official", "Govt", "Department" or "Authorised by Government" wording. There is no top non-affiliation strip on any page (owner decision: do not re-add it). The footer on every public page carries the full non-affiliation disclaimer, and emails keep the one-line non-affiliation text.
2. **Owner's personal mobile/WhatsApp number never appears** in the DOM, metadata, JSON-LD, OG images, emails sent to customers, source code, docs, or logs. No `wa.me` or `api.whatsapp.com/send` links. It exists only as a server-side env var used as the admin alert recipient.
3. **No Aadhaar collection and no file uploads in Phase 1.** No Aadhaar number, VID, PAN, passport number, or ID scans. Checklists may *mention* Aadhaar as a document to bring.
4. **BCI Rule 36.** No solicitation, superlatives, testimonials, ratings, rankings, success rates, "best/top/expert/No.1/guaranteed". Advocate-related content sits behind a user-initiated acknowledgement.
5. **No legal advice by the operator.** "Legal Suggestion" is a consultation request routed to an independent advocate.
6. **Stamp duty is a government charge at face value.** It is shown separately from any service charge and never marked up.
7. **DPDP Act 2023.** Granular consent, notice before collection, named processors (Resend, Meta, Cloudflare, Upstash, Vercel, Google Analytics for anonymous usage only), manual retention hygiene of the admin mailboxes and WhatsApp chat, an erasure process, and a grievance officer.
8. **Zero lead loss.** An enquiry reports success only if at least one real-time admin channel (email or WhatsApp) accepted it. Otherwise the user gets a 503 with a copyable summary.
9. **Consumer Protection (E-Commerce) Rules 2020.** Seller identity, grievance officer, price breakdown, refund policy, no dark patterns.
10. **₹0 platform budget on Vercel Hobby.** No Edge Middleware, no serverless work on public page views, no Vercel image optimisation, no cron jobs (see `tech.md` §8).

## Open decisions that need owner input (blockers are marked ⛔)

- ⛔ Public **business** contact number for Contact, Razorpay KYC and Google Business Profile. It must be a separate number (second SIM or virtual number), not the personal one.
- ⛔ Is the operator an **authorised MeeSeva franchise/centre**? This changes the MeeSeva copy.
- ⛔ Names, enrolment numbers and written consent of partner **advocates** and the **notary** before any profile is shown.
- ⛔ Grievance officer name and designation (can be the proprietor) plus a grievance email.
- GSTIN (display it if registered).
- Office hours (assumed Mon–Sat 10:00 AM to 9:00 PM IST).
- Accepts the **Vercel Hobby non-commercial-use caveat** for launch, and the upgrade triggers in `docs/01` §9.
- A dedicated archive mailbox for `ADMIN_ARCHIVE_EMAIL` (recommended).
