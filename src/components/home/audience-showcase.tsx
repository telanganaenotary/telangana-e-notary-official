import Link from "next/link";
import { Container } from "@/components/layout/container";
import { ArrowRightIcon } from "@/components/ui/icons";
import { HOME_PHOTOS } from "@/data/home-media";
import type { HomeDictionary } from "@/lib/i18n/types";
import { CTA_ON_DARK, CTA_PRIMARY, EYEBROW, H3 } from "./classes";
import { DeskScene, MeridianScene } from "./editorial-scenes";
import { DuoCheck } from "./home-icons";
import { MediaFrame } from "./media-frame";
import { SceneLoop } from "./scene-loop";

// Two audience worlds, section 4 (docs/11 Amendment A2). Left: a white editorial card for working
// professionals in Telangana. Right: a deep navy card for NRIs, with the meridian illustration.
// Each card opens with a 16:9 media frame that shows the local photo from src/data/home-media.ts
// when present, otherwise its SVG scene. Cards reveal on scroll (motion.css `.reveal`). The desk
// scene moves with the scroll (CSS only); the meridian scene loops inside the SceneLoop island,
// which carries its Pause/Play toggle (labels shared with the hero toggle).

type Audiences = HomeDictionary["audiences"];

function Points({ points, tone }: { points: readonly string[]; tone: "light" | "dark" }) {
  return (
    <ul className="mt-5 flex flex-col gap-3">
      {points.map((point) => (
        <li key={point} className={`flex items-start gap-3 ${tone === "dark" ? "text-white/90" : "text-text-secondary"}`}>
          <DuoCheck className="mt-0.5 size-5" />
          <span>{point}</span>
        </li>
      ))}
    </ul>
  );
}

/** Thin crimson L at the frame's top-left corner: the one crimson mark on the card. */
const SEAL_CORNER = (
  <span aria-hidden="true" className="pointer-events-none absolute top-3 left-3 size-7 rounded-tl-lg border-t-2 border-l-2 border-seal" />
);

export function AudienceShowcase({ audiences, motion }: { audiences: Audiences; motion: { pause: string; play: string } }) {
  const { professionals: pro, nri } = audiences;
  return (
    <section aria-labelledby="home-audiences" className="home-cv home-cv-audiences bg-surface-alt py-16 md:py-24">
      <Container>
        <h2 id="home-audiences" className="sr-only">
          {audiences.heading}
        </h2>
        <div className="grid gap-6 lg:grid-cols-12">
          <article className="desk-card reveal flex flex-col overflow-hidden rounded-3xl border border-navy-900/10 bg-white shadow-card lg:col-span-6">
            <div className="p-3 sm:p-4">
              <MediaFrame photo={HOME_PHOTOS.deskSigning} alt={pro.photoAlt} overlay={SEAL_CORNER}>
                <DeskScene />
              </MediaFrame>
            </div>
            <div className="flex flex-1 flex-col px-6 pt-4 pb-8 sm:px-8">
              <p className={`${EYEBROW} text-teal-700`}>{pro.eyebrow}</p>
              <h3 className={`${H3} mt-3 text-navy-900`}>{pro.heading}</h3>
              <p className="mt-3 text-text-secondary">{pro.body}</p>
              <Points points={pro.points} tone="light" />
              <div className="mt-auto pt-8">
                <Link href={pro.cta.href} className={`${CTA_PRIMARY} group`}>
                  {pro.cta.label}
                  <ArrowRightIcon className="size-5 transition-transform duration-300 motion-safe:group-hover:translate-x-1" />
                </Link>
              </div>
            </div>
          </article>

          <article data-surface="dark" className="nri-card reveal duo-on-dark relative flex flex-col overflow-hidden rounded-3xl text-white shadow-xl lg:col-span-6">
            <div className="relative p-3 sm:p-4">
              <MediaFrame photo={HOME_PHOTOS.nriConsultation} alt={nri.photoAlt} className="aspect-video rounded-2xl ring-1 ring-white/10">
                <SceneLoop labels={motion}>
                  <MeridianScene origin={nri.sceneLabels.origin} cities={nri.sceneLabels.cities} />
                </SceneLoop>
              </MediaFrame>
            </div>
            <div className="relative flex flex-1 flex-col px-6 pt-4 pb-8 sm:px-8">
              <p className={`${EYEBROW} text-teal-300`}>{nri.eyebrow}</p>
              <h3 className={`${H3} mt-3 text-white`}>{nri.heading}</h3>
              <p className="mt-3 text-white/80">{nri.body}</p>
              <Points points={nri.points} tone="dark" />
              <div className="mt-auto pt-8">
                <Link href={nri.cta.href} className={`${CTA_ON_DARK} group`}>
                  {nri.cta.label}
                  <ArrowRightIcon className="size-5 transition-transform duration-300 motion-safe:group-hover:translate-x-1" />
                </Link>
              </div>
            </div>
          </article>
        </div>
      </Container>
    </section>
  );
}
