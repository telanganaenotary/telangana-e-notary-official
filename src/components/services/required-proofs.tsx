import type { ProofItem } from "@/lib/domain/services/content-schema";
import type { ServicesStaticDictionary } from "@/lib/i18n/types";

// RequiredProofs (docs/05 §2.6, docs/03 §3). Each proof states whether it is usually needed or
// only if applicable, in words (not colour). The static reminder tells people to bring originals
// to the office: no document is uploaded on this site (no file inputs in Phase 1).

interface RequiredProofsProps {
  proofs: readonly ProofItem[];
  /** Static reminder: "Bring originals to the office. Do not send copies online." */
  reminder: string;
  dict: ServicesStaticDictionary["ui"]["proofs"];
}

export function RequiredProofs({ proofs, reminder, dict }: RequiredProofsProps) {
  if (proofs.length === 0) return null;
  return (
    <section aria-labelledby="proofs-heading" className="flex flex-col gap-4">
      <h2 id="proofs-heading" className="text-h2 font-bold text-text">
        {dict.heading}
      </h2>
      <ul className="flex flex-col gap-3">
        {proofs.map((proof, index) => (
          <li key={`${index}-${proof.label}`} className="border-b border-border-subtle pb-3">
            <p className="font-semibold">{proof.label}</p>
            <p className="text-small text-text-muted">{proof.necessity === "usually" ? dict.usually : dict.ifApplicable}</p>
            {proof.note ? <p className="mt-1 text-text-secondary">{proof.note}</p> : null}
          </li>
        ))}
      </ul>
      <p className="font-semibold">{reminder}</p>
    </section>
  );
}
