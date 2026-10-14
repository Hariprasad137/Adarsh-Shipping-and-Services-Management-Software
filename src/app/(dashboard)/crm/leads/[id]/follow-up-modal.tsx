"use client";

import { WorkspaceDialogLayer } from "@/components/layout/workspace-dialog";

import { useState, useEffect, useRef, type FormEvent } from "react";
import { toast } from "@/modules/notifications/client";
import { updateLeadStatusAction } from "@/modules/crm/actions";
import { Clock, X } from "lucide-react";

interface FollowUpModalProps {
  leadId: string;
  status: "NOT_PICKED" | "NOT_REACHABLE";
  onClose: () => void;
  onSuccess: () => void;
}

export function FollowUpModal({ leadId, status, onClose, onSuccess }: FollowUpModalProps) {
  const [remarks, setRemarks] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [scheduledTime, setScheduledTime] = useState<Date | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const statusLabel = status === "NOT_PICKED" ? "Not Picked" : "Not Reachable";

  // Calculate reminder time client-side for immediate visual review
  useEffect(() => {
    const calculateReminderTime = () => {
      const now = new Date();
      const alertTime = new Date(now.getTime() + 2 * 60 * 60 * 1000); // +2 hours
      
      const alertHour = alertTime.getHours();
      const alertMin = alertTime.getMinutes();
      const alertMinutesFromMidnight = alertHour * 60 + alertMin;
      
      const startVal = 9 * 60 + 30; // 9:30 AM = 570 mins
      const endVal = 17 * 60 + 30;  // 5:30 PM = 1050 mins
      
      if (alertMinutesFromMidnight > endVal) {
        // Beyond 5:30 PM -> Tomorrow at 9:30 AM
        const scheduledDate = new Date(now);
        scheduledDate.setDate(scheduledDate.getDate() + 1);
        scheduledDate.setHours(9, 30, 0, 0);
        return scheduledDate;
      } else if (alertMinutesFromMidnight < startVal) {
        // Before 9:30 AM -> Today at 9:30 AM
        const scheduledDate = new Date(now);
        scheduledDate.setHours(9, 30, 0, 0);
        return scheduledDate;
      }
      
      return alertTime;
    };

    setScheduledTime(calculateReminderTime());
  }, []);

  useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = "auto";
      textarea.style.height = `${textarea.scrollHeight}px`;
    }
  }, [remarks]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    const res = await updateLeadStatusAction(leadId, status, { remarks });
    setIsSubmitting(false);

    if (res.ok) {
      toast.success(`Lead status updated to ${statusLabel} and follow-up scheduled.`);
      onSuccess();
    } else {
      toast.error(res.error || "Failed to update lead status");
    }
  };

  const formatScheduledTime = (date: Date | null) => {
    if (!date) return "Calculating...";
    
    const today = new Date();
    const isTomorrow = date.getDate() !== today.getDate();
    
    const timeString = date.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true
    });

    if (isTomorrow) {
      return `Tomorrow (Log-in) at 9:30 AM`;
    }
    return `Today at ${timeString}`;
  };

  return (
    <WorkspaceDialogLayer open onClose={onClose} size="default" labelledBy="lead-follow-up-title">
      <div className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl shadow-xl overflow-hidden flex flex-col">
        <div className="flex items-start justify-between p-4 border-b border-slate-200/90 dark:border-slate-800">
          <div>
            <span
              id="lead-follow-up-title"
              className="font-bold text-xs text-slate-800 dark:text-slate-100 uppercase tracking-wider"
            >
              Mark lead as {statusLabel}
            </span>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Record the call outcome and schedule the controlled follow-up.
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

        <form id="lead-follow-up-form" onSubmit={handleSubmit} className="p-5">
          <div className="space-y-5">
            {/* Info/Warning alert matching the design system */}
            <div className="p-4 bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800 rounded-xl space-y-2 text-slate-600 dark:text-slate-300">
              <div className="flex items-center gap-2 text-indigo-700 dark:text-indigo-300 font-semibold text-xs uppercase tracking-wider">
                <Clock className="size-4" />
                <span>Follow-up Alert Workflow</span>
              </div>
              <p className="text-xs leading-relaxed">
                This action will automatically schedule a follow-up alert in 2 hours. If the alert falls outside normal working hours (9:30 AM - 5:30 PM), it will be scheduled for tomorrow morning at 9:30 AM.
              </p>
              {scheduledTime && (
                <div className="pt-2 flex items-center gap-2 border-t border-indigo-200/70 dark:border-indigo-800/60 text-xs">
                  <span className="text-slate-500 dark:text-slate-400">Scheduled for:</span>
                  <span className="font-bold text-indigo-700 dark:text-indigo-300 bg-indigo-100 dark:bg-indigo-900/40 px-2 py-0.5 rounded">
                    {formatScheduledTime(scheduledTime)}
                  </span>
                </div>
              )}
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
                Call Remarks / Reason for Status (Required) *
              </label>
              <textarea
                ref={textareaRef}
                required
                rows={2}
                style={{ resize: "none", overflow: "hidden" }}
                placeholder="e.g. Number busy, switched off, customer asked to call back later..."
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                className="w-full p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500 placeholder:text-slate-400 min-h-[60px]"
              />
              <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                These remarks will be attached to the scheduled follow-up activity task and audit logs.
              </p>
            </div>
          </div>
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
            form="lead-follow-up-form"
            disabled={isSubmitting}
            className="px-4 py-2 rounded-lg text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60"
          >
            {isSubmitting ? "Scheduling..." : "Confirm and schedule"}
          </button>
        </div>
      </div>
    </WorkspaceDialogLayer>
  );
}
