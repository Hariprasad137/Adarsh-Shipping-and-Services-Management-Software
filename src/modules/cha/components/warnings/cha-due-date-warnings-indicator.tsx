"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ChaWarningIndicatorPopover as WarningIndicatorPopover } from "@/modules/cha/components/workspace/cha-workspace";
import type { DueDateWarningViewModel } from "@/modules/cha/components/warnings/cha-due-date-warning-indicator";

type ChaDueDateWarningsIndicatorProps = {
  warnings: DueDateWarningViewModel[];
  onAcknowledged?: (notificationId: string) => void;
};

function getAggregateEyebrow(count: number, hasExpired: boolean) {
  const label = count === 1 ? "VALIDITY WARNING" : "VALIDITY WARNINGS";
  return hasExpired ? `${count} ${label} ACTIVE` : `${count} ${label}`;
}

export function ChaDueDateWarningsIndicator({
  warnings,
  onAcknowledged,
}: ChaDueDateWarningsIndicatorProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  if (warnings.length === 0) {
    return null;
  }

  const hasExpired = warnings.some((warning) => warning.severity === "expired");
  const description =
    warnings.length === 1
      ? warnings[0]?.message ?? ""
      : `${warnings.length} due-date warnings need attention. Hover to review each note.`;

  return (
    <WarningIndicatorPopover
      ariaLabel={`${warnings.length} due date warning${warnings.length === 1 ? "" : "s"}`}
      tone={hasExpired ? "destructive" : "warning"}
      eyebrow={getAggregateEyebrow(warnings.length, hasExpired)}
      description={description}
      childrenLayout="stack"
    >
      {warnings.map((warning) => (
        <div
          key={warning.notificationId}
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 p-3"
        >
          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              {warning.type === "DELIVERY_ORDER" ? "DELIVERY ORDER" : "SECTION 49"}
            </p>
            <p className="text-sm leading-relaxed text-slate-800 dark:text-slate-100">{warning.message}</p>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2">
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
                  onAcknowledged?.(warning.notificationId);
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
          </div>
        </div>
      ))}
    </WarningIndicatorPopover>
  );
}
