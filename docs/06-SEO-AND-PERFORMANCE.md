# 06 · SEO, On-Demand ISR, Core Web Vitals, and Local Telangana + NRI Discovery

## 1. URL taxonomy (64 indexable URLs at launch)

Rules: apex host only (`www.` returns 308 to the apex), lowercase, hyphenated, **no trailing slash**, no query strings in canonicals. Slugs are permanent. Any change ships with a 308 entry in `redirects()`.

| Route | Count | Source | Rendering | Index |
|---|---|---|---|---|
| `/` | 1 | static + Sanity services | prerendered, tagged | ✓ |
| `/services` | 1 | Sanity services | prerendered, tagged | ✓ |
| `/services/[slug]` | 8 | Sanity `coreService` | prerendered via `generateStaticParams`, tagged | ✓ (paused services stay indexable) |
| `/documents` | 1 | static catalogue | prerendered | ✓ |
| `/documents/[kind]` | 4 | `affidavits`, `deeds`, `agreements`, `nri` | prerendered | ✓ |
| `/documents/[kind]/[category]` | 30 | 14 + 5 + 10 + 1 categories | prerendered | ✓ |
| `/meeseva-checklist` | 1 | static | prerendered | ✓ |
| `/meeseva-checklist/[department]` | 9 | static | prerendered | ✓ |
| `/nri-services` | 1 | static | prerendered | ✓ |
| `/about`, `/contact` | 2 | static | prerendered | ✓ |
| `/legal/{disclaimer,privacy,terms,refund-policy,service-delivery,grievance}` | 6 | static | prerendered | ✓ (needed for Razorpay and trust) |
| `/studio/*` (studio host only) | — | Studio | static shell | ✗ `noindex, nofollow` + robots disallow |
| `/api/*` | — | — | dynamic | ✗ |

(`src/app/(site)/documents/[kind]/page.tsx` is added to the structure tree for the 4 kind index pages.)

Individual catalogue titles do **not** get their own URLs in Phase 1. They are anchors (`/documents/affidavits/identity-name-civil-status#aff-identity-name-change-adult`) inside rich category hubs. This avoids about 470 thin, near-duplicate pages. Phase 2 may promote high-demand titles to full pages with original guidance content.

Query parameters (`/documents?q=`, `/services/affidavit?item=`) are read **client-side only**. Pages stay static, and canonicals point to the bare path. GA4 data redaction removes `q` and `item` from collected URLs (docs/04 §10.2).

## 2. Metadata templates (`src/lib/seo/metadata.ts`)

Root layout: `metadataBase: new URL('https://telanganaenotary.com')`, `title: { template: '%s | Telangana eNotary', default: 'Telangana eNotary · Stamp paper, affidavits & notary support, Sirpur Kagaznagar' }`, `applicationName: 'Telangana eNotary'`, `formatDetection: { telephone: false }`, `openGraph.siteName`, `openGraph.locale: 'en_IN'`, default OG image, `robots: { index: true, follow: true }`. **No phone number in any metadata field.**

| Page type | `<title>` (≤ 60 chars before template) | Meta description (120–160 chars) |
|---|---|---|
| Home | default title | "Non-judicial stamp paper, affidavits, agreements, in-person notary booking and MeeSeva paperwork help in Sirpur Kagaznagar, Telangana. NRI support available." |
| Service | `seo.title` ?? `${title} in Sirpur Kagaznagar` | `seo.description` ?? `shortDescription` |
| Kind index | `${Kind} list: ${count}+ titles` | "Browse {count}+ {kind} titles used in India and by NRIs, grouped by purpose. Find the right document and request drafting help." |
| Category hub | `${categoryTitle} ${kind}` | first 155 chars of `intro` |
| MeeSeva dept | `${dept} MeeSeva documents checklist` | "Documents usually needed for {dept} MeeSeva services in Telangana. Tick what you have and request help with the rest. Reviewed {date}." |
| NRI | `NRI services: affidavits, POA & property documents` | "Help for NRIs with Telangana documents: affidavits, power of attorney, relinquishment and consular/apostille guidance, with time-zone friendly call backs." |
| Legal | page name | one-line purpose |

