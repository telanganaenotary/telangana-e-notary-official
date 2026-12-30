# 04 · Security, Anti-Abuse, Notifications and Zero-Lead-Loss Reliability

## 1. Threat model (Phase 1)

| Asset | Threat | Primary controls |
|---|---|---|
| Enquiry PII (admin inbox, archive mailbox, admin WhatsApp chat) | Mailbox compromise; forwarding; over-retention | 2-step verification on both mailboxes, a dedicated archive mailbox, no auto-forwarding, manual retention hygiene (docs/05 §6.5) |
| Service content in Sanity (public) | Defacement via a stolen editor session; webhook forgery | Studio on a separate origin, strict CORS, 2-step verification on the Sanity login, HMAC webhook, schema validation, static statutory copy |
| Owner's personal WhatsApp number | Leakage via DOM, JSON-LD, logs or emails | Server-only env var, forbidden-pattern scan of the build output, logger allowlist |
| WhatsApp budget | Cost-bombing via scripted submissions with victim numbers | Turnstile, rate limits, opt-in, India-only allowlist, per-phone and daily caps, kill switch |
| Vercel Hobby allotments | Invocation floods leading to a project pause | Static public routes, static unknown-slug redirects, rate limits, global breaker, Attack Challenge Mode (tech.md §8) |
| Admin attention | Spam floods | Honeypot, timing trap, Turnstile, dedup, global circuit breaker |
| Leads | Silent loss on vendor failure | Two-stage dispatch, ≥1 admin channel rule, idempotency, 503 summary fallback |

---

## 2. Sanity (Free plan, public datasets, public content only)

### 2.1 Project setup

