"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ChaWarningIndicatorPopover as WarningIndicatorPopover } from "@/modules/cha/components/workspace/cha-workspace";

export type DueDateWarningViewModel = {
  jobId: string;
  jobNumber: string;
  type: "DELIVERY_ORDER" | "SECTION49" | "FILING_ATTACHMENT";
  subjectLabel?: string | null;
  severity: "expired" | "expiring";
  daysUntilExpiry: number;
  validityDate: string;
  message: string;
  notificationId: string;
  link: string;
  actionLabel: string;
};

type ChaDueDateWarningIndicatorProps = {
  warning: DueDateWarningViewModel;
  onAcknowledged?: () => void;
};

function getEyebrow(warning: DueDateWarningViewModel) {
  const prefix =
    warning.type === "DELIVERY_ORDER"
      ? "DELIVERY ORDER"
      : warning.type === "FILING_ATTACHMENT"
        ? "DOCUMENT VALIDITY"
        : "SECTION 49";
  return warning.severity === "expired" ? `${prefix} EXPIRED` : `${prefix} EXPIRING`;
}

export function ChaDueDateWarningIndicator({
  warning,
  onAcknowledged,
}: ChaDueDateWarningIndicatorProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  return (
    <WarningIndicatorPopover
      ariaLabel={`${
        warning.type === "DELIVERY_ORDER"
          ? "Delivery Order"
          : warning.type === "FILING_ATTACHMENT"
            ? warning.subjectLabel || "Document"
            : "Section 49"
      } due date warning`}
      tone={warning.severity === "expired" ? "destructive" : "warning"}
      eyebrow={getEyebrow(warning)}
      description={warning.message}
    >
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={isPending}
        className="justify-center gap-1.5 border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 text-slate-500 dark:text-slate-400 hover:border-(--frappe-primary-soft-border) hover:bg-(--frappe-primary-soft)"
        onClick={() => {
          startTransition(async () => {
            const response = await fetch(`/api/notifications/${warning.notificationId}/ack`, { method: "POST" });
            if (!response.ok) {
              return;
            }
            window.dispatchEvent(
              new CustomEvent("cha-due-date-warning-acknowledged", {
                detail: { notificationId: warning.notificationId },
              }),
            );
            onAcknowledged?.();
            router.refresh();
          });
        }}
      >
        <Check size={14} />
        {isPending ? "Ack..." : "Ack"}
      </Button>
      <Button
        type="button"
        size="sm"
        className="justify-center gap-1.5 border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 px-3 text-amber-700 dark:text-amber-400 hover:bg-amber-100 dark:hover:bg-amber-950/60"
        onClick={() => {
          router.push(warning.link);
        }}
      >
        <ArrowUpRight size={14} />
        {warning.actionLabel}
      </Button>
    </WarningIndicatorPopover>
  );
}