Canonical: `alternates.canonical` = absolute path for every page. Phase 2 adds `alternates.languages: { 'en-IN': …, 'te-IN': '/te/…', 'x-default': … }`.

## 3. Structured data (JSON-LD, PII-free)

Rendered by `src/components/seo/json-ld.tsx`, using `JSON.stringify(data).replace(/</g, '\\u003c')`.

**Never use** the schema.org types `Notary`, `LegalService`, `Attorney` or `GovernmentOrganization`, because the operator is none of these. **Never include** the owner's personal number. `telephone` is included **only** once the separate business number is approved.

```json
{
  "@context": "https://schema.org",
  "@type": "ProfessionalService",
  "@id": "https://telanganaenotary.com/#business",
  "name": "Telangana eNotary",
  "legalName": "Shree Krishna Non Judicial Stamp",
  "description": "Independent document preparation and service-assistance business: non-judicial stamp paper (licensed vendor), affidavit and agreement drafting, in-person notary appointment booking, MeeSeva paperwork help.",
  "url": "https://telanganaenotary.com",
  "logo": "https://telanganaenotary.com/brand/logo.svg",
  "image": "https://telanganaenotary.com/opengraph-image.png",
  "email": "support@telanganaenotary.com",
  "address": {
    "@type": "PostalAddress",
    "streetAddress": "Near Rajiv Nagar Board, opposite Forest Office",
    "addressLocality": "Sirpur Kagaznagar",
    "addressRegion": "Telangana",
    "postalCode": "TBC",
    "addressCountry": "IN"
  },
  "geo": { "@type": "GeoCoordinates", "latitude": 0, "longitude": 0 },
  "openingHoursSpecification": [{ "@type": "OpeningHoursSpecification",
    "dayOfWeek": ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"], "opens": "10:00", "closes": "19:00" }],
  "areaServed": [{ "@type": "AdministrativeArea", "name": "Telangana" }, { "@type": "Country", "name": "India" }],
  "knowsLanguage": ["en", "te", "hi", "ur"]
}
```

(The postal code and coordinates are filled on Day 2 from the owner. Omit `geo` until then rather than publishing zeros.)

| Page | Types |
|---|---|
| All | `ProfessionalService` (root layout, `@id` reference), `WebSite` |
| Service | `Service` { name, description, `provider: { "@id": "…#business" }`, areaServed, `serviceType` } + `BreadcrumbList` |
| Kind / category hub | `CollectionPage` + `ItemList` (names only) + `BreadcrumbList` |
| MeeSeva dept | `WebPage` + `BreadcrumbList` (no `GovernmentService`, because we are not the provider) |
| FAQ sections | No `FAQPage` markup: Google restricts FAQ rich results to authoritative government and health sites, so it adds bytes for no gain |

## 4. On-Demand ISR cache strategy (Cache Components)

| Data | Function | Tags | `cacheLife` | Invalidated by |
|---|---|---|---|---|
| 8 core services (normal) | `SanityServiceContentRepository.listAll` (`'use cache'`) | `core-services`, `core-service:<key>` | `'days'` (safety net) | Sanity webhook → `revalidateTag(tag, { expire: 0 })` |
| 8 core services (degraded fallback) | same | same | `{ stale: 60, revalidate: 300, expire: 3600 }` | self-heals; webhook |
| Catalogue, MeeSeva, legal copy | static imports | none | build-time | deploy |
| `sitemap.xml` | `sitemap.ts` calls `listAll()` | inherits tags | — | webhook (lastModified uses `_updatedAt`) |
| `robots.txt` | `robots.ts` | — | static | deploy |

`ensureStatic = 'navigation'` on `src/app/(site)/layout.tsx` makes `next build` fail if any public route starts doing request-time work. On Vercel, tag invalidation is distributed across instances automatically. For Phase 2 self-hosting, see docs/07 §4.

Hobby budget view (tech.md §8): public page views are served from the CDN with **0 function invocations**. Function work happens only for (a) the ≤ 11 tagged routes re-rendering after a webhook, (b) the same routes regenerating in the background at most once a day under `cacheLife('days')`, and (c) the three API routes. Header and footer service labels are static code, so the other 53 routes never revalidate.

