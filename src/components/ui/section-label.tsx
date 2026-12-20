// Section label (SD-2, docs/11 §2.1): `01 · Services`, placed above every H2. No § sign (owner
// decision). Numbers are per page, in DOM order; the page passes them in. The "01 ·" prefix is
// decorative numbering and hidden from assistive technology, so the label is not read twice
// with its heading. The label text comes from the page's dictionary.
//
// Colours: teal-700 on white 5.47:1, on #F8FAFC 5.23:1; teal-300 on navy 7.97:1 (docs/02 §1.2).

interface SectionLabelProps {
  index: number;
  children: string;
  tone?: "ink" | "on-dark";
  className?: string;
}

export function SectionLabel({ index, children, tone = "ink", className }: SectionLabelProps) {
  const color = tone === "on-dark" ? "text-teal-300" : "text-teal-700";
  return (
    <p className={["text-small font-semibold tracking-wide tabular-nums", color, className].filter(Boolean).join(" ")}>
      <span aria-hidden="true">{`${String(index).padStart(2, "0")} · `}</span>
      {children}
    </p>
  );
}
