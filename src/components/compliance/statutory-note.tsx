import { InfoIcon } from "@/components/ui/icons";

// StatutoryNote (docs/02 §5, docs/05 §2.3). Amber notice: 4 px #D97706 left border, #FFFBEB surface,
// #92400E text (6.84:1). The text is typed as a plain string that comes from code
// (src/content/en/services-static.ts), never from the CMS.

interface StatutoryNoteProps {
  children: string;
  className?: string;
}

export function StatutoryNote({ children, className }: StatutoryNoteProps) {
  return (
    <div
      role="note"
      className={["flex gap-3 rounded-control border-l-4 border-amber-brand bg-amber-50 p-4 text-amber-800", className].filter(Boolean).join(" ")}
    >
      <InfoIcon className="mt-0.5 size-5 shrink-0 text-amber-brand" />
      <p className="min-w-0">{children}</p>
    </div>
  );
}
