"use client";

import { WarningIndicatorPopover } from "@/components/feedback/warning-indicator-popover";

export function FfWorkflowRemindersIndicator({
  departureNudgeDue,
  manifestationArrivalSoon,
}: {
  departureNudgeDue: boolean;
  manifestationArrivalSoon: boolean;
}) {
  if (!departureNudgeDue && !manifestationArrivalSoon) return null;

  const description = departureNudgeDue
    ? "Departure confirmation with the agent is overdue — a reminder notification is active."
    : "Vessel arrival is approaching — manifestation completion check is due soon.";

  return (
    <WarningIndicatorPopover
      ariaLabel="Workflow reminders"
      eyebrow="Reminder due"
      description={description}
      tone="warning"
    >
      <p className="text-xs text-slate-500 dark:text-slate-400 col-span-2">
        Complete the pending stage to clear this reminder.
      </p>
    </WarningIndicatorPopover>
  );
}
