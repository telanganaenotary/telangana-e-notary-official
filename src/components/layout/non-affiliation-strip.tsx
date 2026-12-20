"use client";

import { usePathname } from "next/navigation";
import { InfoIcon } from "@/components/ui/icons";
import { Container } from "./container";

// Non-affiliation strip (docs/02 §4.1, docs/05 §2.2, product guardrail 1): every public page
// except home, top, always visible, not dismissible. role="note", 14 px, amber-800 on amber-50
// (6.84:1). Hidden on `/` by owner decision (requested twice; do not re-add it on home). The
// home page still carries the full non-affiliation disclaimer in the footer.
// Every public route is prerendered with known params, so usePathname resolves at build time and
// needs no Suspense boundary (next/dist/docs use-pathname.md, Cache Components).

export function NonAffiliationStrip({ text }: { text: string }) {
  if (usePathname() === "/") return null;
  return (
    <div role="note" className="border-b border-amber-brand bg-amber-50 text-small text-amber-800">
      <Container className="flex items-center gap-2 py-2">
        <InfoIcon className="size-4 shrink-0 text-amber-brand" />
        <p>{text}</p>
      </Container>
    </div>
  );
}
