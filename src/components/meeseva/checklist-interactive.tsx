"use client";

import { useEffect, useRef } from "react";
import { RadioGroup } from "@/components/ui/radio-group";
import type { ChecklistItem } from "@/data/meeseva/types";
import type { MeeSevaDepartmentId } from "@/data/meeseva/departments";
import { track } from "@/lib/analytics/track";
import { fillTemplate } from "@/lib/i18n/fill-template";
import type { MeeSevaDictionary } from "@/lib/i18n/types";

// ChecklistInteractive (docs/02 4.5, docs/03 A5.3 #5). Every document of a service is answered
// "I have it" or "Need help". Controlled: the MeeSeva form owns `values` (its `details.checklist`)
// and receives each change, so this component holds no state of its own. Progress is announced
// through an aria-live region. An identity document shows the identity reminder (share it with
// our team after the call-back; no ID numbers in the form): this site never collects identity documents.

export type ChecklistAnswer = "have" | "need_help";

interface ChecklistInteractiveProps {
  items: readonly ChecklistItem[];
  /** Answer per item ID. A missing key is unanswered. */
  values: Readonly<Record<string, ChecklistAnswer | undefined>>;
  onChange: (itemId: string, answer: ChecklistAnswer) => void;
  dict: MeeSevaDictionary["checklist"];
  /** Prefix for DOM ids and radio names. Items get `${idPrefix}-${item.id}`. */
  idPrefix: string;
  /** Already-translated error per item ID. */
  errors?: Readonly<Record<string, string | undefined>>;
  /** When set, `meeseva_checklist_completed` fires once as the last item is answered. */
  department?: MeeSevaDepartmentId;
  className?: string;
}

const isAnswer = (value: string): value is ChecklistAnswer => value === "have" || value === "need_help";

export function ChecklistInteractive({ items, values, onChange, dict, idPrefix, errors, department, className }: ChecklistInteractiveProps) {
  const answered = items.filter((item) => values[item.id] !== undefined).length;
  const total = items.length;
  const complete = total > 0 && answered === total;

  const wasComplete = useRef(false);
  useEffect(() => {
    if (complete && !wasComplete.current && department) track("meeseva_checklist_completed", { department });
    wasComplete.current = complete;
  }, [complete, department]);

  return (
    <div className={className}>
      <p aria-live="polite" className="mb-4 font-semibold text-text-secondary">
        {fillTemplate(dict.progress, { answered, total })}
      </p>
      <ul className="flex flex-col gap-4">
        {items.map((item) => {
          const id = `${idPrefix}-${item.id}`;
          return (
            <li key={item.id} className="rounded-card border border-border-subtle bg-white p-4">
              <RadioGroup
                id={id}
                name={id}
                legend={item.label}
                value={values[item.id] ?? ""}
                error={errors?.[item.id]}
                hint={
                  <>
                    <span>{item.necessity === "usually" ? dict.usually : dict.ifApplicable}</span>
                    {item.bringOriginal ? <span>{`. ${dict.bringOriginal}`}</span> : null}
                    {item.identityDocument ? <span className="block font-semibold">{dict.identityReminder}</span> : null}
                  </>
                }
                options={[
                  { value: "have", label: dict.have },
                  { value: "need_help", label: dict.needHelp },
                ]}
                inputProps={{
                  onChange: (event) => {
                    if (isAnswer(event.target.value)) onChange(item.id, event.target.value);
                  },
                }}
              />
            </li>
          );
        })}
      </ul>
    </div>
  );
}
