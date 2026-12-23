import { InfoIcon } from "@/components/ui/icons";

// StatutoryNote (docs/02 §5, docs/05 §2.3, docs/11 SD-7 margin note). Amber notice: 4 px #D97706
// left border, #FFFBEB surface, #92400E text (6.84:1). The icon sits in a small amber-ringed chip,
// like a note pinned in the margin. The text is typed as a plain string that comes from code
// (src/content/en/*), never from the CMS.

interface StatutoryNoteProps {
  children: string;
  className?: string;
}

export function StatutoryNote({ children, className }: StatutoryNoteProps) {
  return (
    <div
      role="note"
      className={["flex gap-3 rounded-r-2xl rounded-l-md border-l-4 border-amber-brand bg-amber-50 p-4 text-amber-800 sm:gap-4 sm:p-5", className]
        .filter(Boolean)
        .join(" ")}
    >
      <span aria-hidden="true" className="flex size-8 shrink-0 items-center justify-center rounded-full bg-white ring-1 ring-amber-brand/40">
        <InfoIcon className="size-5 text-amber-brand" />
      </span>
      <p className="min-w-0 self-center">{children}</p>
    </div>
  );
}