| Setting | Value |
|---|---|
| Plan | **Free** (₹0) |
| Datasets | `production` and `development`, both **public**. Preview and local builds use `development` |
| Content | Only the 8 `coreService` documents. No PII, no assets, no other document types (CI-enforced, docs/03 §2.4–2.5) |
| CORS origins | `https://studio.telanganaenotary.com` (credentials **on**), `http://localhost:3000` (credentials on, for development). **Do not add** `https://telanganaenotary.com`: public pages never call Sanity from the browser, and keeping the apex off the credentialed list stops public-page scripts from acting as the editor |
| Members | Owner = Administrator (Google login with 2-step verification). Developer = Administrator **until handover (Day 15)**, then removed or downgraded to Viewer. The Free plan has 2 roles (Administrator, Viewer) |
| Tokens | **None** for the website. Reads are anonymous. Seeding uses `npx sanity exec scripts/seed-core-services.ts --with-user-token` (the developer's own login) |
| GROQ webhooks | 2 (the Free plan limit): `core-services-revalidate` on `production` → production URL, and on `development` → a Preview URL |

### 2.2 Client configuration (server, `src/lib/adapters/sanity/client.ts`)

```ts
import 'server-only';
import { createClient } from 'next-sanity';
export const readClient = createClient({
  projectId, dataset, apiVersion: '2026-12-01',
  useCdn: false,                 // fresh reads right after webhook revalidation (finding A10)
  perspective: 'published',      // defence in depth: drafts are never shown
  stega: false,                  // no visual editing in Phase 1
  requestTagPrefix: 'web',
  // no token: public dataset, public content
});
```

No `defineLive` or `<SanityLive>` in Phase 1. Live mode needs browser connections, and content changes are handled by webhooks. Volume: about 11 uncached reads per publish plus about 11 per day from `cacheLife('days')`, far below the Free plan's 250,000 API requests per month.

---
## 3. Webhook verification (`POST /api/revalidate`)

1. Accept only `POST` with `content-type: application/json` and a body of at most 16 KB (read with a byte limit).
2. `const { isValidSignature, body } = await parseBody<Projection>(req, env.SANITY_WEBHOOK_SECRET, true)` from `next-sanity/webhook`. The third argument waits for Content Lake eventual consistency before revalidating.
3. `isValidSignature !== true` → `401 {}`. Log `webhook.rejected` with reason `signature`.
4. Parse `t=` from `sanity-webhook-signature`. If `|now − t| > 300 s`, return 401 with reason `stale` (replay guard).
5. Zod-parse `{ _id, _type: 'coreService', key: z.enum(SERVICE_KEYS) }`. Anything else returns 400.
6. `revalidateTag('core-services', { expire: 0 })` and `revalidateTag(\`core-service:${key}\`, { expire: 0 })`.
7. `200 { revalidated: [...] }`. The handler never echoes the request body.

Without a configured secret, the route returns 503 in every environment and logs `webhook.unconfigured`. The route exports `maxDuration = 15` and imports only `next/*`, `next-sanity/webhook` and `src/lib/**`.

---

## 4. Anti-abuse pipeline (`POST /api/enquiry`)

### 4.1 Order of checks

`size/type/origin → idempotency replay → Zod parse + sanitise → honeypot + timing → Turnstile → rate limits → dedup → dispatch`

- **Origin check**: `Origin` must equal `NEXT_PUBLIC_SITE_URL` (plus `http://localhost:3000` in development). Otherwise 403.
- **Honeypot**: hidden `website` field (`hp`), placed off-screen with `tabindex=-1` and `autocomplete=off`, and labelled for screen readers as "Leave this empty". A non-empty value gets a fake 200, so bots learn nothing.
- **Timing trap**: `elapsedMs < 2500` gets a fake 200.

### 4.2 Cloudflare Turnstile

| Item | Spec |
|---|---|
| Widget | `@marsidev/react-turnstile`, `appearance: 'interaction-only'`, `size: 'flexible'`, `action: 'enq_' + serviceKey` with hyphens replaced (≤32 chars, `[a-z0-9_-]`), `language: 'auto'`. Rendered when the form enters the viewport |
| Server verify | Native `fetch` `POST https://challenges.cloudflare.com/turnstile/v0/siteverify` (form-encoded) with `secret`, `response`, `idempotency_key = meta.idempotencyKey`. `AbortSignal.timeout(4000)`. No SDK |
| Accept only if | `success === true`, `action` matches, `hostname ∈ {telanganaenotary.com, localhost}`, `challenge_ts` younger than 300 s |
| `timeout-or-duplicate` | 403 `forbidden`. The client resets the widget and shows "Please complete the check again" |
| Network failure | Returns `'unverified_outage'`. Processing continues (zero lead loss), customer WhatsApp is skipped, and the tighter outage rate policy applies |
| Local dev | Test site key `1x00000000000000000000AA`, secret `1x0000000000000000000000000000000AA`. Returns `'test'` |

### 4.3 Rate limits (Upstash sliding window, region `ap-south-1`, `analytics: false`)

| Policy | Key | Limit |
|---|---|---|
| per IP | `rl:ip:{hmac(ip)}` | 5 / 10 min and 20 / 24 h |
| per phone | `rl:ph:{hmac(e164)}` | 3 / 24 h |
| per email | `rl:em:{hmac(email)}` | 3 / 24 h |
| global breaker | `rl:global` | 300 / 1 h (raise if legitimate volume grows) |
| Turnstile outage mode | `rl:ip:outage:{hmac(ip)}` | 2 / 1 h |

The client IP comes from `x-forwarded-for` (first value), which Vercel sets. Keys are HMACed with `LOG_HASH_SECRET`, so Redis stores no raw PII. An Upstash error **fails open** (`degraded: true`) and logs `ratelimit.degraded`. A 429 response includes `Retry-After` and the copyable summary.

### 4.4 Dedup and idempotency

| Store | Key | TTL | Value | Purpose |
|---|---|---|---|---|
| Idempotency | `idem:{uuid}` | 24 h | serialised 200 response | Client retries after a timeout return the same `ref`. Only 200s are stored |
| Dedup | `dd:{hmac(e164 + service + sha256(canonicalJSON(details)))}` | 5 min | `ref` | Double-taps and re-submits return `200 duplicate` with the original ref, with no second notification |

Local development uses the in-memory `KeyValueStore` and `RateLimiter` adapters automatically when the Upstash env vars are missing. Production fails the env check without them.

---

## 5. Static route- and host-scoped CSP, security headers and redirects

Everything is defined in `next.config.ts` (`headers()`, `redirects()`, `images`). There is **no `proxy.ts` or middleware**, so the Hobby budget sees 0 middleware invocations. The order matters: **the last matching rule wins for the same key**, so the Studio rules come after the public rule. The public `source` also excludes `studio`.

```ts
const isDev = process.env.NODE_ENV === 'development';
const STUDIO_HOST = 'studio.telanganaenotary.com';

// GA4 hosts: the three approved origins + https://*.google.com, which Google's CSP guide
// ("Google Analytics without Ads features") lists for connect-src (collection endpoints such as
// region1.analytics.google.com). No Ads/DoubleClick hosts: Google Signals and ad features are off.
const GA_SCRIPT = 'https://www.googletagmanager.com';
const GA_HOSTS = 'https://www.googletagmanager.com https://www.google-analytics.com https://*.google-analytics.com';

const publicCsp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com ${GA_SCRIPT}${isDev ? " 'unsafe-eval'" : ''}`,  // inline RSC payload + consent-default scripts need 'unsafe-inline' on static pages
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: ${GA_HOSTS}`,
  "font-src 'self'",
  `connect-src 'self' https://challenges.cloudflare.com ${GA_HOSTS} https://*.google.com`,
  "frame-src https://challenges.cloudflare.com",
  "worker-src 'self' blob:",
  "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'none'",
  "upgrade-insecure-requests",
].join('; ');

