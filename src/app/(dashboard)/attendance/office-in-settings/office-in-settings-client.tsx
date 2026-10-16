"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "@/modules/notifications/client";
import {
  OperationalDataTable,
  OperationalDataTableHeader,
} from "@/components/data-display/operational-data-table";
import { NeonCheckbox } from "@/components/ui/neon-checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import type { OfficeInSettingsConfig } from "@/modules/attendance/office-in-settings";

const SOURCE_TOGGLES: { key: keyof OfficeInSettingsConfig["markOfficeInVia"]; label: string }[] = [
  { key: "biometricDevices", label: "Integrated biometric devices" },
  { key: "attendanceApi", label: "Attendance API" },
  { key: "ftpPlugin", label: "FTP Plugin" },
  { key: "importedEntries", label: "Imported attendance entries" },
  { key: "onDutyEntries", label: "On-duty entries" },
  { key: "hourlyPermissionEntries", label: "Hourly permission entries" },
  { key: "regularizationRequest", label: "Regularization request" },
  { key: "kioskDevices", label: "Kiosk devices" },
];

const PREFERENCE_OPTIONS: { value: OfficeInSettingsConfig["preference"]; label: string }[] = [
  { value: "AT_LEAST_ONE_OFFICE_PUNCH", label: "Mark as office-in if there is at least one office-in punch" },
  { value: "AT_LEAST_ONE_REMOTE_PUNCH", label: "Mark as remote-in if there is at least one remote-in punch" },
  { value: "OFFICE_HOURS_THRESHOLD", label: "Mark as office-in only when office-in hours are at least this threshold" },
  { value: "MOST_HOURS_LOGGED", label: "Mark as office-in or remote-in based on where most hours were logged" },
  { value: "FIRST_PUNCH_SOURCE", label: "Mark as office-in or remote-in based on where the first punch was made" },
  { value: "LAST_PUNCH_SOURCE", label: "Mark as office-in or remote-in based on where the last punch was made" },
];

export function OfficeInSettingsClient({ initialSettings }: { initialSettings: OfficeInSettingsConfig }) {
  const router = useRouter();
  const [settings, setSettings] = useState(initialSettings);
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    try {
      const res = await fetch("/api/attendance/office-in-settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error?.message ?? body.error ?? "Failed to save settings");
      }
      toast.success("Office In and Remote In settings saved");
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
          title="Office In and Remote In"
          description="Differentiate office-in and remote-in based on preferences configured below."
          actions={
            <Button onClick={save} disabled={saving}>
              {saving ? "Saving…" : "Save changes"}
            </Button>
          }
        />
        <div className="space-y-6 px-5 pb-5">
          <div className="space-y-2">
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">Mark employees as Office-In when attendance is recorded via:</p>
            <div className="space-y-1.5">
              {SOURCE_TOGGLES.map((t) => (
                <NeonCheckbox
                  key={t.key}
                  id={t.key}
                  checked={settings.markOfficeInVia[t.key]}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      markOfficeInVia: { ...prev.markOfficeInVia, [t.key]: e.target.checked },
                    }))
                  }
                  label={t.label}
                />
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <NeonCheckbox
              id="applicable-ip-ranges"
              checked={settings.applicableIpRanges}
              onChange={(e) => setSettings((prev) => ({ ...prev, applicableIpRanges: e.target.checked }))}
              label="Applicable IP ranges"
            />
            <NeonCheckbox
              id="applicable-geo-ranges"
              checked={settings.applicableGeoRanges}
              onChange={(e) => setSettings((prev) => ({ ...prev, applicableGeoRanges: e.target.checked }))}
              label="Applicable geo ranges"
            />
          </div>

          <div className="space-y-2">
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">Office-In vs Remote-In status preferences</p>
            <div className="space-y-2">
              {PREFERENCE_OPTIONS.map((opt) => (
                <label key={opt.value} className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                  <Input
                    type="radio"
                    name="office-in-preference"
                    checked={settings.preference === opt.value}
                    onChange={() => setSettings((prev) => ({ ...prev, preference: opt.value }))}
                  />
                  {opt.label}
                </label>
              ))}
            </div>
            {settings.preference === "OFFICE_HOURS_THRESHOLD" && (
              <div className="flex items-center gap-2 pl-6">
                <Input
                  type="number"
                  min={0}
                  className="w-24"
                  value={settings.officeHoursThresholdMinutes}
                  onChange={(e) => setSettings((prev) => ({ ...prev, officeHoursThresholdMinutes: Number(e.target.value) || 0 }))}
                />
                <span className="text-xs text-slate-500 dark:text-slate-400">minutes</span>
              </div>
            )}
          </div>

          <div className="space-y-3 max-w-sm">
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">Customize display name</p>
            <div className="space-y-1">
              <Label htmlFor="office-in-display-name">Office In</Label>
              <Input
                id="office-in-display-name"
                value={settings.officeInDisplayName}
                onChange={(e) => setSettings((prev) => ({ ...prev, officeInDisplayName: e.target.value }))}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="remote-in-display-name">Remote In</Label>
              <Input
                id="remote-in-display-name"
                value={settings.remoteInDisplayName}
                onChange={(e) => setSettings((prev) => ({ ...prev, remoteInDisplayName: e.target.value }))}
              />
            </div>
          </div>
        </div>
      </OperationalDataTable>
    </div>
  );
}
