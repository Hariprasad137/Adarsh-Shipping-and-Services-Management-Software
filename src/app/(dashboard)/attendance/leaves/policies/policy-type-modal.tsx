"use client";

import { useState } from "react";
import { WorkspaceDialog } from "@/components/layout/workspace-dialog";
import { Button } from "@/components/ui/button";
import type { EntitlementConfig } from "@/modules/leave/policy-config.schema";

const TYPES: { value: EntitlementConfig["model"]; title: string; description: string }[] = [
  { value: "FIXED", title: "Fixed entitlement", description: "A simple policy with a fixed amount of leaves, such as 12 days per year." },
  { value: "EXPERIENCE_BASED", title: "Experience based entitlement", description: "An advanced policy with a variable amount of leave based on the employee's years of experience." },
  { value: "GRANT_BASED", title: "Grant based entitlement", description: "A policy that credits special leave to specific employees based on a request, such as maternity leave." },
  { value: "ATTENDANCE_BASED", title: "Attendance based entitlement", description: "A policy that credits leave to employees based on their worked hours or days." },
];

/** Screen 1 of the Zoho-style "Add Leave Policy" flow: pick the entitlement
 * model before the full wizard opens. Purely a preset — the wizard's own
 * Details & Entitlement step still lets the model be changed afterwards. */
export function PolicyTypeModal({ onNext, onClose }: { onNext: (model: EntitlementConfig["model"]) => void; onClose: () => void }) {
  const [selected, setSelected] = useState<EntitlementConfig["model"]>("FIXED");

  return (
    <WorkspaceDialog
      open
      onClose={onClose}
      eyebrow="Leave Tracker"
      title="Add Leave Policy"
      size="compact"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={() => onNext(selected)}>Next</Button>
        </>
      }
    >
      <div className="space-y-2" role="radiogroup" aria-label="Entitlement type">
        {TYPES.map((t) => (
          // eslint-disable-next-line no-restricted-syntax -- selectable card, not a plain action button
          <button
            key={t.value}
            type="button"
            role="radio"
            aria-checked={selected === t.value}
            onClick={() => setSelected(t.value)}
            className={
              selected === t.value
                ? "w-full rounded-xl border-2 border-blue-500 bg-blue-50 dark:bg-blue-950/40 p-3 text-left"
                : "w-full rounded-xl border border-slate-200 dark:border-slate-800 p-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50"
            }
          >
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{t.title}</p>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{t.description}</p>
          </button>
        ))}
      </div>
    </WorkspaceDialog>
  );
}