const studioCsp = [                                                                // no analytics hosts on the Studio origin
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''}`,          // add 'unsafe-eval' in prod ONLY if a Studio CSP violation proves it is needed
  "style-src 'self' 'unsafe-inline'",                                             // styled-components
  "img-src 'self' data: blob: https://cdn.sanity.io https://lh3.googleusercontent.com https://avatars.githubusercontent.com",
  "font-src 'self' data:",
  "connect-src 'self' https://*.api.sanity.io wss://*.api.sanity.io https://api.sanity.io",
  "frame-src 'self'", "object-src 'none'", "base-uri 'self'", "form-action 'self' https://api.sanity.io",
  "frame-ancestors 'none'", "upgrade-insecure-requests",
].join('; ');

const common = [
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()' },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  { key: 'X-Frame-Options', value: 'DENY' },
];

images: { unoptimized: true },     // 0 Vercel image-optimisation transforms (tech.md §8)

headers: async () => [
  { source: '/:path*', headers: common },
  { source: '/((?!studio).*)', headers: [{ key: 'Content-Security-Policy', value: publicCsp }] },
  // Studio host: noindex on every path. Placed BEFORE the /studio rule so that /studio keeps the
  // stricter 'noindex, nofollow, noarchive' (last match wins for the same key).
  { source: '/:path*', has: [{ type: 'host', value: STUDIO_HOST }], headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] },
  { source: '/studio/:path*', headers: [
      { key: 'Content-Security-Policy', value: studioCsp },
      { key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive' },
      { key: 'Cache-Control', value: 'private, no-store' } ] },
  { source: '/api/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }, { key: 'Cache-Control', value: 'no-store' }] },
],

redirects: async () => [
  // ADR-05: Studio lives only on the studio host
  { source: '/studio/:path*', has: [{ type: 'host', value: 'telanganaenotary.com' }], destination: `https://${STUDIO_HOST}/studio/:path*`, permanent: true },
  // The owner can open https://studio.telanganaenotary.com directly. Must come BEFORE the catch-all below,
  // which would otherwise send the studio root to the apex home page.
  { source: '/', has: [{ type: 'host', value: STUDIO_HOST }], destination: `https://${STUDIO_HOST}/studio`, permanent: true },
  { source: '/:path((?!studio|_next|favicon.ico|icon.svg).*)', has: [{ type: 'host', value: STUDIO_HOST }], destination: 'https://telanganaenotary.com/:path', permanent: true },
  { source: '/:path*', has: [{ type: 'host', value: 'www.telanganaenotary.com' }], destination: 'https://telanganaenotary.com/:path*', permanent: true },
  // A12: unknown dynamic params never reach a function (allowlists generated from the same constants; docs/06 §4.1)
  ...unknownParamRedirects(),
],
```

XSS hygiene on public pages: no user content is ever rendered. JSON-LD is serialised with `JSON.stringify(obj).replace(/</g, '\\u003c')` in the single allowed `dangerouslySetInnerHTML`. Portable Text renders through `@portabletext/react` with no custom HTML serializers, and the schema has no link annotations. The only third-party script origins on public pages are Cloudflare Turnstile and Google Tag Manager (GA4). Adding any other needs an ADR.

---

## 6. Input sanitisation rules (`src/lib/domain/enquiry/sanitize.ts`)

`sanitizeText(input, { multiline })` runs in this order:
1. `String(input).normalize('NFC')`.
2. Remove C0/C1 control characters, keeping `\n` only when `multiline`.
3. Remove bidi override and isolate characters (U+202A–U+202E, U+2066–U+2069) and U+200B, U+2060, U+FEFF. **Keep ZWNJ/ZWJ (U+200C/U+200D)**, because Telugu and Devanagari conjuncts need them.
4. Collapse runs of spaces and tabs to one space. Collapse 3 or more newlines to 2. Trim.
5. Enforce the schema `max` (Zod).

Channel encoders:

| Channel | Encoder | Rules |
|---|---|---|
| HTML email | React Email JSX (auto-escaped) | Never `dangerouslySetInnerHTML`. URLs typed by users render as plain text (no auto-linking). The subject has CR/LF stripped and is at most 120 chars |
| WhatsApp template param | `sanitizeTemplateParam(s, { max, fallback })` (`src/lib/domain/whatsapp/templates.ts`) | Replace every control character (`\r`, `\n`, `\t` included) with a space; strip bidi/zero-width characters and `{{` / `}}`; collapse every whitespace run to one space (**error 132018**: newline, tab or more than 4 consecutive spaces); trim; truncate to `max` (name and service 80, details 200) with `…`; empty becomes the fallback (`Not provided`; `General Notary Enquiry` for the service; `No additional details provided` for details), because empty parameters are rejected |
| Plain-text summary (503 / mailto) | `toSummary()` | `Label: value` lines, at most 3,000 chars. The mailto body is URL-encoded and capped at 1,800 chars, with a note to paste the rest if truncated |
| GA4 event params | `track()` allowlist | Only `service`, `state`, `department`, `kind`, `metric`, `value`, `rating`, `area`, `network` (each validated against an enum or number), `link_path` (internal route pattern, no query or hash) and `button_label` (letters-and-hyphens slug, no digits). Anything else is dropped (§10.2) |

---

## 7. Email (Resend) and the ₹0 enquiry ledger

| Item | Spec |
|---|---|
| Sending domain | `mail.telanganaenotary.com`. SPF and DKIM per Resend. DMARC `p=none; rua=mailto:dmarc@telanganaenotary.com` at launch, moving to `p=quarantine` after 14 clean days |
| From / Reply-To | `Telangana eNotary <noreply@mail.telanganaenotary.com>`. The admin email's Reply-To is the customer's email when given. The customer email's Reply-To is `support@telanganaenotary.com` |
| Recipients | Admin alert: `to = ADMIN_ALERT_EMAIL` (1–3 addresses); **`bcc = ADMIN_ARCHIVE_EMAIL` when set**. Customer ack: the customer only, never a BCC |
| Idempotency | `Idempotency-Key: {ref}:{template}` |
| Timeout | Stage 1 admin email `AbortSignal.timeout(7000)`; Stage 2 customer email `7000` |
| Templates | `admin-enquiry.tsx` and `customer-ack.tsx` (React Email, HTML and plain-text parts) |

**Archive ledger (`ADMIN_ARCHIVE_EMAIL`)**
- Use a **dedicated mailbox** (for example a separate free Gmail account) that is used for nothing else. Turn on 2-step verification, turn off auto-forwarding, and add a filter that applies the label `TEN/Archive` and never sends to spam.
- It is append-only **by policy**: emails are not edited or moved. They are deleted only under the retention schedule or an erasure request (docs/05 §6.4–6.5). A free mailbox cannot technically enforce immutability; Google Workspace Vault can, if the owner upgrades later.
- Because the BCC is part of the same send, the archive is **not** an independent channel. If Resend fails, the archive gets nothing. The admin WhatsApp alert remains the independent channel.
- Resend may count the BCC recipient toward the free-tier daily quota. Check this on Day 7 and adjust the "enquiries per day" ceiling in docs/01 §9.

**admin-enquiry**
- Subject: `[{ref}] New {serviceTitle} request · {district or country}`. No customer name, because subjects show on lock screens. The `[TEN-…]` prefix makes mailbox search and labels work.
- Body: ref, submitted time (IST), service; a contact block (name, phone in international format, email, preferred contact and language, residency); every summary line; **consent proof** (policy version, notice hash, timestamp, BCI acknowledgement); `Customer WhatsApp opt-in: Yes/No`; Turnstile state.
- The body has **no** WhatsApp delivery status. The admin email and the admin WhatsApp alert are sent in parallel inside the Stage 1 `Promise.allSettled`, so the email cannot know the WhatsApp result when it is rendered. Delivery outcomes are visible only in the server logs (§10.1).
- Footer: "Internal record. Contains personal data. Do not forward. Delete per the retention schedule."

**customer-ack** (Stage 2, only after a 200)
- Subject: `We received your request {ref} · Telangana eNotary`.
- Body: greeting by first name; ref; service; "What happens next: we will call you during office hours (Mon–Sat, 10:00 AM to 9:00 PM IST). No payment is taken on this website; if a fee applies, we send a secure Razorpay payment link after speaking with you."; office address; the non-affiliation line; privacy notice link; "To withdraw consent or ask us to delete your data, reply to this email or write to support@telanganaenotary.com."
- No marketing content and no legal advice.

---

## 8. Meta WhatsApp Cloud API (native `fetch`, no SDK)

### 8.1 Account setup (start Day 1; this is a long-lead item)

1. Meta Business verification for "Shree Krishna Non Judicial Stamp".
2. WhatsApp Business Account with a **dedicated business sender number**. It must not be the owner's personal number, and it cannot also run the regular WhatsApp app unless Coexistence onboarding is used.
3. Display name "Telangana eNotary" (Meta reviews it against the website).
4. A System User with the `whatsapp_business_messaging` permission and a non-expiring token (`WHATSAPP_ACCESS_TOKEN`). Pin `WHATSAPP_API_VERSION` (default `v25.0`) to a stable version.
5. The owner messages the business number once and opts in to alerts (consent record kept).
6. Admin alert recipient `WHATSAPP_ADMIN_PHONE`: it may be the public business line (`BUSINESS_PHONE_E164`, owner decision), and `check-forbidden.mjs` no longer compares the two. It must not be the Cloud API sender (`WHATSAPP_SENDER_PHONE`), because a number cannot message itself. `check-forbidden.mjs` fails on that match, and `src/lib/env/server.ts` switches the admin alert off and logs `env.whatsapp_degraded` (`…:equals_sender`) at error level. Numbers are never printed.

### 8.2 Templates (category **Utility**, language `en`, positional parameters)

The approved names are code constants in `src/lib/domain/whatsapp/templates.ts` (`WA_TEMPLATES`), because each name is tied to its parameter count. `WHATSAPP_TEMPLATE_LANG` must stay `en`: `en_US` fails with 132001.

`admin_new_enquiry_alert` (to `WHATSAPP_ADMIN_PHONE`, Stage 1), body parameters in this order:
1. Customer name (max 80)
2. Customer phone, human-readable: `+91 9876543210` for an Indian mobile, international format otherwise (max 40)
3. Service label, fallback `General Notary Enquiry` (max 80)
4. Details: location, preferred contact and the service details as `Label: value | Label: value`, fallback `No additional details provided` (max 200). The admin email carries the full record.

`visitor_enquiry_confirmation` (to the visitor, Stage 2), body parameters in this order:
1. Customer name (max 80)
2. Service label, same value as the admin alert
3. Enquiry reference `TEN-YYMMDD-XXXXX`, the same one returned by `POST /api/enquiry` and used in both emails

It has a static **Call Support** phone button configured in WhatsApp Manager. The API never sends a `button` component for it (Meta wants button components only for dynamic URL, quick-reply and copy-code buttons).

Wording rules: no offers, discounts, promotions or links in utility templates. Promotional content gets a template reclassified as Marketing (₹0.8631 + GST). Template line breaks are fixed text, which is allowed. **Parameters** may not contain line breaks.

### 8.3 Payload

```json
POST https://graph.facebook.com/{WHATSAPP_API_VERSION}/{WHATSAPP_PHONE_NUMBER_ID}/messages
Authorization: Bearer {WHATSAPP_ACCESS_TOKEN}
Content-Type: application/json
{
  "messaging_product": "whatsapp",
  "recipient_type": "individual",
  "to": "919876543210",
  "type": "template",
  "template": {
    "name": "visitor_enquiry_confirmation",
    "language": { "code": "en" },
    "components": [{ "type": "body", "parameters": [
      { "type": "text", "text": "Ravi Kumar" },
      { "type": "text", "text": "Affidavit" },
      { "type": "text", "text": "TEN-261217-7KQ2M" } ] }]
  }
}
```

Sent by `sendWhatsAppTemplate()` (`src/lib/adapters/meta-whatsapp/client.ts`) with native `fetch` and an `AbortController` deadline per attempt (admin 3,200 ms, visitor 8,000 ms). `to` is `91XXXXXXXXXX` from `normalizeIndianWhatsAppPhone()`; a number that is not an Indian mobile is skipped without a call. A response containing `messages[0].id` counts as **accepted**. One retry after a 400 ms backoff, **only** on a network error, a timeout, HTTP 429 or HTTP 5xx; any other 4xx is final. A retry after a timeout can deliver twice if the first request reached Meta. The helper never throws and returns `{ ok: true, messageId } | { ok: false, skipped?, reason, errorCode?, httpStatus?, fbTraceId? }`.

### 8.4 Cost protection (about ₹0.14 per message in India including GST)

A customer WhatsApp is sent only when **all** of these hold:
`WHATSAPP_CUSTOMER_ENABLED` is exactly `true` ∧ the number is an Indian mobile (`normalizeIndianWhatsAppPhone`) ∧ HTTP status was 200 ∧ `consent.whatsappUpdates` ∧ Turnstile `verified` ∧ not a duplicate ∧ phone type MOBILE or FIXED_LINE_OR_MOBILE ∧ country ∈ `WHATSAPP_CUSTOMER_COUNTRIES` (default `IN`, because international rates are higher) ∧ `SET NX wa:cust:ph:{hmac} EX 86400` succeeds ∧ `INCR wa:cust:day:{IST date}` ≤ `WHATSAPP_DAILY_CAP_CUSTOMER` ∧ not opted out (`wa:optout:{hmac}`).

Admin alerts: `INCR wa:admin:day:{IST date}` ≤ `WHATSAPP_DAILY_CAP_ADMIN`. Past the cap, admin email only, plus one "daily alert cap reached" WhatsApp. Skips are noted in the admin email's delivery line and the `enquiry.outcome` log.

### 8.5 Minimal inbound webhook (Phase 1 must-have, `maxDuration = 15`)

Cloud API numbers deliver customer replies **only** to a webhook. Without one, "STOP" and customer replies are lost. `GET/POST /api/whatsapp/webhook`:
- `GET`: hub verification with `WHATSAPP_VERIFY_TOKEN`.
- `POST`: verify `X-Hub-Signature-256` (HMAC-SHA256 of the raw body with `WHATSAPP_APP_SECRET`, using `node:crypto` `timingSafeEqual`).
  - Inbound text "STOP" (case-insensitive) sets `wa:optout:{hmac(from)}` with no TTL and sends no reply.
  - Other inbound text is forwarded to `ADMIN_ALERT_EMAIL`, sanitised, with the sender in international format. No archive BCC on forwarded replies.
  - `statuses` events are logged as `wa.status` (Phase 2: persisted against the enquiry).
- Always `200` quickly. Ignore unknown fields. Imports: `next/server`, `src/lib/**` only.

### 8.6 Error mapping (`src/lib/adapters/meta-whatsapp/errors.ts`)

Retrying depends on the transport, not on the Meta code: network error, timeout, HTTP 429 or 5xx get one retry after 400 ms; every other 4xx is final. The code only picks the log `tag`.

| Code | Meaning | Handling (`tag`) |
|---|---|---|
| 132018 | Problem with template parameters (newline, tab or more than 4 consecutive spaces) | Bug in the encoder: log `wa.param_format` (`log_param_format`) |
| 132000 | Parameter count mismatch | Template and code out of sync (`check_template`) |
| 132001 | Template missing or not approved in this language | Check `WHATSAPP_TEMPLATE_LANG` is `en` (`check_template`) |
| 132012 | Parameter format mismatch | `check_template` |
| 132015 / 132016 | Template paused / disabled (quality) | Review it in WhatsApp Manager (`template_quality`) |
| 131026 | Message undeliverable (not a WhatsApp user, old app) | No action (`none`) |
| 131056 / 130429 / 131048 | Pair, throughput or spam rate limit | Retried once only when it came with HTTP 429 (`transient`) |
| 131047 | 24-hour window expired (free-form) | Not expected (templates only) (`log_only`) |
| 190 / 10 / 200 | Token expired or permission | Replace `WHATSAPP_ACCESS_TOKEN` (`alert_token_invalid`) |
| 131000 / 1 / 2 | Generic or temporary | Retried once only when it came with HTTP 5xx (`transient`) |

Logs: `wa.sent` (template, attempt, `msgHash` = HMAC of the wamid with `LOG_HASH_SECRET`; the raw wamid embeds the recipient number), `wa.failed` / `wa.param_format` (template, `reason`, HTTP status in `code`, `tag`, `traceId` = Meta `fbtrace_id`), `wa.retry`, `wa.skipped`. Never the token, a phone number, an email, a parameter or Meta's error text.
### 8.7 Phone formatting (`src/lib/phone.ts`)

- Input is `{ country, national }`. Parse with `parsePhoneNumberFromString(national, country)`. Accept `098765 43210`, `+91 98765-43210`, `9876543210` for IN; `050 123 4567` for AE becomes `+971501234567`.
- If the user pastes `+<code>…` into the national field, the pasted country code wins and the select updates.
- Validation uses `isValid()` with `max` metadata on the server. Type `MOBILE` is required for India. Other countries accept `MOBILE | FIXED_LINE_OR_MOBILE` (US and CA numbers report the latter).
- Format: E.164 (`+919876543210`) in the record. Display: `formatInternational()`. Meta `to`: E.164 digits without `+`.

---

## 9. Dispatch reliability and Hobby timing budget

| Step | Timeout | Notes |
|---|---|---|
| Turnstile siteverify (native `fetch`) | 4,000 ms | Network error → `unverified_outage` |
| Each Upstash call | 1,500 ms | Error → fail open (`degraded`) |
| **Stage 1** `Promise.allSettled([repo.create, email.admin, wa.admin])` | **7,000 ms per provider** | `repo.create` is the NoOp in Phase 1 (instant). The admin WhatsApp fits two 3,200 ms attempts and the 400 ms backoff in its 7,000 ms. A WhatsApp failure never blocks the email or the 200 |
| HTTP response | ≈ 17 s worst case, p95 < 3 s | Client timeout 20 s |
| **Stage 2** in `after()`: `Promise.allSettled([customer email, visitor WhatsApp])` | Email 7,000 ms; WhatsApp two 8,000 ms attempts and a 400 ms backoff, hard deadline 17,000 ms | Only after a 200, so a visitor is never told "received" for an enquiry the admin did not get |
| Single WhatsApp retry (network, timeout, 429, 5xx) | 400 ms backoff, inside each budget above | Stage 2 finishes by ≈ 34 s worst case |
| `export const maxDuration = 60` on `/api/enquiry` | — | Hobby max is 300 s. `after()` shares this limit |

- Adapters never throw. Every rejection is converted to a `DeliveryOutcome` or `RepoError`.
- Stage 2 ends with `repo.updateDelivery(ref, outcomes)`, a no-op in Phase 1, and one `enquiry.delivery` log event.
- All timeout values live in `src/lib/timeouts.ts`, and a unit test asserts that their worst-case sum stays below `maxDuration`.

---

## 10. PII-free telemetry and analytics

### 10.1 Server logs

`logger.event(name, fields)` accepts only these keys: `ref, service, state, channel, outcome, code, reason, ms, degraded, attempt, tag, kind, traceId, msgHash`. All other keys are dropped. Values are length-capped and checked against the phone regex, with matches replaced by `[redacted]`. Hobby keeps runtime logs for 1 hour.

| Event | When |
|---|---|
| `enquiry.outcome` | Once per request (state + per-channel outcome + ms) |
| `enquiry.delivery` | End of Stage 2 |
| `enquiry.bot_dropped` | Honeypot or timing trap |
| `turnstile.result` | verified / invalid / outage |
| `ratelimit.blocked` / `ratelimit.degraded` | |
| `wa.error` / `email.error` / `wa.status` | Code or status only |
| `sanity.fallback` / `sanity.coreService.invalid` | Reason / key + Zod paths |
| `webhook.revalidated` / `webhook.rejected` | Tags / reason |

### 10.2 Google Analytics 4 (restored from the signed proposal)

| Item | Spec |
|---|---|
| Loader | `src/components/analytics/analytics.tsx` in the `(site)` root layout only (never in `(studio)` or `global-not-found`). Renders nothing unless `NEXT_PUBLIC_GTM_ID` or `NEXT_PUBLIC_GA_MEASUREMENT_ID` is set (Production scope only). GTM wins when both are set |
| Consent default | An inline `next/script` with `id="ga-consent-default"`, `strategy="beforeInteractive"`, placed in the Server Component **`src/components/analytics/ga-consent-default.tsx`**, which `src/app/(site)/layout.tsx` renders. Next requires `beforeInteractive` scripts to be rendered by a root layout; rendering the component from the root layout satisfies this (the `@next/next/no-before-interactive-script-outside-document` lint rule does not fire under `app/`). Keeping the script in `src/components/analytics/*` keeps every `gtag(` call inside the analytics choke point (tech.md §6), so the forbidden-pattern rule stays strict. The component renders nothing unless the measurement ID is set. It runs **before** gtag: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}` then `gtag('consent','default',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'})` then `gtag('set',{allow_google_signals:false,allow_ad_personalization_signals:false})`. GA4 sets a first-party `_ga` cookie for traffic measurement; every ad signal stays denied. (Until 2026-12-30 analytics storage was also denied; with no banner to update it, GA4 reports stayed at 0.) |
| Tag | `<GoogleTagManager gtmId={id} />` (loads `gtm.js`; GA4 is a Google tag inside the container) or, without GTM, `<GoogleAnalytics gaId={id} />` (loads `gtag.js`). Both from `@next/third-parties/google`, `afterInteractive` |
| Events | Only through `src/lib/analytics/track.ts` → `sendGTMEvent({ event: name, ...params })` with GTM, else `sendGAEvent('event', name, params)`, with this catalogue: `enquiry_started {service}`, `enquiry_submit_attempted {service}`, `enquiry_submitted {service}`, `enquiry_failed {service, state ∈ not_delivered\|throttled\|forbidden\|invalid\|network}`, `bci_acknowledged {service}`, `meeseva_checklist_completed {department}`, `catalogue_search {kind}` (**no search term**), `web_vitals {metric, value, rating}` via `useReportWebVitals`, and from the delegated listener `src/components/analytics/click-tracker.tsx`: `phone_click {area}`, `email_click {area}`, `social_click {network, area}`, `link_click {area, link_path}`, `button_click {area, button_label}` (`area ∈ header\|footer\|main\|form\|dialog`). Other outbound links are left to Enhanced Measurement |
| Never sent | Names, phones, emails, refs, free text, search terms, catalogue item titles typed by users, form field values |
| GA4 property settings (Day 10) | Data retention **2 months**; Google Signals **off**; no Google Ads link; Enhanced Measurement: page views, scrolls and outbound clicks **on**, **site search off** (would capture `?q=`), **form interactions off**; **Data redaction on** for email addresses and the query parameters `q` and `item`; reporting time zone Asia/Kolkata; internal-traffic filter for the office IP |
| Alerting | GA4 custom insight: email the owner when `enquiry_failed` with `state = not_delivered` is ≥ 1 in a day |
| Vercel Web Analytics / Speed Insights | **Removed.** Field CWV come from the `web_vitals` events and the Search Console CWV report |
| Privacy | Google is listed as a processor in the Privacy Notice (docs/05 §6). The notice discloses the first-party `_ga` cookie. Whether a consent banner is needed for analytics cookies is a counsel question (docs/05 §10) |

---

## 11. Security and budget test checklist (automated unless marked)

- [ ] `curl -I` on `/`, `/services/affidavit`, `/studio` (both hosts), `/api/enquiry`: headers and CSP match §5; the GA4 hosts appear only in the public CSP
- [ ] Build output scan: no Indian mobile pattern (except the single allowlisted `BUSINESS_PHONE_E164`, tech.md §6), no `wa.me`, no `SANITY_API_` strings, no `/_next/image`, no middleware/proxy output
- [ ] Anonymous query `count(*[!(_type in ["coreService"]) && !(_id in path("_.**")) && !(_id in path("drafts.**"))])` returns `0` on both datasets
- [ ] Webhook: bad signature → 401; old timestamp → 401; non-`coreService` type → 400; valid → 200 and the page updates
- [ ] Enquiry: invalid payload → 422 with keys; honeypot → 200 and no notification; 6th request from the same IP within 10 min → 429; same payload twice → `duplicate` with the same ref; same idempotency key → same response
- [ ] Failure drills: Resend key invalid → 200 via WhatsApp; WhatsApp token invalid → 200 via email (archive BCC received); both invalid → 503 `not_delivered` with summary, and GA4 `enquiry_failed` fires
- [ ] Timeout budget unit test: worst-case sum < `maxDuration` (60 s)
- [ ] Parameter encoder property test: no output contains `\n`, `\t` or 5+ spaces
- [ ] GA4 DebugView (manual): only catalogue events and allowed params appear; the `_ga` cookie is set and `/g/collect` shows `gcs=G101` (DevTools → Application → Cookies / Network)
- [ ] Public routes return `x-vercel-cache: HIT` or `PRERENDER` on repeat requests; unknown slugs return a 308 without a function invocation
- [ ] Manual: Studio login works on `studio.` only; the apex `/studio` redirects; logging out clears the session
