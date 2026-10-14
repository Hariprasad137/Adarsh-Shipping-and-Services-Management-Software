"use client";

import * as React from "react";
import { toast } from "@/modules/notifications/client";
import { useRouter } from "next/navigation";
import { reviewDeclarationLineAction } from "@/modules/payroll/investment-declaration-actions";

export function PoiDecisionControl({ lineId, declaredAmount }: { lineId: string; declaredAmount: number }) {
  const router = useRouter();
  const [isPending, setIsPending] = React.useState(false);

  const handle = async (decision: "APPROVED" | "REJECTED") => {
    setIsPending(true);
    try {
      const response = await reviewDeclarationLineAction({
        lineId,
        decision,
        approvedAmount: decision === "APPROVED" ? declaredAmount : 0,
      });
      if (!response.ok) {
        toast.error(response.error);
        return;
      }
      toast.success(decision === "APPROVED" ? "Proof approved" : "Proof rejected");
      router.refresh();
    } finally {
      setIsPending(false);
    }
  };

  return (
    <div className="flex gap-2">
      <button
        type="button"
        onClick={() => void handle("APPROVED")}
        disabled={isPending}
        className="text-[11px] font-semibold px-3 py-1.5 rounded-full border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-500/20 transition-colors disabled:opacity-60"
      >
        Approve
      </button>
      <button
        type="button"
        onClick={() => void handle("REJECTED")}
        disabled={isPending}
        className="text-[11px] font-semibold px-3 py-1.5 rounded-full border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-500/20 transition-colors disabled:opacity-60"
      >
        Reject
      </button>
    </div>
  );
}
