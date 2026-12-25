import { EYEBROW, SERIAL } from "@/components/layout/page-classes";

// ProcessSteps (PAGE_PLAN-10): the five steps of the remote flow as a compact vertical rail, reused
// from the home page copy (home.howItWorks.steps) on /services and in the service page's request
// band. An ordered list: the serials and the rail are decorative, the text carries the order.

export interface ProcessStep {
  by: string;
  title: string;
  body: string;
}

interface ProcessStepsProps {
  steps: readonly ProcessStep[];
  /** Show each step's sentence, not only its title. */
  withBody?: boolean;
  className?: string;
  /** "on-dark" for frosted dark glass inside the dark page hero. */
  tone?: "default" | "on-dark";
}

export function ProcessSteps({ steps, withBody = false, className, tone = "default" }: ProcessStepsProps) {
  const dark = tone === "on-dark";
  return (
    <ol className={["relative flex flex-col", className].filter(Boolean).join(" ")}>
      {steps.map((step, index) => (
        <li key={step.title} className="relative flex gap-4 pb-5 last:pb-0">
          {/* Rail: a hairline from this node to the next one. */}
          {index < steps.length - 1 ? <span aria-hidden="true" className={`absolute top-9 bottom-0 left-[1.0625rem] w-px ${dark ? "bg-white/12" : "bg-teal-700/25"}`} /> : null}
          <span
            aria-hidden="true"
            className={`${dark ? "font-display text-small font-semibold tabular-nums text-teal-on-dark border border-white/12 bg-white/[0.06]" : `${SERIAL} bg-white ring-1 ring-teal-700/25 ring-inset`} relative flex size-9 shrink-0 items-center justify-center rounded-full`}
          >
            {String(index + 1).padStart(2, "0")}
          </span>
          <div className="min-w-0 pt-0.5">
            <p className={`${EYEBROW} ${dark ? "text-slate-on-dark" : "text-text-muted"}`}>{step.by}</p>
            <p className={`mt-0.5 font-semibold ${dark ? "text-ink-on-dark" : "text-navy-900"}`}>{step.title}</p>
            {withBody ? <p className={`mt-1 text-small ${dark ? "text-slate-on-dark" : "text-text-secondary"}`}>{step.body}</p> : null}
          </div>
        </li>
      ))}
    </ol>
  );
}
