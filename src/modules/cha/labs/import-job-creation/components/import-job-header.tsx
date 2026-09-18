"use client";

import { Lock, RotateCcw, Save, TestTube2, Unlock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LabAlert, cardClass } from "./lab-ui";

type ImportJobHeaderProps = {
  canReset: boolean;
  hasUnsavedChanges: boolean;
  isLocked: boolean;
  updatedAt: string;
  onLoadSample: () => void;
  onLockToggle: () => void;
  onManualSave: () => void;
  onReset: () => void;
};

export function ImportJobHeader({
  canReset,
  hasUnsavedChanges,
  isLocked,
  onLoadSample,
  onLockToggle,
  onManualSave,
  onReset,
  updatedAt,
}: ImportJobHeaderProps) {
  return (
    <div className="space-y-4">
      <div className={`flex flex-wrap items-start justify-between gap-3 p-5 ${cardClass}`}>
        <div className="flex items-start gap-3">
          <TestTube2 size={22} className="mt-0.5 text-(--frappe-primary)" />
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">
              CHA experimental workspace
            </span>
            <h1 className="mt-0.5 text-lg font-bold text-slate-800 dark:text-slate-100">Import Job Creation Lab</h1>
            <p className="mt-1 max-w-2xl text-xs text-slate-500 dark:text-slate-400">
              A functional testing workspace for import data entry, calculations, checklist summaries, and deterministic flat-file output.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center rounded-full border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 px-2.5 py-1 text-[10px] font-bold text-amber-700 dark:text-amber-400 whitespace-nowrap">
            TEST LAB
          </span>
          <Button type="button" variant="outline" size="sm" onClick={onLoadSample} disabled={isLocked}>
            <span className="whitespace-nowrap">Load sample data</span>
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={onManualSave}>
            <Save size={14} />
            <span className="whitespace-nowrap">Save</span>
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={onLockToggle}>
            {isLocked ? <Unlock size={14} /> : <Lock size={14} />}
            <span className="whitespace-nowrap">{isLocked ? "Unlock" : "Lock"}</span>
          </Button>
          <Button type="button" variant="destructive" size="sm" onClick={onReset} disabled={!canReset}>
            <RotateCcw size={14} />
            <span className="whitespace-nowrap">Reset Draft</span>
          </Button>
        </div>
      </div>
      <LabAlert variant={isLocked ? "warning" : "info"}>
        <strong>This workspace is isolated from live CHA jobs.</strong>{" "}
        {isLocked
          ? "Draft is locked. Unlock to edit."
          : hasUnsavedChanges
            ? "Unsaved changes are waiting for automatic save."
            : `Draft saved locally. Last updated ${updatedAt || "now"}.`}
      </LabAlert>
    </div>
  );
}
