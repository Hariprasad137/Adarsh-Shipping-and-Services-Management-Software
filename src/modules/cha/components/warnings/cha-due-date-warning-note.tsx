"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, ArrowUpRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { DueDateWarningViewModel } from "@/modules/cha/components/warnings/cha-due-date-warning-indicator";

type ChaDueDateWarningNoteProps = {
  warning: DueDateWarningViewModel;
  onAcknowledged?: () => void;
};

export function ChaDueDateWarningNote({
  warning,
  onAcknowledged,
}: ChaDueDateWarningNoteProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  return (
    <div className="rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40">
      <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-4">
          <div className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 shadow-sm">
            <AlertTriangle size={14} strokeWidth={2.2} />
          </div>
          <div className="space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-400">
              {warning.type === "DELIVERY_ORDER"
                ? "DELIVERY ORDER VALIDITY ALERT"
                : warning.type === "FILING_ATTACHMENT"
                  ? "DOCUMENT VALIDITY ALERT"
                  : "SECTION 49 VALIDITY ALERT"}
            </p>
            <p className="text-sm leading-relaxed text-slate-800 dark:text-slate-100">{warning.message}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:w-auto sm:min-w-[21rem]">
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
            onClick={() => router.push(warning.link)}
          >
            <ArrowUpRight size={14} />
            {warning.actionLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
