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
import type { AttendanceCheckSettingsConfig } from "@/modules/attendance/check-settings";

const SOURCE_COLUMNS = [
  { key: "web", label: "Web" },
  { key: "mobile", label: "Mobile" },
];

type SourceField = "enableCheckInOut" | "mandatoryLocationSharing" | "allowBreaksWhenEntriesDisabled" | "captureEmployeePhoto";

const ACCESS_ROWS: { key: SourceField; label: string }[] = [
  { key: "enableCheckInOut", label: "Enable check-in and check-out through web and mobile app" },
  { key: "mandatoryLocationSharing", label: "Make location sharing mandatory during check-in and check-out" },
  { key: "allowBreaksWhenEntriesDisabled", label: "Allow marking breaks when web and mobile attendance entries are disabled" },
];

const FACIAL_ROWS: { key: SourceField; label: string }[] = [
  { key: "captureEmployeePhoto", label: "Capture and save employee photo during check-in and check-out" },
];

const DISPLAY_TOGGLES: { key: keyof AttendanceCheckSettingsConfig; label: string }[] = [
  { key: "trackAndShowLocation", label: "Track and show check-in and check-out location" },
  { key: "showAllCheckEntries", label: "Show all check-in and check-out entries" },
  { key: "restrictCheckoutToCheckInSource", label: "Restrict check-out to the same source used for check-in" },
  { key: "restrictIosAssistantEntries", label: "Restrict check-in and check-out entries made through iOS assistant" },
  { key: "restrictEntriesOnApprovedLeave", label: "Restrict attendance entries on approved leave" },
  { key: "showCurrentInOutStatus", label: "Show current in/out attendance status" },
  { key: "showEarlyLateInfo", label: "Show early/late information for check-in and check-out entries" },
];

export function CheckSettingsClient({ initialSettings }: { initialSettings: AttendanceCheckSettingsConfig }) {
  const router = useRouter();
  const [settings, setSettings] = useState(initialSettings);
  const [saving, setSaving] = useState(false);

  function toMatrixValue(fields: readonly { key: SourceField; label: string }[]) {
    const value: Record<string, Record<string, boolean>> = {};
    for (const f of fields) value[f.key] = settings[f.key];
    return value;
  }

  function updateSourceCell(rowKey: string, columnKey: string, checked: boolean) {
    setSettings((prev) => ({
      ...prev,
      [rowKey]: { ...prev[rowKey as SourceField], [columnKey]: checked },
    }));
  }

  function updateToggle(key: keyof AttendanceCheckSettingsConfig, checked: boolean) {
    setSettings((prev) => ({ ...prev, [key]: checked }));
  }

  async function save() {
    setSaving(true);
    try {
      const res = await fetch("/api/attendance/check-settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error?.message ?? body.error ?? "Failed to save settings");
      }
      toast.success("Check-in and check-out settings saved");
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
          eyebrow="Settings → Attendance"
          title="Check In and Check Out"
          description="Configure access permissions for default attendance actions."
          actions={
            <Button onClick={save} disabled={saving}>
              {saving ? "Saving…" : "Save changes"}
            </Button>
          }
        />
        <div className="space-y-5 px-5 pb-5">
          <PermissionMatrix rows={ACCESS_ROWS} columns={SOURCE_COLUMNS} value={toMatrixValue(ACCESS_ROWS)} onChange={updateSourceCell} />
          <div className="space-y-3">
            {DISPLAY_TOGGLES.map((t) => (
              <NeonCheckbox
                key={t.key}
                id={t.key}
                checked={settings[t.key] as boolean}
                onChange={(e) => updateToggle(t.key, e.target.checked)}
                label={t.label}
              />
            ))}
          </div>
        </div>
      </OperationalDataTable>

      <OperationalDataTable>
        <OperationalDataTableHeader
          eyebrow="Settings → Attendance"
          title="Facial recognition"
          description="Use this feature to capture user images to validate user identity."
        />
        <div className="px-5 pb-5">
          <PermissionMatrix rows={FACIAL_ROWS} columns={SOURCE_COLUMNS} value={toMatrixValue(FACIAL_ROWS)} onChange={updateSourceCell} />
        </div>
      </OperationalDataTable>
    </div>
  );
}
