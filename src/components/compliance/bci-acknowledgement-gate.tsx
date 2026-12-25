"use client";

import { useEffect, useRef, useSyncExternalStore, type ReactNode } from "react";
import { Button, ButtonLink } from "@/components/ui/button";
import { track } from "@/lib/analytics/track";
import type { ServiceKey } from "@/lib/domain/services/keys";
import type { ServicesStaticDictionary } from "@/lib/i18n/types";

// BciAcknowledgementGate (docs/02 §5, docs/05 §2.4). An inline panel, not a modal: no focus trap,
// the page stays usable. Acceptance lives in sessionStorage only (cleared when the tab closes; no
// cookie, no server record). On accept the gated content renders and focus moves to its heading.

const STORAGE_KEY = "ten.bci-acknowledged";
const CHANGE_EVENT = "ten:bci-acknowledged";

function read(): boolean {
  try {
    return window.sessionStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return false; // storage blocked: the gate simply shows each time
  }
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

// Only if sessionStorage is unavailable (blocked, or full) is the acceptance kept in memory, for this
// page view. When storage works it is the single source of truth, so clearing it re-shows the gate.
let memoryAccepted = false;

function snapshot(): boolean {
  return memoryAccepted || read();
}

interface BciAcknowledgementGateProps {
  service: ServiceKey;
  dict: ServicesStaticDictionary["bciGate"];
  /** Heading shown above the gated content once accepted. Receives focus on accept. */
  revealedHeading: string;
  /** Where "Go back" leads. */
  backHref: string;
  /** The gated content (server-rendered by the page). */
  children: ReactNode;
}

export function BciAcknowledgementGate({ service, dict, revealedHeading, backHref, children }: BciAcknowledgementGateProps) {
  const acknowledged = useSyncExternalStore(subscribe, snapshot, () => false);
  const revealedRef = useRef<HTMLHeadingElement>(null);
  const focusOnReveal = useRef(false);

  useEffect(() => {
    if (acknowledged && focusOnReveal.current) {
      focusOnReveal.current = false;
      revealedRef.current?.focus();
    }
  }, [acknowledged]);

  function accept() {
    try {
      window.sessionStorage.setItem(STORAGE_KEY, "1");
    } catch {
      memoryAccepted = true; // storage unavailable: keep the in-memory flag only
    }
    focusOnReveal.current = true;
    track("bci_acknowledged", { service });
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }

  if (acknowledged) {
    return (
      <div>
        <h2 ref={revealedRef} tabIndex={-1} className="mb-4 text-h2 font-semibold text-text focus:outline-none">
          {revealedHeading}
        </h2>
        {children}
      </div>
    );
  }

  return (
    <section aria-labelledby="bci-gate-heading" className="rounded-card border border-border-control bg-surface-alt p-5 md:p-6">
      <h2 id="bci-gate-heading" className="text-h2 font-semibold text-text">
        {dict.heading}
      </h2>
      <p className="mt-3">{dict.intro}</p>
      <ul className="mt-3 list-disc space-y-2 pl-6">
        {dict.confirmations.map((text) => (
          <li key={text}>{text}</li>
        ))}
      </ul>
      <div className="mt-5 flex flex-wrap gap-3">
        <Button onClick={accept}>{dict.agree}</Button>
        <ButtonLink href={backHref} variant="secondary">
          {dict.back}
        </ButtonLink>
      </div>
    </section>
  );
}
