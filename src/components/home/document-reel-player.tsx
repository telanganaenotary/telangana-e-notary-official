"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

// DocumentReelPlayer island: the only client JS of the document library and MeeSeva section. It
// plays the three short desk clips (src/data/home-media.ts DOCUMENT_REEL) as one seamless loop,
// vv1 -> vv2 -> vv3 -> vv1, inside the left card's inset stage.
// - Two stacked <video> slots (double buffer). The front slot plays; the hidden slot already holds
//   the next clip. About 0.45 s before the front clip ends, the hidden one starts and the two
//   crossfade on opacity only (home.css `.dl-clip`, 450 ms). After the fade, the slot that went to
//   the back loads the clip after next. A clip that ends holds its last frame, so there is never a
//   black frame between clips.
// - Nothing downloads at first (preload="none", no src). An IntersectionObserver with a 250 px
//   margin attaches the sources when the stage comes near the viewport, plays while it is near,
//   and pauses it once it is scrolled away or the tab is hidden.
// - `prefers-reduced-motion: reduce`: no autoplay. Only the first clip loads, showing its first
//   frame, and the toggle starts in the paused state, so the visitor can choose to play it.
// - The toggle is a 44 px smoky glass circle. Its accessible name says what it does next ("Pause
//   ..." / "Play ..."), and `aria-pressed` is true while paused (WCAG 2.2.2). The clip bars are
//   decorative. The videos are muted, never focusable and aria-hidden: the card copy carries the
//   meaning.

/** Crossfade length in seconds (home.css `.dl-clip` uses the same 450 ms). */
const FADE = 0.45;
const REDUCE = "(prefers-reduced-motion: reduce)";

type Slot = 0 | 1;

interface DocumentReelPlayerProps {
  /** Clip URLs in play order (at least two). */
  clips: readonly string[];
  labels: { pause: string; play: string };
  /** Server-rendered overlays (the status pill), drawn over the shade and under the controls. */
  children?: ReactNode;
}

const nearEnd = (v: HTMLVideoElement) => Number.isFinite(v.duration) && v.duration > 0 && v.duration - v.currentTime <= FADE;
const refused = (e: unknown) => e instanceof DOMException && e.name === "NotAllowedError";

