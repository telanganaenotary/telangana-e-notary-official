import Link from "next/link";
import type { CSSProperties } from "react";
import { preload } from "react-dom";
import { ArrowRightIcon } from "@/components/ui/icons";
import { DENOMINATIONS } from "@/data/stamp/denominations";
import type { HomeDictionary } from "@/lib/i18n/types";
import { HeroGlassMotion } from "./hero-glass-motion";

// The hero's right column, "The Illuminated Pavilion" (docs/11 Amendment A11, Concept 3 reference
// docs/plans/hero-preference.png). Server Component.
// The glass tray is a real seamless loop video (public/media/hero-tray-loop.mp4, 1280x720, 5 s,
// played muted; first frame as the poster). Its edges are the hero's own navy, so a soft CSS
// mask dissolves them into the section with no box or seam (home.css `.hg-video`). Behind it,
// `.hg-glow` continues the video's crimson bottom-right light and its lighter navy top-right past
// the frame, and from lg `.hg-grid` continues the video's blueprint grid lines to the left across
// the banner, on the same rows and columns as the lines inside the video.
// Three frosted glass cards carry the other hero facts as real HTML over the video: the 4-STEP
// DOORSTEP WORKFLOW (an ordered list on four connected nodes), the stamp face-value range and NRI
// DESK (a link). The footer holds the "Illustration only" caption and the Pause/Play island.
//
// Phones: the full-bleed 16:9 video, then the cards stacked under it. From md the cards float over
// the tray's upper-left, right and lower-right edges (`.hg-pos-*`, in % of the video frame). From
// lg the frame leaves the column: it is placed against the section's right edge, beside the copy.
// The video and its backing layers are decorative (aria-hidden).

type Hero = HomeDictionary["hero"];

/** The loop video and its poster (the first frame), both in public/media. */
export const HERO_VIDEO = { src: "/media/hero-tray-loop.mp4", poster: "/media/hero-tray-poster.webp", width: 1280, height: 720 } as const;

/** Entrance stagger for one `.hg-in` element (home.css): its start after --hero-entry-delay. Inline,
 *  because each value is used once and the shared stylesheet has a 25 KB budget (docs/06). */
export const entryAt = (ms: number) => ({ "--hg-at": `${ms}ms` }) as CSSProperties;
const LABEL = "text-[11px] font-semibold tracking-[0.12em] uppercase";

/** Two-line node label: the last word goes on the second line ("Speed Post" / "Delivery"). */
export const stepLines = (step: string) => step.replace(/ (\S+)$/, "\n$1");

export function HeroGlassStage({ hero }: { hero: Hero }) {
  const { lifecycle } = hero;
  const { stampPaper, nriDesk } = lifecycle.facts;
  const [first] = DENOMINATIONS;
  const last = DENOMINATIONS.at(-1) ?? first;
  // From md the video sits in the first screen and is the LCP element there (it paints far more
  // area than the H1), so its poster is fetched early. Phones meet it below the fold.
  preload(HERO_VIDEO.poster, { as: "image", type: "image/webp", fetchPriority: "high", media: "(min-width: 48rem)" });

  return (
    <div className="hg-stage">
      {/* Enters 140 ms after --hero-entry-delay: rises 20 px and scales 0.96 -> 1 (home.css hg-in-stage). */}
      <div className="hg-frame hg-in hg-in-stage" style={entryAt(140)}>
        <div aria-hidden="true" className="hg-media">
          <span className="hg-glow" />
          <span className="hg-grid" />
          {/* No controls, never focusable. HeroGlassMotion pauses it for reduced motion, off screen,
              in hidden tabs and from the toggle. */}
          <video
            className="hg-video"
            width={HERO_VIDEO.width}
            height={HERO_VIDEO.height}
            poster={HERO_VIDEO.poster}
            autoPlay
            loop
            muted
            playsInline
            disablePictureInPicture
            disableRemotePlayback
            preload="metadata"
            tabIndex={-1}
            aria-hidden="true"
          >
            <source src={HERO_VIDEO.src} type="video/mp4" />
          </video>
          {/* Covers the generator's sparkle mark in the video's lower-right corner (home.css). */}
          <span className="hg-patch" />
        </div>

        {/* 4-STEP DOORSTEP WORKFLOW: four connected nodes, one per step. */}
        <div className="hg-pos-file hg-card hg-glass rounded-xl px-2 pt-3 pb-3.5">
          <p id="hero-workflow" className={`${LABEL} text-center text-white`}>
            {lifecycle.label}
          </p>
          <div className="relative mt-3">
            <span aria-hidden="true" className="hg-wire">
              <span className="hg-wire-fill" />
            </span>
            <ol aria-labelledby="hero-workflow" className="relative grid grid-cols-[1fr_1fr_1fr_1.2fr]">
              {lifecycle.steps.map((step) => (
                <li key={step} className="hg-step flex flex-col items-center gap-1.5 text-center leading-tight whitespace-pre text-white/90">
                  <span aria-hidden="true" className="hg-node" />
                  {stepLines(step)}
                </li>
              ))}
            </ol>
          </div>
        </div>

        {/* Stamp face value: the range comes from the stamp data. The value is set in Fraunces:
            "₹" (U+20B9) is outside both preloaded latin files, and in Geist it would fetch Geist
            latin-ext and re-lay the header and hero text after first paint (measured CLS 0.0001). */}
        <p className="hg-pos-stamp hg-card hg-glass rounded-xl px-4 py-2.5 max-sm:hidden">
          <span className="block font-display text-lg leading-tight font-semibold text-white tabular-nums xl:text-xl">{`${first.label}\u2013${last.label}`}</span>
          <span className="mt-0.5 block text-xs text-white/85">{stampPaper.label}</span>
        </p>

        {/* NRI DESK: the whole card is the link. Below sm the face-value and NRI cards are hidden to
            shorten the hero (2026-12-26): the face value moves into the assurance dock (hero.tsx), and
            the NRI section further down the page covers the NRI desk. */}
        <Link href={nriDesk.link.href} className="hg-pos-nri hg-card hg-glass group block rounded-xl px-4 py-2.5 max-sm:hidden">
          <span className={`${LABEL} block text-white`}>{nriDesk.label}</span>
          <span className="mt-0.5 flex items-center gap-1.5 text-xs font-medium text-white sm:text-sm">
            {nriDesk.countries.join(" \u00b7 ")}
            <ArrowRightIcon className="size-3.5 shrink-0 transition-transform duration-300 motion-safe:group-hover:translate-x-0.5" />
          </span>
          <span className="sr-only">{nriDesk.link.label}</span>
        </Link>

        {/* Footer: the quiet caption and the Pause/Play control (WCAG 2.2.2). Hidden below md at the
            owner's request (2026-12-26). The island stays mounted, so it still pauses the video for
            reduced motion, off screen and in hidden tabs. */}
        <div className="hg-foot hidden items-center justify-end gap-3 md:flex">
          <p className="text-xs text-navy-100/70">{lifecycle.art.illustration}</p>
          <HeroGlassMotion pause={lifecycle.motion.pause} play={lifecycle.motion.play} />
        </div>
      </div>
    </div>
  );
}
