"use client";

import * as React from "react";
import { toast } from "@/modules/notifications/client";
import { useRouter } from "next/navigation";
import { Modal } from "@/components/ui/modal";
import { PeopleControlInput } from "@/modules/people/components";
import { createSalaryRevisionAction } from "@/modules/hrms/salary-revision-actions";

const btnSecondary =
  "py-2 px-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-sm rounded-xl transition-all disabled:opacity-60";
const btnPrimary =
  "py-2 px-4 bg-gradient-to-r from-indigo-600 via-indigo-700 to-indigo-600 hover:from-indigo-700 hover:to-indigo-800 text-white font-semibold text-sm rounded-xl shadow-lg shadow-indigo-600/25 transition-all active:scale-[0.99] disabled:opacity-60";

export function ProposeRevisionControl({ employeeId, currentCtc }: { employeeId: string; currentCtc: number }) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [proposedCtc, setProposedCtc] = React.useState(String(currentCtc || ""));
  const [effectiveFrom, setEffectiveFrom] = React.useState(() => new Date().toISOString().slice(0, 10));
  const [reason, setReason] = React.useState("");
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      const response = await createSalaryRevisionAction({
        employeeId,
        proposedCtcAnnual: Number(proposedCtc),
        effectiveFrom,
        reason,
      });
      if (!response.ok) {
        toast.error(response.error);
        return;
      }
      toast.success("Salary revision submitted for approval");
      setOpen(false);
      router.refresh();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={btnSecondary}>
        Revise
      </button>
      <Modal open={open} title="Propose Salary Revision" onClose={() => setOpen(false)}>
        <div className="space-y-4">
          <label className="block space-y-1 text-sm">
            <span className="font-medium text-slate-900 dark:text-slate-100">Current CTC (annual)</span>
            <PeopleControlInput value={currentCtc.toString()} disabled />
          </label>
          <label className="block space-y-1 text-sm">
            <span className="font-medium text-slate-900 dark:text-slate-100">Proposed CTC (annual)</span>
            <PeopleControlInput type="number" value={proposedCtc} onChange={(e) => setProposedCtc(e.target.value)} />
          </label>
          <label className="block space-y-1 text-sm">
            <span className="font-medium text-slate-900 dark:text-slate-100">Effective from</span>
            <PeopleControlInput type="date" value={effectiveFrom} onChange={(e) => setEffectiveFrom(e.target.value)} />
          </label>
          <label className="block space-y-1 text-sm">
            <span className="font-medium text-slate-900 dark:text-slate-100">Reason</span>
            <PeopleControlInput value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Annual increment" />
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} className={btnSecondary}>
              Cancel
            </button>
            <button type="button" onClick={() => void handleSubmit()} disabled={isSubmitting || !(Number(proposedCtc) > 0)} className={btnPrimary}>
              {isSubmitting ? "Submitting…" : "Submit for approval"}
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
}
