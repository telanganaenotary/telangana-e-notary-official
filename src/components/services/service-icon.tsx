import type { ReactNode } from "react";
import { DuoIcon } from "@/components/ui/duo-icon";
import type { ServiceKey } from "@/lib/domain/services/keys";

// One distinct dual-tone glyph per core service (docs/11 Amendment A2). Decorative: the card title
// names the service. Shared by the home bento and /services. Generic shapes only: no emblem, seal
// of any authority or government motif.

const GLYPHS: Readonly<Record<ServiceKey, ReactNode>> = {
  // Stamp paper sheet with a perforated stamp corner.
  "e-bond-paper": (
    <>
      <rect className="duo-b" x="9" y="7.5" width="17" height="21" rx="3" />
      <rect className="duo-l" x="6" y="4.5" width="18" height="23" rx="2.25" />
      <rect className="duo-a" x="14.5" y="8" width="6.5" height="7.5" rx="1" strokeDasharray="1.6 1.6" />
      <circle className="duo-d" cx="17.75" cy="11.75" r="1.4" />
      <path className="duo-l" d="M9.5 19.5h11M9.5 23.5h7" />
    </>
  ),
  // Appointment calendar with a check seal: booking an in-person notarisation.
  "notarise-now": (
    <>
      <circle className="duo-b" cx="21" cy="21.5" r="8" />
      <rect className="duo-l" x="4.5" y="6.5" width="19" height="17.5" rx="2.5" />
      <path className="duo-l" d="M4.5 11.5h19M9.5 4.5v4M18.5 4.5v4M8.5 15.5h3M8.5 19.5h2" />
      <circle className="duo-a" cx="21.5" cy="22" r="5.25" />
      <path className="duo-a" d="m19.25 22 1.6 1.6 3.1-3.2" />
    </>
  ),
  // Draft sheet with a pen.
  "document-drafting": (
    <>
      <rect className="duo-b" x="8.5" y="7" width="15" height="21" rx="3" />
      <path className="duo-l" d="M17 27.5H8.5a2 2 0 0 1-2-2v-19a2 2 0 0 1 2-2h10.5l4 4v5" />
      <path className="duo-l" d="M10.5 10.5h6.5M10.5 14.5h8.5M10.5 18.5h4.5" />
      <path className="duo-a" d="m27.2 15.8-8.4 8.4-3.3.9.9-3.3 8.4-8.4a1.7 1.7 0 0 1 2.4 2.4Z" />
    </>
  ),
  // Sworn statement: a sheet with a ribboned seal.
  affidavit: (
    <>
      <rect className="duo-b" x="9" y="6.5" width="16" height="17" rx="3" />
      <path className="duo-l" d="M15.5 27.5h-7a2 2 0 0 1-2-2v-19a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2v7" />
      <path className="duo-l" d="M10 10h10M10 14h7.5M10 18h4" />
      <circle className="duo-a" cx="22" cy="20.5" r="4.25" />
      <path className="duo-a" d="m19.9 24.2-1 4.3 3.1-1.6 3.1 1.6-1-4.3" />
    </>
  ),
  // Clipboard checklist.
  "meeseva-application": (
    <>
      <rect className="duo-b" x="9" y="9" width="17" height="19.5" rx="3" />
      <rect className="duo-l" x="6.5" y="6" width="19" height="22" rx="2.5" />
      <rect className="duo-l" x="12" y="3.5" width="8" height="4.5" rx="1.25" />
      <path className="duo-a" d="m10 14.5 1.6 1.6 3-3.2M10 21.5l1.6 1.6 3-3.2" />
      <path className="duo-l" d="M17.5 14.5h4.5M17.5 22h4.5" />
    </>
  ),
  // Two speech bubbles: a consultation request.
  "legal-suggestion": (
    <>
      <rect className="duo-b" x="7.5" y="7" width="17" height="12" rx="4" />
      <path className="duo-l" d="M4.5 8.5A3.5 3.5 0 0 1 8 5h10.5A3.5 3.5 0 0 1 22 8.5v5a3.5 3.5 0 0 1-3.5 3.5H12l-4.5 3.5V17A3.5 3.5 0 0 1 4.5 13.5Z" />
      <path className="duo-l" d="M9.5 11h.01M13.25 11h.01M17 11h.01" strokeWidth={2.4} />
      <path className="duo-a" d="M25.5 12.5A2.5 2.5 0 0 1 28 15v4.5a2.5 2.5 0 0 1-2.5 2.5H25v3.5L20.5 22h-3a2.5 2.5 0 0 1-2.5-2.5v-.5" />
    </>
  ),
  // A person with a brief case.
  "hire-an-advocate": (
    <>
      <circle className="duo-b" cx="13" cy="17" r="10" />
      <circle className="duo-l" cx="12.5" cy="9" r="4.25" />
      <path className="duo-l" d="M4.5 26.5c0-4.7 3.6-8.5 8-8.5 1.6 0 3 .5 4.3 1.3" />
      <rect className="duo-a" x="18.5" y="18.5" width="10" height="8.5" rx="1.5" />
      <path className="duo-a" d="M21.5 18.5V17h4v1.5M18.5 22.5h10" />
    </>
  ),
  // A notice leaving its envelope, with a small seal.
  "advocate-notice": (
    <>
      <rect className="duo-b" x="7" y="13.5" width="21" height="14" rx="2.5" />
      <path className="duo-a" d="M8.5 14.5V5.5h15v9M12 9h8M12 12.5h5" />
      <rect className="duo-l" x="4.5" y="11.5" width="23" height="15.5" rx="2" />
      <path className="duo-l" d="m5 12.5 11 8 11-8" />
      <circle className="duo-d" cx="16" cy="20.5" r="1.6" />
    </>
  ),
  // An application form with a photo box and character boxes (NSDL PAN support). No card, no logo.
  "pan-card": (
    <>
      <rect className="duo-b" x="9" y="7.5" width="17" height="21" rx="3" />
      <rect className="duo-l" x="5.5" y="4.5" width="19" height="23" rx="2.25" />
      <rect className="duo-a" x="15.5" y="8" width="5.5" height="6.5" rx="1" />
      <circle className="duo-d" cx="18.25" cy="10.6" r="1.2" />
      <path className="duo-l" d="M9 9h4M9 12.5h4" />
      <path className="duo-a" d="M9 18h12v4H9ZM12 18v4M15 18v4M18 18v4" />
    </>
  ),
};

export function ServiceIcon({ serviceKey, className }: { serviceKey: ServiceKey; className?: string }) {
  return (
    <DuoIcon name={serviceKey} className={className}>
      {GLYPHS[serviceKey]}
    </DuoIcon>
  );
}
