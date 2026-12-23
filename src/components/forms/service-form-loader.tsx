"use client";

import dynamic from "next/dynamic";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import type { ServiceFormProps } from "@/components/forms/service-form";
import { buttonClasses } from "@/components/ui/button";
import type { ServiceKey } from "@/lib/domain/services/keys";
import type { FormsDictionary } from "@/lib/i18n/types";

// ServiceFormLoader (docs/06 6, docs/02 A5): the form island loads late. The heavy part (react-hook-form,
// Zod, libphonenumber `min`, the field groups) is a `next/dynamic` chunk that is requested only when
//   - `#request` comes within 600 px of the viewport (IntersectionObserver, rootMargin 600px), or
//   - the URL hash is `#request` (a "Request this document" link, a "Request a call back" button), or
//   - the person activates the placeholder button (or tabs into it).
// Until then, and while the chunk downloads, a static placeholder of about the form's height holds the
// space, so the page does not shift when the form appears (CLS <= 0.05).

/**
 * Approximate rendered height of each form on first show, in rem, used for the placeholder. These are
 * estimates (contact block plus the service fields at mobile width; the e-Bond stepper shows only step 1
 * and an advocate service shows only the BCI gate), not measurements. The Playwright CLS test (docs/06 6)
 * is the check, and these numbers are the knob to adjust.
 */
export const PLACEHOLDER_MIN_HEIGHT_REM: Readonly<Record<ServiceKey, number>> = {
  "e-bond-paper": 34,
  "notarise-now": 90,
  "document-drafting": 100,
  "affidavit": 100,
  "meeseva-application": 90,
  "legal-suggestion": 24,
  "hire-an-advocate": 24,
  "advocate-notice": 24,
  // Contact block plus two radio groups and the notes (the conditional fields start hidden).
  "pan-card": 90,
};

interface PlaceholderContextValue {
  service: ServiceKey;
  forms: FormsDictionary;
  onStart?: () => void;
  loading: boolean;
  /** Id of a heading outside the loader that names the request block; the placeholder then has no H2 of its own. */
  labelledBy?: string;
}

const PlaceholderContext = createContext<PlaceholderContextValue | null>(null);

/** Static shell shown before and during the load. Reads its copy from the loader through context. */
function FormPlaceholder() {
  const ctx = useContext(PlaceholderContext);
  if (!ctx) return null;
  const { service, forms, onStart, loading, labelledBy } = ctx;
  return (
    <section
      id="request"
      aria-labelledby={labelledBy ?? "request-placeholder-heading"}
      aria-busy={loading || undefined}
      data-service={service}
      style={{ minHeight: `${PLACEHOLDER_MIN_HEIGHT_REM[service]}rem` }}
      className="scroll-mt-24"
    >
      {labelledBy ? null : (
        <h2 id="request-placeholder-heading" className="text-h2 font-semibold text-text">
          {forms.common.requestHeading}
        </h2>
      )}
      <p aria-live="polite" className={`${labelledBy ? "" : "mt-3 "}min-h-6 text-text-secondary`}>
        {loading ? forms.common.formLoading : ""}
      </p>
      <button type="button" onClick={onStart} className={buttonClasses("primary", "mt-3")}>
        {forms.common.startRequest}
      </button>
    </section>
  );
}

// The chunk is client-only: the form reads the URL (`?item=`) and sessionStorage (the BCI gate).
const ServiceForm = dynamic(() => import("@/components/forms/service-form").then((module) => module.ServiceForm), {
  ssr: false,
  loading: () => <FormPlaceholder />,
});

const NEAR_VIEWPORT = "600px 0px";
const REQUEST_HASH = "#request";

export interface ServiceFormLoaderProps extends ServiceFormProps {
  /** Id of the visible heading that names the request block (the service page's request band). */
  labelledBy?: string;
}

export function ServiceFormLoader({ labelledBy, ...props }: ServiceFormLoaderProps) {
  const [load, setLoad] = useState(false);
  const shell = useRef<HTMLDivElement>(null);
  const focusShell = useRef(false);

  // Start on a `#request` link, on proximity, or when the placeholder gets focus or a click.
  useEffect(() => {
    if (load) return;
    const start = () => setLoad(true);
    const onHash = () => {
      if (window.location.hash === REQUEST_HASH) start();
    };
    window.addEventListener("hashchange", onHash);

    const target = shell.current;
    if (window.location.hash === REQUEST_HASH || !target || typeof IntersectionObserver === "undefined") {
      // Not a state update in this render: the effect only schedules it.
      const frame = requestAnimationFrame(start);
      return () => {
        cancelAnimationFrame(frame);
        window.removeEventListener("hashchange", onHash);
      };
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) start();
      },
      { rootMargin: NEAR_VIEWPORT },
    );
    observer.observe(target);
    return () => {
      observer.disconnect();
      window.removeEventListener("hashchange", onHash);
    };
  }, [load]);

  // The placeholder button disappears when the form replaces it, so focus waits on the wrapper.
  useEffect(() => {
    if (load && focusShell.current) {
      focusShell.current = false;
      shell.current?.focus({ preventScroll: true });
    }
  }, [load]);

  function onStart() {
    focusShell.current = true;
    setLoad(true);
  }

  return (
    <PlaceholderContext.Provider value={{ service: props.service, forms: props.forms, onStart, loading: load, ...(labelledBy ? { labelledBy } : {}) }}>
      <div ref={shell} tabIndex={-1} className="focus:outline-none" onFocusCapture={() => setLoad(true)}>
        {load ? <ServiceForm {...props} /> : <FormPlaceholder />}
      </div>
    </PlaceholderContext.Provider>
  );
}