export function DocumentReelPlayer({ clips, labels, children }: DocumentReelPlayerProps) {
  // The two video slots live in this layer; the effect finds them there.
  const media = useRef<HTMLDivElement>(null);
  // Which slot is in front, and which clip each slot holds.
  const [front, setFront] = useState<Slot>(0);
  const [slotClips, setSlotClips] = useState<readonly [number, number]>([0, 1 % clips.length]);
  // `armed`: the stage came near the viewport once, so the sources are attached. `warm`: the reel
  // has played once, so the hidden slot may buffer the next clip.
  const [armed, setArmed] = useState(false);
  const [warm, setWarm] = useState(false);
  const [paused, setPaused] = useState(false);
  // The same facts for the media event handlers, which outlive a render.
  const live = useRef({ front: 0 as Slot, paused: false, near: false, armed: false, swapping: false });
  const sync = useRef<() => void>(() => {});

  useEffect(() => {
    const [a, b] = media.current?.querySelectorAll("video") ?? [];
    if (!a || !b) return;
    const vids = [a, b] as const;
    const s = live.current;
    const reduce = matchMedia(REDUCE);
    let fadeTimer = 0;
    for (const v of vids) v.muted = true;

    const hold = (on: boolean) => {
      s.paused = on;
      setPaused(on);
    };
    const allowed = () => s.armed && s.near && !s.paused && !document.hidden;

    // Start the hidden slot under the front one, bring it to the front (the crossfade), then load
    // the clip after next into the slot that went to the back.
    const advance = () => {
      if (s.swapping) return;
      s.swapping = true;
      const next: Slot = s.front === 0 ? 1 : 0;
      const incoming = vids[next];
      const outgoing = vids[s.front];
      incoming.play().then(
        () => {
          s.front = next;
          setFront(next);
          fadeTimer = window.setTimeout(() => {
            outgoing.pause();
            setSlotClips((prev) => {
              const after = ((prev[next] ?? 0) + 1) % clips.length;
              return next === 0 ? [prev[0], after] : [after, prev[1]];
            });
            s.swapping = false;
          }, FADE * 1000);
        },
        (e: unknown) => {
          // An AbortError only means a pause() overtook this play(): the next sync retries.
          s.swapping = false;
          if (refused(e)) hold(true);
        },
      );
    };

    const run = () => {
      if (!s.armed) return;
      const v = vids[s.front];
      if (!allowed()) {
        for (const x of vids) if (!x.paused) x.pause();
        return;
      }
      if (s.swapping) {
        // Mid-crossfade: keep the front clip moving; the fade timer finishes the swap.
        if (v.paused) v.play().catch(() => {});
        return;
      }
      if (v.ended || nearEnd(v)) advance();
      else if (v.paused)
        v.play().then(
          () => setWarm(true),
          (e: unknown) => refused(e) && hold(true),
        );
    };
    sync.current = run;

    const onTime = (e: Event) => {
      const v = e.currentTarget;
      if (v === vids[s.front] && !s.swapping && allowed() && v instanceof HTMLVideoElement && nearEnd(v)) advance();
    };
    for (const v of vids) {
      v.addEventListener("timeupdate", onTime);
      v.addEventListener("ended", onTime);
    }

    const onReduce = () => {
      if (reduce.matches) hold(true);
      run();
    };
    if (reduce.matches) hold(true);

    const io = new IntersectionObserver(
      ([entry]) => {
        s.near = Boolean(entry?.isIntersecting);
        if (s.near && !s.armed) {
          s.armed = true;
          setArmed(true); // the sources attach on this render; the effect below then calls run()
        } else run();
      },
      { rootMargin: "250px 0px" },
    );
    io.observe(a);
    document.addEventListener("visibilitychange", run);
    reduce.addEventListener("change", onReduce);
    return () => {
      window.clearTimeout(fadeTimer);
      io.disconnect();
      document.removeEventListener("visibilitychange", run);
      reduce.removeEventListener("change", onReduce);
      for (const v of vids) {
        v.removeEventListener("timeupdate", onTime);
        v.removeEventListener("ended", onTime);
      }
    };
  }, [clips.length]);

  // Play (or pause) once React has committed a source change.
  useEffect(() => {
    sync.current();
  }, [armed, warm, front, slotClips]);

  const toggle = () => {
    const s = live.current;
    s.paused = !s.paused;
    setPaused(s.paused);
    sync.current();
  };

  const active = slotClips[front];
  const label = paused ? labels.play : labels.pause;

  return (
    <div className="absolute inset-0" data-paused={paused ? "" : undefined} data-clip={active + 1}>
      <div ref={media} aria-hidden="true" className="absolute inset-0">
        {([0, 1] as const).map((i) => {
          const isFront = i === front;
          // The front slot gets its source as soon as the stage is near; the back slot only once
          // the reel has played, so a reduced-motion visit downloads one clip.
          const src = armed && (isFront || warm) ? clips[slotClips[i]] : undefined;
          return (
            <video
              key={i}
              src={src}
              className="dl-clip absolute inset-0 size-full object-cover"
              data-front={isFront ? "" : undefined}
              muted
              playsInline
              preload={src ? "auto" : "none"}
              disablePictureInPicture
              disableRemotePlayback
              tabIndex={-1}
            />
          );
        })}
        <span className="dl-shade absolute inset-0" />
      </div>

      {children}

      <div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-3 sm:inset-x-4 sm:bottom-4">
        {/* One bar per clip; the playing clip's bar is white. */}
        <span aria-hidden="true" className="flex items-center gap-1.5">
          {clips.map((clip, i) => (
            <span key={clip} data-on={i === active ? "" : undefined} className={`h-1 w-6 rounded-full transition-colors duration-300 ${i === active ? "bg-white" : "bg-white/35"}`} />
          ))}
        </span>
        <button
          type="button"
          className="dl-smoke inline-flex size-11 shrink-0 items-center justify-center rounded-full text-white transition-colors hover:bg-brand-navy"
          aria-label={label}
          aria-pressed={paused}
          title={label}
          onClick={toggle}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false" className="size-4 fill-current">
            {paused ? <path d="M5 3.2v9.6c0 .5.6.8 1 .5l7-4.8a.6.6 0 0 0 0-1L6 2.7c-.4-.3-1 0-1 .5Z" /> : <path d="M4 3h2.6v10H4zM9.4 3H12v10H9.4z" />}
          </svg>
        </button>
      </div>
    </div>
  );
}
