import type { ReactNode } from "react";
import { AlertIcon, CheckIcon, ErrorIcon, InfoIcon } from "./icons";

// Alert (docs/02 §5). Errors use role="alert"; the others role="status". Icon + text, so the
// tone is never conveyed by colour alone (WCAG 1.4.1). All text pairs pass AA (docs/02 §1.2).

export type AlertTone = "info" | "notice" | "error" | "success";

const TONES: Record<AlertTone, { box: string; icon: ReactNode }> = {
  info: { box: "border-navy-900 bg-navy-50 text-text", icon: <InfoIcon className="size-5 shrink-0 text-navy-900" /> },
  // amber-800 on amber-50 = 6.84; amber-brand only as the border/icon (3.19 non-text)
  notice: { box: "border-amber-brand bg-amber-50 text-amber-800", icon: <AlertIcon className="size-5 shrink-0 text-amber-brand" /> },
  error: { box: "border-danger bg-danger-surface text-danger", icon: <ErrorIcon className="size-5 shrink-0" /> },
  success: { box: "border-success bg-success-surface text-success", icon: <CheckIcon className="size-5 shrink-0" /> },
};

interface AlertProps {
  tone?: AlertTone;
  title?: ReactNode;
  children: ReactNode;
  className?: string;
}

export function Alert({ tone = "info", title, children, className }: AlertProps) {
  const t = TONES[tone];
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={["flex gap-3 rounded-control border-l-4 p-4", t.box, className].filter(Boolean).join(" ")}
    >
      {t.icon}
      <div className="min-w-0">
        {title ? <p className="font-semibold">{title}</p> : null}
        <div className={title ? "mt-1" : undefined}>{children}</div>
      </div>
    </div>
  );
}
