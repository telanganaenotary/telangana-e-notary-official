"use client";

import { usePathname } from "next/navigation";
import { InfoIcon } from "@/components/ui/icons";
import { Container } from "./container";

// Non-affiliation strip (docs/02 §4.1, docs/05 §2.2): every public page except home, top, always visible,
// not dismissible. role="note", 14 px, amber-800 on amber-50 (6.84:1).

export function NonAffiliationStrip({ text }: { text: string }) {
  // Hidden on the home page only (owner request); shown on every other page.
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
