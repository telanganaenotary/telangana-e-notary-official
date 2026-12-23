import { CHIP, CHIP_QUIET, CHIP_TEAL, SERIAL } from "@/components/layout/page-classes";
import { SectionHeading } from "@/components/layout/section-heading";
import { InfoIcon } from "@/components/ui/icons";
import type { ProofItem } from "@/lib/domain/services/content-schema";
import type { ServicesStaticDictionary } from "@/lib/i18n/types";

// RequiredProofs (docs/05 §2.6, docs/03 §3, PAGE_PLAN-10). An SD-8 ruled ledger on a paper card: a
// serial, the proof, and whether it is usually needed or only if applicable, in words (not colour).
// The static reminder says documents are verified and shared securely with our team after the
// call-back: no document is uploaded on this site and no ID number is entered (no file inputs in
// Phase 1).

interface RequiredProofsProps {
  proofs: readonly ProofItem[];
  /** Static reminder (servicesStatic.proofsReminder): documents are shared with the team after the call-back. */
  reminder: string;
  dict: ServicesStaticDictionary["ui"]["proofs"];
}

export function RequiredProofs({ proofs, reminder, dict }: RequiredProofsProps) {
  if (proofs.length === 0) return null;
  return (
    <section aria-labelledby="proofs-heading" className="flex flex-col">
      <SectionHeading id="proofs-heading" title={dict.heading} size="panel" />
      <ol className="mt-5 overflow-hidden rounded-2xl border border-navy-900/10 bg-white shadow-sm">
        {proofs.map((proof, index) => (
          <li key={`${index}-${proof.label}`} className="flex gap-4 border-b border-border-subtle px-4 py-4 last:border-b-0 sm:px-5">
            <span aria-hidden="true" className={`${SERIAL} w-6 shrink-0 pt-0.5`}>
              {String(index + 1).padStart(2, "0")}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-col gap-1.5 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                <p className="font-semibold text-navy-900">{proof.label}</p>
                <p className={`${CHIP} ${proof.necessity === "usually" ? CHIP_TEAL : CHIP_QUIET} self-start sm:shrink-0`}>
                  {proof.necessity === "usually" ? dict.usually : dict.ifApplicable}
                </p>
              </div>
              {proof.note ? <p className="mt-1.5 text-text-secondary">{proof.note}</p> : null}
            </div>
          </li>
        ))}
      </ol>
      <p className="mt-4 flex gap-3 rounded-2xl bg-navy-50 p-4 font-semibold text-navy-900">
        <InfoIcon className="mt-0.5 size-5 shrink-0 text-navy-900" />
        <span className="min-w-0">{reminder}</span>
      </p>
    </section>
  );
}
