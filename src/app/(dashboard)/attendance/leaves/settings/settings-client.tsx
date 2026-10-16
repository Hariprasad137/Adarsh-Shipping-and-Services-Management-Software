"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "@/modules/notifications/client";
import {
  OperationalDataTable,
  OperationalDataTableHeader,
} from "@/components/data-display/operational-data-table";
import { PermissionMatrix } from "@/components/data-display/permission-matrix";
import { NeonCheckbox } from "@/components/ui/neon-checkbox";
import { Button } from "@/components/ui/button";
import type { LeaveModuleSettingsConfig, CancellationActorRole } from "@/modules/leave/leave-settings";

const ROLE_COLUMNS: { key: CancellationActorRole; label: string }[] = [
  { key: "EMPLOYEE", label: "Employee (self)" },
  { key: "MANAGER", label: "Reporting manager" },
  { key: "APPROVER", label: "Approver / HR" },
];

const WINDOW_ROWS = [
  { key: "pastWithinCurrentPeriod", label: "Past dates within the current month" },
  { key: "currentAndUpcoming", label: "Current day and upcoming dates" },
  { key: "pastWithinCalendarYear", label: "Past dates within the current calendar year" },
];

export function LeaveSettingsClient({ initialSettings }: { initialSettings: LeaveModuleSettingsConfig }) {
  const router = useRouter();
  const [settings, setSettings] = useState(initialSettings);
  const [saving, setSaving] = useState(false);

  // PermissionMatrix wants value[rowKey][columnKey]; our config is keyed
  // the other way around (role -> window), so flip it for display and
  // flip back on edit rather than reshaping the stored config.
  const matrixValue: Record<string, Record<string, boolean>> = {};
  for (const row of WINDOW_ROWS) {
    matrixValue[row.key] = {};
    for (const col of ROLE_COLUMNS) {
      matrixValue[row.key][col.key] =
        settings.cancellationPermissions[col.key][row.key as keyof (typeof settings.cancellationPermissions)["EMPLOYEE"]];
    }
  }

  function updateCell(rowKey: string, columnKey: string, checked: boolean) {
    setSettings((prev) => ({
      ...prev,
      cancellationPermissions: {
        ...prev.cancellationPermissions,
        [columnKey]: {
          ...prev.cancellationPermissions[columnKey as CancellationActorRole],
          [rowKey]: checked,
        },
      },
    }));
  }

  async function save() {
    setSaving(true);
    try {
      const res = await fetch("/api/leave/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error?.message ?? body.error ?? "Failed to save settings");
      }
      toast.success("Leave request settings saved");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to save settings");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <OperationalDataTable>
        <OperationalDataTableHeader
          eyebrow="Settings → Leave Management"
          title="Leave Request"
          description="Specify who can cancel leave requests, and for which dates."
          actions={
            <Button onClick={save} disabled={saving}>
              {saving ? "Saving…" : "Save changes"}
            </Button>
          }
        />
        <div className="space-y-4 px-5 pb-5">
          <PermissionMatrix rows={WINDOW_ROWS} columns={ROLE_COLUMNS} value={matrixValue} onChange={updateCell} />
          <NeonCheckbox
            id="require-cancel-reason"
            checked={settings.requireCancellationReason}
            onChange={(e) => setSettings((prev) => ({ ...prev, requireCancellationReason: e.target.checked }))}
            label="Make reason mandatory for leave cancellation"
          />
        </div>
      </OperationalDataTable>
    </div>
  );
}
