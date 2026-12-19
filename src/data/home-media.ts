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

export type HomePhotoSlot = "deskSigning" | "nriConsultation" | "documentDispatch";

export const HOME_PHOTOS: Readonly<Record<HomePhotoSlot, HomePhoto | null>> = {
  // { src: "/media/legal-desk-signing.webp", width: 1600, height: 900 }
  deskSigning: null,
  // { src: "/media/nri-remote-consultation.webp", width: 1600, height: 900 }
  nriConsultation: null,
  // { src: "/media/document-dispatch-pack.webp", width: 1600, height: 900 }
  documentDispatch: null,
};