### 4.1 Unknown-param allowlist redirects (no on-demand renders)

Under Cache Components, a param that is not in `generateStaticParams` renders on demand, which would let bots spend function invocations. `next.config.ts` `redirects()` therefore adds static allowlist rules, generated from the same constants as `generateStaticParams` (`SERVICE_KEYS`, catalogue kinds and category slugs, MeeSeva department slugs):

| Source pattern (example) | Destination | Status |
|---|---|---|
| `/services/:slug((?!(?:e-bond-paper\|notarise-now\|document-drafting\|affidavit\|meeseva-application\|legal-suggestion\|hire-an-advocate\|advocate-notice)$).*)` | `/services` | 308 |
| `/documents/:kind((?!(?:affidavits\|deeds\|agreements\|nri)$).*)` and `/documents/:kind/:category` with unknown category per kind | `/documents` or `/documents/:kind` | 308 |
| `/meeseva-checklist/:dept((?!(?:revenue\|civil-supplies\|…)$).*)` | `/meeseva-checklist` | 308 |
| Any deeper unknown path under these prefixes | parent listing | 308 |

Other unmatched URLs fall through to `global-not-found.tsx`, which is static. The pages keep `notFound()` as their first statement as a second line of defence. e2e tests assert the 308s and that known slugs are never redirected.

## 5. sitemap.ts and robots.ts

```ts
// robots.ts
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/studio', '/api/'] }],
    sitemap: 'https://telanganaenotary.com/sitemap.xml',
    host: 'https://telanganaenotary.com',
  };
}
// sitemap.ts: entries for every route in §1 except /studio and /api;
// services use Sanity _updatedAt; static pages use CONTENT_REVIEWED_ON; changeFrequency omitted; priority omitted.
```

The studio host additionally sends `X-Robots-Tag: noindex, nofollow` on every path (docs/04 §5). Nothing on the public site links to the Studio.

## 6. Core Web Vitals and performance budgets

Field targets (p75, mobile; measured from GA4 `web_vitals` events sent by `useReportWebVitals`, and the Search Console Core Web Vitals report from CrUX): **LCP ≤ 2.0 s · INP ≤ 200 ms · CLS ≤ 0.05 · TTFB ≤ 600 ms**. Vercel Speed Insights is not used.

Lab gate (Lighthouse CI, mobile preset, throttled; runs on `/`, `/services/e-bond-paper`, `/documents/affidavits/identity-name-civil-status`, `/meeseva-checklist/revenue`):

| Metric | Budget |
|---|---|
| Performance / Accessibility / Best Practices / SEO | ≥ 95 / 100 / ≥ 95 / 100 in CI (GA4 off, because `NEXT_PUBLIC_GA_MEASUREMENT_ID` is unset outside Production). Production spot-check with GA4 on: Performance ≥ 90 |
| Shared first-load JS (framework) | Frozen at the Day 1 baseline: **133.7 KB gzip** (Next 16.5.2 / React 19.3.1 empty shell, `scripts/budgets.baseline.json`). CI limit = baseline + 5 % = **140.3 KB gzip**. The original 110 KB target predates Next 16.5 / React 19.3 and was retired on Day 2 (owner decision). Re-freeze with `npm run budgets:record-baseline` only for an agreed reason, such as a framework upgrade |
| Route JS, content-only pages | ≤ +15 KB gzip |
| Route JS, form pages | ≤ +80 KB gzip. The form island (react-hook-form, Zod, libphonenumber `min`) loads with `next/dynamic` when `#request` is within 600 px of the viewport. The server-rendered form shell avoids layout shift |
| CSS | ≤ 25 KB gzip |
| Fonts | 2 preloaded variable WOFF2 files, ≤ 120 KB total, `display: swap` with size-adjusted fallbacks from `next/font` |
| Images | **0 runtime transforms**: `images: { unoptimized: true }`, no `next/image`, no dynamic OG/icon generation. Icons and logo are inline SVG (logo ≤ 6 KB). Any raster asset is pre-optimised WebP/PNG in `public/` with explicit `width`/`height`. No images above the fold; the LCP element is the H1 text |
| Third-party | Turnstile (loaded on form proximity) and GA4 `gtag.js` (`afterInteractive`, production only). Nothing else. Vercel Web Analytics and Speed Insights are not used |

