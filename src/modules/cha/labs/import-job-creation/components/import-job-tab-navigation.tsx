"use client";

import type { ImportJobTabId, TabCompletionState } from "../domain/import-job.types";
import { Button } from "@/components/ui/button";

export const importJobTabs: { id: ImportJobTabId; label: string }[] = [
  { id: "be-main-details", label: "BE Main Details" },
  { id: "igm", label: "IGM" },
  { id: "invoice", label: "Invoice" },
  { id: "item-details", label: "Item Details" },
  { id: "declaration", label: "Declaration" },
  { id: "supporting-documents", label: "Supporting Document" },
  { id: "checklist", label: "CheckList" },
  { id: "flat-file", label: "Flat File" },
];

const stateLabel: Record<TabCompletionState, string> = {
  empty: "Empty",
  "in-progress": "In progress",
  complete: "Complete",
  invalid: "Errors",
};

const stateToneClass: Record<TabCompletionState, string> = {
  empty: "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400",
  "in-progress": "bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400",
  complete: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400",
  invalid: "bg-rose-100 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400",
};

type ImportJobTabNavigationProps = {
  activeTab: ImportJobTabId;
  states: Record<ImportJobTabId, TabCompletionState>;
  onChange: (tab: ImportJobTabId) => void;
};

export function ImportJobTabNavigation({
  activeTab,
  onChange,
  states,
}: ImportJobTabNavigationProps) {
  return (
    <div className="sticky top-0 z-10 -mx-2 overflow-x-auto border-y border-slate-200 dark:border-slate-800 py-2 backdrop-blur">
      <div className="flex min-w-max gap-2 px-2" role="tablist" aria-label="Import job creation sections">
        {importJobTabs.map((tab) => (
          <Button
            key={tab.id}
            aria-selected={activeTab === tab.id}
            size="sm"
            variant={activeTab === tab.id ? "default" : "outline"}
            role="tab"
            onClick={() => onChange(tab.id)}
          >
            <span className="whitespace-nowrap">{tab.label}</span>
            <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold whitespace-nowrap ${stateToneClass[states[tab.id]]}`}>
              {stateLabel[states[tab.id]]}
            </span>
          </Button>
        ))}
      </div>
    </div>
  );
}
