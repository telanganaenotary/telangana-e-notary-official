import type { ServiceKey } from "@/lib/domain/services/keys";

// Card artwork for the 9 core services on the home page (docs/11 Amendment A2).
//
// Each card shows a static, hand-drawn SVG flat-lay scene from public/media/services/, loaded as a
// plain lazy <img> (no next/image, no /_next/image, tech.md §8). To switch a card to a real photo,
// export a 2:1 WebP (1600 x 800, at most 120 KB) into the same folder and change `src`, `width`
// and `height` here. Nothing else changes.
//
// Artwork rules (docs/11 D8, A10.7): no emblem or lion capital, no Hindi/Telugu script, no
// "INDIA"/"Government"/"Official"/"Authorised" wording, no serials, barcodes or QR codes, no
// legible legal body text (document titles and the stamp-paper band are allowed on the four ink
// cards, owner request 2026-12), no judges, police, courts or government buildings, and no people
// presented as our advocates or notary. The images are decorative: the card title names the
// service, so `alt` stays empty.

export interface ServiceArt {
  src: `/media/services/${string}.${"svg" | "webp"}`;
  width: number;
  height: number;
  /** Raster art only: an 800 × 400 copy for phones (`srcset`). SVG art needs none. */
  small?: { src: `/media/services/${string}.webp`; width: number };
}

const svg = (key: ServiceKey): ServiceArt => ({ src: `/media/services/${key}.svg`, width: 800, height: 400 });
/** Engraved-ink badge art with lettering (owner request, 2026-12), rendered by scripts/service-art/.
    The `-800` copies are the same files downscaled with Lanczos to 800 × 400, WebP quality 82
    (PAGE_PLAN-09 I1): 15–36 KB instead of 43–133 KB on phones. Re-make them after a re-render. */
const ink = (key: ServiceKey): ServiceArt => ({
  src: `/media/services/${key}.webp`,
  width: 1600,
  height: 800,
  small: { src: `/media/services/${key}-800.webp`, width: 800 },
});

export const SERVICE_ART: Readonly<Record<ServiceKey, ServiceArt>> = {
  "e-bond-paper": ink("e-bond-paper"),
  "notarise-now": ink("notarise-now"),
  "document-drafting": ink("document-drafting"),
  affidavit: ink("affidavit"),
  "meeseva-application": svg("meeseva-application"),
  "legal-suggestion": svg("legal-suggestion"),
  "hire-an-advocate": svg("hire-an-advocate"),
  "advocate-notice": svg("advocate-notice"),
  "pan-card": svg("pan-card"),
};

// ── Service photographs (home "Services handled end-to-end" and the /services cards) ────────────
//
// One real photo per service in public/media/services/images/, shown in the inset photo frame of
// the glass service card (src/components/services/service-card.tsx). Plain lazy <img>, explicit
// size, no next/image (tech.md §8). `width`/`height` are the files' intrinsic pixels; the frame
// crops with object-cover. The alt text is copy, so it lives in the dictionary
// (servicesStatic.services[key].photoAlt). The service detail pages keep SERVICE_ART above.
//
// All nine photos are 1.6k-2.1k px wide WebP at 50-142 KB. The e-bond-paper, affidavit and
// nsdl-pan-card files are the compliant replacements (no State Emblem, no Devanagari or other
// Indic script, no government wording, no third-party logos). The folder cover on the PAN photo
// carries generic gold lettering only.

export interface ServicePhoto {
  src: `/media/services/images/${string}.webp`;
  width: number;
  height: number;
}

const photo = (file: string, width: number, height: number): ServicePhoto => ({
  src: `/media/services/images/${file}.webp`,
  width,
  height,
});

export const SERVICE_PHOTOS: Readonly<Record<ServiceKey, ServicePhoto>> = {
  "e-bond-paper": photo("e-bond-paper", 1920, 1068),
  "notarise-now": photo("notarise-now", 2049, 1333),
  "document-drafting": photo("generate-document", 1981, 1374),
  affidavit: photo("affidavit", 1920, 1213),
  "meeseva-application": photo("meeseva-application", 1615, 1418),
  "legal-suggestion": photo("legal-suggestion", 1923, 1181),
  "hire-an-advocate": photo("hire-an-advocate", 2067, 1422),
  "advocate-notice": photo("general-notice-by-advocate", 1908, 1285),
  "pan-card": photo("nsdl-pan-card", 1920, 1220),
};

/**
 * 128 x 128 WebP crops (1-3 KB each, about 17 KB in all) for the 64 px medals of the home "All 9
 * services" strip only. They are centre crops of the SERVICE_PHOTOS files, so the full photos on
 * the other sections are untouched. Small enough to load eagerly.
 */
export const SERVICE_STRIP_THUMBS: Readonly<Record<ServiceKey, `/media/services/strip/${string}.webp`>> = {
  "e-bond-paper": "/media/services/strip/e-bond-paper.webp",
  "notarise-now": "/media/services/strip/notarise-now.webp",
  "document-drafting": "/media/services/strip/generate-document.webp",
  affidavit: "/media/services/strip/affidavit.webp",
  "meeseva-application": "/media/services/strip/meeseva-application.webp",
  "legal-suggestion": "/media/services/strip/legal-suggestion.webp",
  "hire-an-advocate": "/media/services/strip/hire-an-advocate.webp",
  "advocate-notice": "/media/services/strip/general-notice-by-advocate.webp",
  "pan-card": "/media/services/strip/nsdl-pan-card.webp",
};

/**
 * Metadata pill inside each photo frame. The words are in the dictionary
 * (servicesStatic.services[key].cardTag); this sets the tone only. `figure` sets the label in
 * JetBrains Mono with tabular numerals (prices and face values).
 */
export const SERVICE_TAG_STYLE: Readonly<Record<ServiceKey, { tone: "glass" | "crimson"; figure?: true }>> = {
  "e-bond-paper": { tone: "glass", figure: true },
  "notarise-now": { tone: "crimson" },
  "document-drafting": { tone: "glass" },
  affidavit: { tone: "glass" },
  "meeseva-application": { tone: "glass" },
  "legal-suggestion": { tone: "glass" },
  "hire-an-advocate": { tone: "glass" },
  "advocate-notice": { tone: "glass" },
  "pan-card": { tone: "glass" },
};

/** The four services featured on the home page, in SERVICE_KEYS order. /services shows all 9. */
export const HOME_FEATURED_SERVICES = ["e-bond-paper", "notarise-now", "document-drafting", "affidavit"] as const satisfies readonly ServiceKey[];
