"use client";

import * as React from "react";
import { toast } from "@/modules/notifications/client";
import { useRouter } from "next/navigation";
import { approveSalaryRevisionAction, rejectSalaryRevisionAction } from "@/modules/hrms/salary-revision-actions";

export function RevisionDecisionControl({ employeeId, revisionId }: { employeeId: string; revisionId: string }) {
  const router = useRouter();
  const [isPending, setIsPending] = React.useState<"approve" | "reject" | null>(null);

  const handleDecision = async (decision: "approve" | "reject") => {
    setIsPending(decision);
    try {
      const response =
        decision === "approve"
          ? await approveSalaryRevisionAction(employeeId, revisionId)
          : await rejectSalaryRevisionAction(employeeId, revisionId);
      if (!response.ok) {
        toast.error(response.error);
        return;
      }
      toast.success(decision === "approve" ? "Salary revision approved" : "Salary revision rejected");
      router.refresh();
    } finally {
      setIsPending(null);
    }
  };

  return (
    <div className="flex gap-2">
      <button
        type="button"
        onClick={() => void handleDecision("approve")}
        disabled={isPending !== null}
        className="text-[11px] font-semibold px-3 py-1.5 rounded-full border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-500/20 transition-colors disabled:opacity-60"
      >
        {isPending === "approve" ? "Approving…" : "Approve"}
      </button>
      <button
        type="button"
        onClick={() => void handleDecision("reject")}
        disabled={isPending !== null}
        className="text-[11px] font-semibold px-3 py-1.5 rounded-full border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-500/20 transition-colors disabled:opacity-60"
      >
        {isPending === "reject" ? "Rejecting…" : "Reject"}
      </button>
    </div>
  );
}
