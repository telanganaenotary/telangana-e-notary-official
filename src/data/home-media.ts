// Below-the-fold editorial photos on the home page (docs/11 Amendment A2).
//
// Each slot shows a pre-optimised local WebP from public/media/ when one is set here, and a
// bespoke inline SVG scene otherwise, inside the same aspect-ratio frame (so dropping a photo in
// never shifts layout). To add a photo: save the file in public/media/, then replace `null` with
// the object on the commented line. Nothing else changes. The alt text lives in src/content/en/home.ts.
//
// Photo rules (docs/11 §10.7, A2): local file only (the CSP blocks external images and next/image is
// not used), WebP, 1600 x 900 or larger at 16:9, no legible fake legal text, no emblems, and no
// judges, police or government buildings.

export interface HomePhoto {
  src: `/media/${string}.webp`;
  width: number;
  height: number;
}

export type HomePhotoSlot = "deskSigning" | "nriConsultation";

export const HOME_PHOTOS: Readonly<Record<HomePhotoSlot, HomePhoto | null>> = {
  // { src: "/media/legal-desk-signing.webp", width: 1600, height: 900 }
  deskSigning: null,
  // { src: "/media/nri-remote-consultation.webp", width: 1600, height: 900 }
  nriConsultation: null,
};

/**
 * Document library reel (the left card of the library and MeeSeva section): three short muted
 * clips of a legal desk, played in this order and looped (vv1 -> vv2 -> vv3 -> vv1) by the
 * DocumentReelPlayer island. Served as-is from public/video/ (about 240 KB each, no re-encoding).
 */
export const DOCUMENT_REEL = ["/video/vv1.mp4", "/video/vv2.mp4", "/video/vv3.mp4"] as const;