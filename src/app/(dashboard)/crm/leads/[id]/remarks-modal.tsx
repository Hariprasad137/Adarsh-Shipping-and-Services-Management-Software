"use client";

import { WorkspaceDialogLayer } from "@/components/layout/workspace-dialog";

import { useState, useRef, useEffect, type FormEvent } from "react";
import { X } from "lucide-react";
import { toast } from "@/modules/notifications/client";
import { updateLeadStatusAction } from "@/modules/crm/actions";

interface RemarksModalProps {
  leadId: string;
  onClose: () => void;
  onSuccess: () => void;
}

export function RemarksModal({ leadId, onClose, onSuccess }: RemarksModalProps) {
  const [remarks, setRemarks] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = "auto";
      textarea.style.height = `${textarea.scrollHeight}px`;
    }
  }, [remarks]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!remarks.trim()) {
      toast.error("Please enter a reason for marking the lead as not interested.");
      return;
    }

    setIsSubmitting(true);
    const res = await updateLeadStatusAction(leadId, "NOT_INTERESTED", { reason: remarks });
    setIsSubmitting(false);

    if (res.ok) {
      toast.success("Lead marked as Not Interested");
      onSuccess();
    } else {
      toast.error(res.error || "Failed to update lead status");
    }
  };

  return (
    <WorkspaceDialogLayer open onClose={onClose} size="default" labelledBy="lead-remarks-title">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl shadow-xl overflow-hidden flex flex-col">
        <div className="flex items-start justify-between p-4 border-b border-slate-200/90 dark:border-slate-800">
          <div>
            <span
              id="lead-remarks-title"
              className="font-bold text-xs text-slate-800 dark:text-slate-100 uppercase tracking-wider"
            >
              Lead remarks
            </span>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Record why this lead is not interested.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
          >
            <X className="size-4" />
          </button>
        </div>

        <form id="lead-remarks-form" onSubmit={handleSubmit} className="p-5">
          <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
            Reason / Remarks *
          </label>
          <textarea
            ref={textareaRef}
            required
            rows={2}
            style={{ resize: "none", overflow: "hidden" }}
            placeholder="State the reason why the client is not interested (e.g. Price too high, chose competitor, no requirement at present)..."
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            className="w-full p-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500 placeholder:text-slate-400 min-h-[80px]"
          />
        </form>

        <div className="flex justify-end gap-3 p-4 border-t border-slate-200/90 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-sm font-semibold text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="lead-remarks-form"
            disabled={isSubmitting}
            className="px-4 py-2 rounded-lg text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-60"
          >
            {isSubmitting ? "Saving..." : "Submit remarks"}
          </button>
        </div>
      </div>
    </WorkspaceDialogLayer>
  );
}
