import Link from "next/link";
import type { CSSProperties } from "react";
import { ArrowRightIcon } from "@/components/ui/icons";
import { ScrollReveal } from "@/components/ui/ScrollReveal";
import { SERVICE_STRIP_THUMBS } from "@/data/service-media";
import { DENOMINATIONS } from "@/data/stamp/denominations";
import { serviceHref, SERVICE_KEYS, type ServiceKey } from "@/lib/domain/services/keys";
import type { CoreServiceContent } from "@/lib/domain/services/content-schema";
import type { HomeDictionary } from "@/lib/i18n/types";
import { ServiceStripMotion, ServiceStripToggle } from "./service-strip-motion";

// "All 9 services" strip (Stitch project "Hero Services Section Redesign", screen "All 9 Services
// 3D Glass Strip", 2026-12). A compact deep navy band between Who we work with and the document
// library, so the page reads light, dark, light. Styles: src/styles/service-strip.css.
// The reeded veil (<SectionTransition />) sits directly above it, so the top edge has no border and
// a shorter top padding (the veil's dark half supplies the rest); only the 1 px bottom hairline into
// the light library remains.
//
// Two tracks of frosted glass capsules glide left to right on the compositor (transform only):
//   Tier 1, foreground: the first 5 services, full scale, 36 s per loop.
//   Tier 2, recessed:   the last 4, 93 % scale and smokier glass, 52 s per loop.
//
// Train geometry. Each tier's track sits in its own full-width `.svs-carriage` (overflow-x clip,
// flex justify-end), so the track is anchored to the carriage's right edge and overflows to the
// left. The track is [Clone set B: 2 clone lists] + [Original set A: the real list], and the last
// capsule of set A sits flush at the right edge: the nose of the train is always a whole, un-sliced
// capsule. The glide moves the track right by exactly one list (a third of the track) per loop.
// Two clone lists, not one, because the strip must stay filled while it travels: one list of tier 2
// is 1,338 px wide at md+, narrower than a 1440 px screen, and two lists cover screens up to
// 2,676 px. Clones are aria-hidden and their links take tabIndex -1, so the keyboard and screen
// readers meet each service once (the real list is last in DOM order, after its clones).
//
// Kinetic entry ("train surge"). Before the strip scrolls into view, both carriages wait off-screen
// at translate3d(-105%, 0, 0), so the band below the header is empty navy, and the glides are
// paused. ServiceStripMotion flips data-entered once; each carriage then sweeps in from the left,
// hits the right edge (+18 / +14 px), rebounds (-28 / -20 px), settles (+8 / +6 px) and rests at 0.
// Its glide starts as it settles (1.05 s / 1.36 s). The header row keeps its plain ScrollReveal.
//
// Single-use values travel as inline styles: the backlight WASH, and from TIERS the train timing and
// bounce on each carriage and tier 2's recessed glass on its track. The strip renders only on the
// home page while service-strip.css ships with every route, so values used by one element live here
// and keep the shared stylesheet inside its 25 KB budget (docs/06).
//
// Everything here is a Server Component. The only client JS is service-strip-motion.tsx (the
// one-shot entry observer and the Pause/Play toggle). Photos are the 9 service WebPs from
// SERVICE_STRIP_THUMBS (128 px WebP crops, 1-3 KB each) as plain eager <img> (no next/image,
// tech.md 8). The full photos are 50-142 KB and loaded lazily, so the medals sat empty on arrival.
// The images are decorative, because the capsule title names the service.

type Strip = HomeDictionary["serviceStrip"];

/** Custom properties for an inline `style` (React types only the standard ones). */
const vars = (values: Record<`--${string}`, string>) => values as CSSProperties;

