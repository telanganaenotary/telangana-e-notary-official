import type { ReactNode } from "react";
import type { HomePhoto } from "@/data/home-media";

// Editorial media frame (docs/11 Amendment A2). A fixed aspect-ratio box, so the page never shifts
// whether it shows a photo or the bespoke SVG scene that stands in for it.
//
// With a photo: a plain <img> from public/media/ (no next/image, no /_next/image transforms,
// tech.md §8), lazy and async-decoded because every frame sits below the fold, with explicit
// width/height, real alt text and a soft navy gradient for depth. Without a photo: the decorative
// SVG scene passed as children (aria-hidden by the scene itself).

interface MediaFrameProps {
  photo: HomePhoto | null;
  alt: string;
  /** Aspect ratio and radius utilities, e.g. "aspect-video rounded-2xl". */
  className?: string;
  /** Decorative SVG scene shown until a photo is dropped in. */
  children: ReactNode;
  /** Optional decorative overlay (corner accents), drawn above the photo or scene. */
  overlay?: ReactNode;
  /** Surface behind the scene. Default navy-50; a glass stage passes its glass utility instead. */
  surface?: string;
}

export function MediaFrame({ photo, alt, className = "aspect-video rounded-2xl", children, overlay, surface = "bg-navy-50" }: MediaFrameProps) {
  return (
    <div className={["relative isolate overflow-hidden", surface, className].filter(Boolean).join(" ")} data-media={photo ? "photo" : "scene"}>
      {photo ? (
        <>
          {/* Plain img on purpose: images are unoptimized static files and next/image is banned (tech.md §8). */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo.src} width={photo.width} height={photo.height} alt={alt} loading="lazy" decoding="async" className="absolute inset-0 size-full object-cover" />
          <span aria-hidden="true" className="absolute inset-0 bg-linear-to-t from-navy-950/35 via-navy-950/5 to-transparent" />
        </>
      ) : (
        children
      )}
      {overlay}
    </div>
  );
}
