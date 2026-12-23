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