Tactics: Server Components by default; `<details>` accordions without JS; catalogue search data split per kind (≈ 10–25 KB JSON each) and loaded on first input focus; no client-side state libraries; `optimizePackageImports` is not needed (no icon library); consider `zod/mini` for the client bundle if the budget is tight.

## 7. Keyword map (Telangana local + NRI)

Spelling variants to cover naturally in copy: **Sirpur Kagaznagar / Kagaznagar / Kaghaznagar / Sirpur (T)**, **Komaram Bheem Asifabad / Kumuram Bheem / Asifabad**, plus nearby Mancherial, Bellampalli, Chennur, Kaghaznagar mandal villages.

| Cluster | Target URL | Primary | Secondary / long-tail |
|---|---|---|---|
| Stamp paper | `/services/e-bond-paper` | stamp paper Kagaznagar | non judicial stamp paper Sirpur Kagaznagar; ₹100 stamp paper near me; bond paper for agreement Telangana; stamp paper for affidavit Asifabad |
| Notary | `/services/notarise-now` | notary in Kagaznagar | notary attestation Sirpur Kagaznagar; affidavit notary Komaram Bheem Asifabad; notarised rental agreement Telangana |
| Rental and agreements | `/documents/agreements/rental-lease` | rental agreement Kagaznagar | house rent agreement format Telangana; shop rent agreement; leave and licence agreement |
| Deeds | `/documents/deeds/property-land` | sale deed drafting Telangana | gift deed format Telangana; partition deed; release deed |
| Affidavits | `/services/affidavit`, category hubs | affidavit Kagaznagar | name change affidavit Telangana; one and same person affidavit; study gap affidavit; income affidavit for scholarship |
| MeeSeva | `/meeseva-checklist/*` | MeeSeva documents required | income certificate documents Telangana; caste certificate documents MeeSeva; ration card new application documents; EC encumbrance certificate MeeSeva |
| Advocate | `/services/hire-an-advocate` | advocate in Kagaznagar | lawyer Sirpur Kagaznagar; legal notice advocate Asifabad; cheque bounce notice Telangana. **Informational phrasing only, no superlatives** |
| NRI | `/nri-services` | NRI affidavit Telangana | NRI power of attorney Telangana property; relinquishment deed NRI; NRI documents apostille India; affidavit from USA for India; consulate attestation affidavit Telangana |

Do not target "online notary", "e-notary online" or "government stamp portal" queries with claims. Where users search them, the copy answers honestly: "Notarisation in India is in person. Here's how we make it quick."

Telugu (Phase 2): స్టాంప్ పేపర్ కాగజ్‌నగర్, అఫిడవిట్, నోటరీ, మీసేవా పత్రాలు, అద్దె ఒప్పందం. Hindi/Urdu searches are handled by English pages in Phase 1.

## 8. Local and NRI discovery actions

- **Google Business Profile**: name exactly "Telangana eNotary – Shree Krishna Non Judicial Stamp" (no keyword stuffing). Pick a category that matches the real business (verify the available categories; do **not** choose "Notary public" or "Lawyer"). Use the business phone, hours, website and the same address string as the site (NAP consistency). No review-gating or incentivised reviews.
- **Search Console** domain property + sitemap submission on launch day. **Google Analytics 4** property (signed proposal), configured per docs/04 §10.2 and linked to Search Console for query reports. **Bing Webmaster Tools** import.
- **NRI hub** content: execution abroad (consulate vs. foreign notary + apostille), stamping in India after receipt, sending originals by courier, time-zone call-back windows. One strong English page. No thin per-country pages in Phase 1.
- Internal linking: every catalogue item links to its service form, every service links to the relevant catalogue hubs, and MeeSeva checklist items such as "affidavit/self-declaration if required" link to the affidavit catalogue.
