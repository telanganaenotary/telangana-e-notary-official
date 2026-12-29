"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import type { CorporateEnquiryFormProps } from "@/components/forms/corporate-enquiry-form";
import { buttonClasses } from "@/components/ui/button";

// CorporateEnquiryLoader: the form island of /corporate-desk loads late, like ServiceFormLoader. The
// heavy chunk (react-hook-form, Zod, the phone library, the field group) is requested only when
//   - #corporate-enquiry comes within 600 px of the viewport, or
//   - the URL hash is #corporate-enquiry (the hero button), or
//   - the person activates the placeholder button.
// Until then a static placeholder of about the form's height holds the space.

const NEAR_VIEWPORT = "600px 0px";
const REQUEST_HASH = "#corporate-enquiry";
const PLACEHOLDER_MIN_HEIGHT_REM = 70;

interface PlaceholderProps {
  startLabel: string;
  onStart: () => void;
}

function Placeholder({ startLabel, onStart }: PlaceholderProps) {
  return (
    <div style={{ minHeight: `${PLACEHOLDER_MIN_HEIGHT_REM}rem` }}>
      <button type="button" onClick={onStart} className={buttonClasses("primary", "mt-3")}>
        {startLabel}
      </button>
    </div>
  );
}

const CorporateEnquiryForm = dynamic(() => import("@/components/forms/corporate-enquiry-form").then((module) => module.CorporateEnquiryForm), {
  ssr: false,
  // Holds the form's height while the chunk downloads, so the page does not shift.
  loading: () => <div aria-hidden="true" style={{ minHeight: `${PLACEHOLDER_MIN_HEIGHT_REM}rem` }} />,
});

export function CorporateEnquiryLoader(props: CorporateEnquiryFormProps) {
  const [load, setLoad] = useState(false);
  const shell = useRef<HTMLDivElement>(null);
  const focusShell = useRef(false);

  useEffect(() => {
    if (load) return;
    const start = () => setLoad(true);
    const onHash = () => {
      if (window.location.hash === REQUEST_HASH) start();
    };
    window.addEventListener("hashchange", onHash);

    const target = shell.current;
    if (window.location.hash === REQUEST_HASH || !target || typeof IntersectionObserver === "undefined") {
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
    <div ref={shell} tabIndex={-1} className="focus:outline-none" onFocusCapture={() => setLoad(true)}>
      {load ? (
        <CorporateEnquiryForm {...props} />
      ) : (
        <Placeholder startLabel={props.copy.start} onStart={onStart} />
      )}
    </div>
  );
}