// entry: read by the svs-train keyframes on each carriage, and the glide start for its track.
// Tier 2 leaves 160 ms later, runs longer and bounces less, so it trails tier 1 in depth; each glide
// starts as its carriage settles (tier 2: 160 + 1200 ms).
// glass: tier 2's smokier, dimmer, 93 % capsules (the tokens.ts `glass` tints).
const TIERS = [
  {
    id: "t1",
    keys: SERVICE_KEYS.slice(0, 5),
    entry: vars({
      "--svs-dur": "1050ms",
      "--svs-delay": "0ms",
      "--svs-hit": "18px",
      "--svs-rebound": "-28px",
      "--svs-settle": "8px",
      "--svs-glide-delay": "1.05s",
    }),
    glass: undefined,
  },
  {
    id: "t2",
    keys: SERVICE_KEYS.slice(5),
    entry: vars({
      "--svs-dur": "1200ms",
      "--svs-delay": "160ms",
      "--svs-hit": "14px",
      "--svs-rebound": "-20px",
      "--svs-settle": "6px",
      "--svs-glide-delay": "1.36s",
    }),
    glass: vars({
      "--gap": "1.125rem",
      "--cap-bg": "linear-gradient(135deg, rgb(255 255 255 / 0.08), rgb(15 41 66 / 0.44))",
      "--cap-rim": "rgb(255 255 255 / 0.13)",
      "--cap-shadow": "inset 0 1px 0 rgb(255 255 255 / 0.16), 0 12px 24px -12px rgb(0 0 0 / 0.5)",
      "--cap-scale": "0.93",
      "--medal-rim": "rgb(255 255 255 / 0.28)",
      "--medal-ring": "rgb(255 255 255 / 0.08)",
    }),
  },
] as const;

/** Diffused horizontal backlight: teal left of centre, crimson right of centre. */
const WASH: CSSProperties = {
  backgroundImage:
    "radial-gradient(ellipse 46% 62% at 30% 64%, rgb(13 148 136 / 0.09) 0%, transparent 68%), radial-gradient(ellipse 46% 62% at 70% 64%, rgb(185 28 28 / 0.11) 0%, transparent 68%)",
};

/** Clone set B (2 clone lists), then original set A (the real list, last): see above. */
const COPIES = 3;
const REAL_COPY = COPIES - 1;

// Capsule layout from utilities that already ship site-wide; service-strip.css holds only the
// glass (rim, fill, shadow, sizes, hover lift), so the shared stylesheet stays inside its budget.
const CAP = "svs-cap relative inline-flex shrink-0 items-center gap-3.5 rounded-full py-2 pr-4 pl-2.5 no-underline";
const MEDAL = "svs-medal relative shrink-0 overflow-hidden rounded-full";
const ORB = "svs-orb ml-1 inline-flex size-9 shrink-0 items-center justify-center rounded-full";
const TAG = "svs-tag mt-0.5 whitespace-nowrap text-slate-on-dark";

const FACE_VALUES_TOKEN = "{faceValues}";

function faceValueRange(): string {
  const [first] = DENOMINATIONS;
  const last = DENOMINATIONS.at(-1) ?? first;
  return `${first.label}\u2013${last.label}`;
}

/** The tag line; `{faceValues}` becomes the face-value range in JetBrains Mono. */
function Tag({ text }: { text: string }) {
  const at = text.indexOf(FACE_VALUES_TOKEN);
  if (at < 0) return <span className={TAG}>{text}</span>;
  return (
    <span className={TAG}>
      {text.slice(0, at)}
      <span className="font-mono tracking-tight tabular-nums">{faceValueRange()}</span>
      {text.slice(at + FACE_VALUES_TOKEN.length)}
    </span>
  );
}

interface CapsuleProps {
  serviceKey: ServiceKey;
  title: string;
  tag: string;
  clone: boolean;
}

