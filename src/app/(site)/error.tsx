"use client";

import { Button } from "@/components/ui/button";
import { Container } from "@/components/layout/container";
import { errorPage } from "@/content/en/error-page";
import { SITE } from "@/data/site";

// Error boundary for every (site) route (docs/02 A6). It sits inside the layout, so the header and
// footer stay on screen. Next 16 passes `retry`, which re-fetches and re-renders the segment; the
// docs recommend it over `reset` (node_modules/next/dist/docs/.../error.md). The error itself is
// never rendered: its message can carry server details.

export default function SiteError({ retry }: { error: unknown; retry: () => void }) {
  // The template has one {email} placeholder. Splitting it keeps the address a real link.
  const [before = "", after = ""] = errorPage.contactTemplate.split("{email}");
  return (
    <Container className="py-12 md:py-20">
      <div role="alert" className="flex flex-col gap-4">
        <h1 className="text-h1 font-semibold tracking-[-0.02em] text-text">{errorPage.title}</h1>
        <p className="max-w-prose text-body-lg text-text-secondary">{errorPage.body}</p>
        <p className="text-text-secondary">
          {before}
          <a href={`mailto:${SITE.email.support}`} className="font-semibold text-teal-700 underline underline-offset-4 hover:text-teal-800">
            {SITE.email.support}
          </a>
          {after}
        </p>
        <div>
          <Button onClick={() => retry()}>{errorPage.retryLabel}</Button>
        </div>
      </div>
    </Container>
  );
}
