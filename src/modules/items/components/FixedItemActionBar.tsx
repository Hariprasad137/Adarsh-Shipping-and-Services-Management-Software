"use client";

import { CrmButton } from "@/modules/crm/components";

import React from "react";

interface FixedItemActionBarProps {
  onSave: () => void;
  onSaveAndNew: () => void;
  onCancel: () => void;
  isSubmitting?: boolean;
}

export function FixedItemActionBar({
  onSave,
  onSaveAndNew,
  onCancel,
  isSubmitting = false,
}: FixedItemActionBarProps) {
  return (
    <div className="sticky bottom-0 z-20 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 px-6 py-3 flex items-center gap-3 flex-shrink-0">
      <CrmButton
        type="button"
        onClick={onSave}
        disabled={isSubmitting}
        className="px-5 py-2 bg-(--frappe-primary) hover:bg-(--frappe-primary-hover) text-white text-sm font-semibold rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {isSubmitting ? "Saving…" : "Save"}
      </CrmButton>

      <CrmButton
        type="button"
        onClick={onSaveAndNew}
        disabled={isSubmitting}
        className="px-5 py-2 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 text-sm font-medium rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
      >
        Save and New
      </CrmButton>

      <CrmButton
        type="button"
        onClick={onCancel}
        disabled={isSubmitting}
        className="px-5 py-2 text-sm text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
      >
        Cancel
      </CrmButton>
    </div>
  );
}