function Capsule({ serviceKey, title, tag, clone }: CapsuleProps) {
  const thumb = SERVICE_STRIP_THUMBS[serviceKey];
  return (
    <li>
      <Link href={serviceHref(serviceKey)} className={CAP} data-service={serviceKey} tabIndex={clone ? -1 : undefined}>
        <span className={MEDAL}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={thumb} width={64} height={64} alt="" decoding="async" className="size-full object-cover" />
        </span>
        <span className="flex min-w-0 flex-col">
          <span className="svs-title font-display leading-tight font-semibold tracking-[-0.01em] whitespace-nowrap">{title}</span>
          <Tag text={tag} />
        </span>
        <span aria-hidden="true" className={ORB}>
          <ArrowRightIcon className="size-4" />
        </span>
      </Link>
    </li>
  );
}

export function ServiceStrip({ strip, services }: { strip: Strip; services: readonly Pick<CoreServiceContent, "key" | "title">[] }) {
  const titles = new Map(services.map((service) => [service.key, service.title]));

  const intro = (
    <div className="flex min-w-0 flex-col gap-3.5">
      <p className="inline-flex items-center gap-2.5 text-xs font-semibold tracking-widest text-ink-on-dark uppercase">
        <span aria-hidden="true" className="block h-3.5 w-0.5 shrink-0 bg-brand-crimson" />
        {strip.eyebrow}
      </p>
      <h2 id="home-service-strip" className="text-h2 font-medium text-ink-on-dark">
        {strip.heading} <em className="text-crimson-on-dark italic">{strip.headingHighlight}</em>
      </h2>
    </div>
  );

  const action = (
    <Link
      href={strip.compare.href}
      className="group inline-flex min-h-11 items-center gap-2 rounded-full border border-white/18 bg-white/[0.06] px-5 text-small font-semibold text-white no-underline shadow-md shadow-navy-950/30 transition-[background-color,border-color,translate] duration-200 hover:border-white/30 hover:bg-white/10 motion-safe:hover:-translate-y-0.5"
    >
      {strip.compare.label}
      <ArrowRightIcon className="size-4 shrink-0 transition-transform duration-300 motion-safe:group-hover:translate-x-1" />
    </Link>
  );

  return (
    <section
      aria-labelledby="home-service-strip"
      data-surface="dark"
      className="svs home-cv relative isolate overflow-hidden border-b border-white/8 bg-brand-navy-dark bg-grid-architectural-dark pt-14 pb-16 lg:pt-20 lg:pb-20"
    >
      <div aria-hidden="true" className="svs-wash pointer-events-none absolute inset-0 -z-10" style={WASH} />
      <ServiceStripMotion>
        <ScrollReveal className="mx-auto flex w-full max-w-[1200px] flex-wrap items-end justify-between gap-x-6 gap-y-5 px-4 md:px-6">
          {intro}
          <div className="flex items-center gap-3">
            <ServiceStripToggle labels={strip.motion} />
            {action}
          </div>
        </ScrollReveal>
        {/* The clipped viewport: the island observes it (its last child) for the one-shot entry. */}
        <div className="svs-viewport mt-10 lg:mt-12">
          <div className="svs-stage flex flex-col gap-4 lg:gap-5">
            {TIERS.map((tier) => (
              // Train carriage: the one-shot surge and bounce only. The inner track keeps its glide.
              <div key={tier.id} className={`svs-carriage svs-carriage-${tier.id}`} style={tier.entry}>
                <div className={`svs-track svs-${tier.id}`} style={tier.glass}>
                  {Array.from({ length: COPIES }, (_, copy) => {
                    const clone = copy !== REAL_COPY;
                    return (
                      <ul key={copy} className={clone ? "svs-set svs-clone" : "svs-set"} aria-hidden={clone ? true : undefined}>
                        {tier.keys.flatMap((key) => {
                          const title = titles.get(key);
                          return title ? [<Capsule key={key} serviceKey={key} title={title} tag={strip.tags[key]} clone={clone} />] : [];
                        })}
                      </ul>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      </ServiceStripMotion>
    </section>
  );
}
