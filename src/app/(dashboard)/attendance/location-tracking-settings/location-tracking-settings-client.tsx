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
import { Button } from "@/components/ui/button";
import type { LocationTrackingSettingsConfig } from "@/modules/attendance/location-tracking-settings";

export function LocationTrackingSettingsClient({ initialSettings }: { initialSettings: LocationTrackingSettingsConfig }) {
  const router = useRouter();
  const [settings, setSettings] = useState(initialSettings);
  const [saving, setSaving] = useState(false);

  function set<K extends keyof LocationTrackingSettingsConfig>(key: K, value: LocationTrackingSettingsConfig[K]) {
    setSettings((prev) => ({ ...prev, [key]: value }));
  }

  async function save() {
    setSaving(true);
    try {
      const res = await fetch("/api/attendance/location-tracking-settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error?.message ?? body.error ?? "Failed to save settings");
      }
      toast.success("Location tracking settings saved");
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
          title="Location Tracking"
          description="Uses employees' mobile GPS to track, record, and display their geographical work locations between their work shift hours."
          actions={
            <Button onClick={save} disabled={saving}>
              {saving ? "Saving…" : "Save changes"}
            </Button>
          }
        />
        <div className="space-y-6 px-5 pb-5">
          <div className="space-y-1.5 max-w-xs">
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">Location capture interval</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">Time interval for capturing location between check-in and check-out</p>
            <div className="flex items-center gap-2">
              <Input
                type="number"
                min={1}
                className="w-24"
                value={settings.captureIntervalMinutes}
                onChange={(e) => set("captureIntervalMinutes", Number(e.target.value) || 1)}
              />
              <span className="text-sm text-slate-600 dark:text-slate-400">minutes</span>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">Action to execute when location cannot be captured</p>
            <NeonCheckbox
              id="auto-checkout"
              checked={settings.autoCheckoutOnCaptureFailure}
              onChange={(e) => set("autoCheckoutOnCaptureFailure", e.target.checked)}
              label="Automatically check out"
            />
            {settings.autoCheckoutOnCaptureFailure && (
              <div className="flex items-center gap-2 pl-6">
                <span className="text-sm text-slate-600 dark:text-slate-400">After</span>
                <Input
                  type="number"
                  min={1}
                  className="w-20"
                  value={settings.autoCheckoutAfterFailures}
                  onChange={(e) => set("autoCheckoutAfterFailures", Number(e.target.value) || 1)}
                />
                <span className="text-sm text-slate-600 dark:text-slate-400">consecutive failed instances</span>
              </div>
            )}

            <NeonCheckbox
              id="trigger-notification"
              checked={settings.triggerNotification}
              onChange={(e) => set("triggerNotification", e.target.checked)}
              label="Trigger notification"
            />
            {settings.triggerNotification && (
              <div className="pl-6 space-y-1.5">
                <NeonCheckbox id="notify-employee" checked={settings.notifyEmployee} onChange={(e) => set("notifyEmployee", e.target.checked)} label="Employee" />
                <NeonCheckbox id="notify-manager" checked={settings.notifyReportingManager} onChange={(e) => set("notifyReportingManager", e.target.checked)} label="Reporting Manager" />
                <NeonCheckbox id="notify-specific" checked={settings.notifySpecificUsers} onChange={(e) => set("notifySpecificUsers", e.target.checked)} label="Specific Users" />
              </div>
            )}
          </div>

          <NeonCheckbox
            id="restrict-geo-range"
            checked={settings.restrictOutOfGeoRange}
            onChange={(e) => set("restrictOutOfGeoRange", e.target.checked)}
            label="Restrict attendance entries captured outside the geo-restricted range"
          />
        </div>
      </OperationalDataTable>
    </div>
  );
}
