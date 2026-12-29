"use client";

import { Turnstile, type TurnstileInstance } from "@marsidev/react-turnstile";
import { useCallback, useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import { turnstileAction } from "@/lib/domain/enquiry/turnstile-action";
import type { EnquiryServiceKey } from "@/lib/domain/enquiry/schema";
import { turnstileSiteKey } from "@/lib/env/public";
import type { FormsDictionary } from "@/lib/i18n/types";

// TurnstileField (docs/04 A4.2, docs/02 A6 rule 9). The Cloudflare widget is created only when its
// container is within 300 px of the viewport, so the Turnstile script is not fetched on a page
// where nobody reaches the form. Appearance is "always": the light badge is shown right above the submit button. The
// token goes to the parent through `onToken` (null when it expires or fails). The parent calls
// `reset()` after a 403, which asks for a new token.
//
// Without IntersectionObserver (very old browsers) the widget mounts at once.

export interface TurnstileHandle {
  reset: () => void;
}

interface TurnstileFieldProps {
  service: EnquiryServiceKey;
  dict: FormsDictionary["turnstile"];
  onToken: (token: string | null) => void;
  ref?: Ref<TurnstileHandle>;
  id?: string;
}

export const TURNSTILE_MOUNT_MARGIN = "300px";

export function TurnstileField({ service, dict, onToken, ref, id = "meta-turnstileToken" }: TurnstileFieldProps) {
  const container = useRef<HTMLDivElement>(null);
  const widget = useRef<TurnstileInstance | undefined>(undefined);
  const [near, setNear] = useState(() => typeof IntersectionObserver === "undefined" && typeof window !== "undefined");
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const node = container.current;
    if (near || !node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setNear(true);
          observer.disconnect();
        }
      },
      { rootMargin: TURNSTILE_MOUNT_MARGIN },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [near]);

  const reset = useCallback(() => {
    onToken(null);
    setFailed(false);
    widget.current?.reset();
  }, [onToken]);

  useImperativeHandle(ref, () => ({ reset }), [reset]);

  return (
    <div id={id} ref={container} tabIndex={-1} className="min-h-16">
      {near ? (
        <Turnstile
          ref={widget}
          siteKey={turnstileSiteKey}
          options={{ action: turnstileAction(service), appearance: "always", theme: "light", size: "flexible", language: "auto" }}
          onSuccess={(token) => {
            setFailed(false);
            onToken(token);
          }}
          onExpire={() => onToken(null)}
          onError={() => {
            onToken(null);
            setFailed(true);
          }}
        />
      ) : null}
      {failed ? (
        <p role="alert" className="mt-2 text-small font-semibold text-danger">
          {dict.failed}{" "}
          <button type="button" onClick={reset} className="min-h-11 font-semibold text-teal-700 underline underline-offset-2">
            {dict.retry}
          </button>
        </p>
      ) : null}
    </div>
  );
}
