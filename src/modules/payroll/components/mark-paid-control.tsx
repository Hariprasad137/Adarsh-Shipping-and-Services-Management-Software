"use client";

import * as React from "react";
import { toast } from "@/modules/notifications/client";
import { useRouter } from "next/navigation";
import { markPayrollBatchPaidAction } from "@/modules/hrms/payroll-batch-actions";

// `label`/`pendingLabel` let callers frame this the way Zoho's pay-run
// summary does ("Initiate Payment" / "Re-initiate Payment") without
// pretending a real bank-transfer provider exists — this still only flips
// PayrollBatch.status to PAID (markPayrollBatchPaidAction), it does not
// initiate an actual transfer. See that action's comment for why.
export function MarkPaidControl({
  batchId,
  label = "Mark as Paid",
  pendingLabel = "Saving…",
}: {
  batchId: string;
  label?: string;
  pendingLabel?: string;
}) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const handleClick = async () => {
    setIsSubmitting(true);
    try {
      const response = await markPayrollBatchPaidAction(batchId);
      if (!response.ok) {
        toast.error(response.error);
        return;
      }
      toast.success("Marked as paid");
      router.refresh();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <button
      type="button"
      onClick={() => void handleClick()}
      disabled={isSubmitting}
      className="py-2.5 px-4 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-sm rounded-xl shadow-lg shadow-primary/25 transition-all active:scale-[0.99] disabled:opacity-60"
    >
      {isSubmitting ? pendingLabel : label}
    </button>
  );
}
