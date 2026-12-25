import type { ReactNode } from "react";
import { ServiceIcon } from "@/components/services/service-icon";
import { DuoIcon } from "@/components/ui/duo-icon";
import type { HomeIconName } from "@/lib/i18n/types";

// Dual-tone home icons (docs/11 Amendment A2): hero assurances, lifecycle nodes, process stations,
// finder shortcuts, library kinds and MeeSeva departments. Decorative only; each sits beside text.
// Crimson (`duo-d`) appears as a single micro dot in a few glyphs, never as a fill.

const GLYPHS: Readonly<Record<Exclude<HomeIconName, "affidavit">, ReactNode>> = {
  // Sheet with a pointer: an online enquiry.
  enquiry: (
    <>
      <rect className="duo-b" x="8.5" y="7" width="14.5" height="20" rx="3" />
      <path className="duo-l" d="M16 27.5H8.5a2 2 0 0 1-2-2v-19a2 2 0 0 1 2-2h10l4 4v5.5" />
      <path className="duo-l" d="M10.5 10.5h6M10.5 14.5h8M10.5 18.5h3.5" />
      <path className="duo-a" d="m18.5 17 9 3.4-3.9 1.4-1.4 3.9Z" />
    </>
  ),
  // Handset with call waves.
  callback: (
    <>
      <circle className="duo-b" cx="13" cy="18.5" r="9.5" />
      <path className="duo-l" d="M8.6 5h3.2l1.6 4.7-2.2 1.5a13 13 0 0 0 5.6 5.6l1.5-2.2 4.7 1.6v3.2a2 2 0 0 1-2.1 2A16 16 0 0 1 6.6 7.1 2 2 0 0 1 8.6 5Z" />
      <path className="duo-a" d="M19.5 4.5a8 8 0 0 1 8 8M19.5 8.75a3.75 3.75 0 0 1 3.75 3.75" />
    </>
  ),
  // Shield holding a card: a secure payment link.
  payment: (
    <>
      <circle className="duo-b" cx="16" cy="16.5" r="10" />
      <path className="duo-l" d="M16 3.5 26 7v8c0 6.4-4.2 11.1-10 13.5C10.2 26.1 6 21.4 6 15V7Z" />
      <rect className="duo-a" x="10.5" y="12" width="11" height="7.5" rx="1.5" />
      <path className="duo-a" d="M10.5 15h11M13 17.5h2" />
    </>
  ),
  // Payment card with a stripe: the Razorpay payment link (hero assurance dock).
  card: (
    <>
      <rect className="duo-b" x="7" y="10" width="21" height="15" rx="3" />
      <rect className="duo-l" x="4" y="7.5" width="24" height="17" rx="2.75" />
      <path className="duo-l" d="M4 12.5h24" />
      <path className="duo-a" d="M8 19.5h5M16 19.5h2.5" />
    </>
  ),
  // Folder with a check: the work is handled.
  handling: (
    <>
      <rect className="duo-b" x="7" y="11" width="21" height="16" rx="3" />
      <path className="duo-l" d="M4.5 9.5a2 2 0 0 1 2-2h6l2.5 3h10.5a2 2 0 0 1 2 2V24a2 2 0 0 1-2 2h-19a2 2 0 0 1-2-2Z" />
      <path className="duo-a" d="m11.5 18 3 3 6-6" />
    </>
  ),
  // Parcel with tape: courier delivery.
  delivery: (
    <>
      <path className="duo-b" d="M17 8 27 13v11l-10 5Z" />
      <path className="duo-l" d="M16 3.5 27 9v13.5L16 28 5 22.5V9Z" />
      <path className="duo-l" d="M5 9l11 5.5L27 9M16 14.5V28" />
      <path className="duo-a" d="m10.5 6.25 11 5.5v4.5" />
    </>
  ),
  // Phone showing a document: the soft copy.
  "soft-copy": (
    <>
      <rect className="duo-b" x="11" y="6" width="15" height="22" rx="3" />
      <rect className="duo-l" x="8.5" y="3.5" width="15" height="25" rx="2.75" />
      <path className="duo-l" d="M14 24.5h4" />
      <path className="duo-a" d="M12.5 8.5h4.5l2.5 2.5v8.5h-7Z M14.5 14h3M14.5 16.75h3" />
    </>
  ),
  // House with a key: rental agreement.
  rental: (
    <>
      <rect className="duo-b" x="9" y="13" width="17" height="14.5" rx="2.5" />
      <path className="duo-l" d="M4.5 14.5 16 5.5l11.5 9M7.5 12.5v14h17v-14" />
      <circle className="duo-a" cx="13.5" cy="19.5" r="2.5" />
      <path className="duo-a" d="M16 19.5h5.5v2.5M19.5 19.5v1.75" />
    </>
  ),
  // Sheet with a signature: power of attorney.
  "power-of-attorney": (
    <>
      <rect className="duo-b" x="9" y="7.5" width="17" height="21" rx="3" />
      <rect className="duo-l" x="6.5" y="4.5" width="19" height="23" rx="2.25" />
      <path className="duo-l" d="M10 9.5h12M10 13.5h8" />
      <path className="duo-a" d="M9.5 22.5c1.6-3.2 3.1-4.7 4.1-4.1s-1 3.6.6 3.6 2.5-3 3.6-2.5-.1 2.1 1.6 2.1 2.4-1 3.1-1" />
    </>
  ),
  // Identity card with a pencil: name change.
  "name-change": (
    <>
      <rect className="duo-b" x="6" y="10" width="20" height="15" rx="3" />
      <rect className="duo-l" x="3.5" y="7.5" width="22" height="16" rx="2.5" />
      <circle className="duo-l" cx="10" cy="13.5" r="2.25" />
      <path className="duo-l" d="M6.5 19.75c.7-1.8 2-2.7 3.5-2.7s2.8.9 3.5 2.7M16.5 12.5h5M16.5 16.5h3" />
      <path className="duo-a" d="m28.6 17.6-7.2 7.2-2.9.8.8-2.9 7.2-7.2a1.5 1.5 0 0 1 2.1 2.1Z" />
    </>
  ),
  // House on its plot: property deeds.
  property: (
    <>
      <rect className="duo-b" x="8" y="14" width="15" height="12.5" rx="2" />
      <path className="duo-l" d="M4 15 14 7l10 8M6.5 13v13h15V13M12 26v-5h4v5" />
      <path className="duo-a" d="M3 26.5h26M26 26.5V22" />
      <circle className="duo-a" cx="26" cy="19" r="2.75" />
    </>
  ),
  // Folded map with a pin: revenue and land records.
  "land-records": (
    <>
      <path className="duo-b" d="M11 7.5 21 10.5v16.5l-10-3Z" />
      <path className="duo-l" d="M4.5 8 11 5.5l10 3 6.5-2.5v18.5L21 27l-10-3-6.5 2.5ZM11 5.5V24M21 8.5V27" />
      <path className="duo-a" d="M16 10.25a3 3 0 0 0-3 3c0 2.2 3 5.25 3 5.25s3-3.05 3-5.25a3 3 0 0 0-3-3Z" />
    </>
  ),
  // Globe with a meridian and a pin: NRI.
  globe: (
    <>
      <circle className="duo-b" cx="17.5" cy="17.5" r="10" />
      <circle className="duo-l" cx="16" cy="16" r="11.5" />
      <ellipse className="duo-a" cx="16" cy="16" rx="5" ry="11.5" />
      <path className="duo-l" d="M4.5 16h23M6.25 10h19.5M6.25 22h19.5" />
      <circle className="duo-d" cx="20.25" cy="13" r="1.6" />
    </>
  ),
  // Scroll: deeds.
  deed: (
    <>
      <rect className="duo-b" x="9.5" y="8" width="15" height="19" rx="2.5" />
      <path className="duo-l" d="M10 4.5h14.5A2.5 2.5 0 0 1 27 7v2h-4.5" />
      <path className="duo-l" d="M22.5 7v17.5a3 3 0 0 1-3 3H7.5a3 3 0 0 1-3-3V23h13v1.5a3 3 0 0 0 3 3M10 4.5A2.5 2.5 0 0 0 7.5 7v16" />
      <path className="duo-a" d="M11.5 10.5h7M11.5 14.5h7M11.5 18.5h4" />
    </>
  ),
  // Two sheets with a signed check: agreements.
  agreement: (
    <>
      <rect className="duo-b" x="9" y="11" width="16" height="17" rx="2.5" />
      <path className="duo-a" d="M11 4.5h11.5a2 2 0 0 1 2 2V19" />
      <rect className="duo-l" x="6.5" y="8.5" width="14" height="19" rx="2" />
      <path className="duo-l" d="M10 13h7M10 17h7M10 21h3.5" />
      <path className="duo-a" d="m19.5 24.5 2 2 5-5" />
    </>
  ),
  // Grain sack with a wheat ear: civil supplies.
  ration: (
    <>
      <rect className="duo-b" x="10" y="12" width="16" height="16" rx="3" />
      <path className="duo-l" d="M11 8.5h10l3 5V25a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 8 25V13.5ZM11 8.5 10 5h12l-1 3.5" />
      <path className="duo-a" d="M16 24.5v-8.5M16 19.5c-2 0-3.2-1.2-3.2-3 2 0 3.2 1.2 3.2 3Zm0 0c2 0 3.2-1.2 3.2-3-2 0-3.2 1.2-3.2 3Z" />
    </>
  ),
  // Row of town houses: municipal services.
  municipal: (
    <>
      <rect className="duo-b" x="7" y="12" width="21" height="15.5" rx="2" />
      <path className="duo-l" d="M4.5 27.5V14l6-4 6 4v13.5M16.5 27.5V8.5l5.5-4 5.5 4v19M3 27.5h26" />
      <path className="duo-a" d="M8.5 17.5h4M8.5 21.5h4M20 12.5h4M20 16.5h4M20 20.5h4" />
    </>
  ),
  // Rubber stamp and imprint line: registration and stamps.
  registration: (
    <>
      <rect className="duo-b" x="9" y="15.5" width="18" height="7" rx="2" />
      <circle className="duo-l" cx="16" cy="7" r="2.75" />
      <path className="duo-l" d="M14.5 9.75v3.75h3V9.75" />
      <rect className="duo-l" x="7" y="13.5" width="18" height="5.5" rx="1.5" />
      <path className="duo-a" d="M7 23.5h18M10.5 27h11" />
    </>
  ),
  // Graduation cap with a tassel: education, employment and scholarships.
  education: (
    <>
      <path className="duo-b" d="M10 16v6c0 2 3.1 3.75 7 3.75S24 24 24 22v-6Z" />
      <path className="duo-l" d="M16 6.5 3.5 12.5 16 18.5l12.5-6Z" />
      <path className="duo-l" d="M8.5 15v6c0 2 3.4 3.75 7.5 3.75s7.5-1.75 7.5-3.75v-6" />
      <path className="duo-a" d="M28.5 12.5v7.5M27 22.5l1.5-2.5 1.5 2.5" />
    </>
  ),
  // Clock face: support hours.
  clock: (
    <>
      <circle className="duo-b" cx="17.5" cy="17.5" r="10.5" />
      <circle className="duo-l" cx="16" cy="16" r="11.5" />
      <path className="duo-a" d="M16 9.5V16l4.5 3" />
    </>
  ),
  // Envelope: email.
  mail: (
    <>
      <rect className="duo-b" x="7" y="10" width="21" height="16" rx="3" />
      <rect className="duo-l" x="4" y="7.5" width="24" height="17" rx="2.5" />
      <path className="duo-a" d="m5 9 11 8.5L27 9" />
    </>
  ),
};

export function HomeIcon({ name, className }: { name: HomeIconName; className?: string }) {
  if (name === "affidavit") return <ServiceIcon serviceKey="affidavit" className={className} />;
  return (
    <DuoIcon name={name} className={className}>
      {GLYPHS[name]}
    </DuoIcon>
  );
}

/** Magnifier for the document finder (single tone, inherits currentColor). */
export function SearchIcon({ className = "size-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden="true" focusable="false" className={className}>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="m15.5 15.5 5 5" />
    </svg>
  );
}

/** Small dual-tone check used in highlight lists. */
export function DuoCheck({ className = "size-5" }: { className?: string }) {
  return (
    <DuoIcon className={className}>
      <circle className="duo-b" cx="16" cy="16" r="12" />
      <path className="duo-a" d="m10.5 16.5 3.75 3.75 7.5-8" strokeWidth={2.25} />
    </DuoIcon>
  );
}
