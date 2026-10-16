"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "@/modules/notifications/client";
import {
  OperationalDataTable,
  OperationalDataTableHeader,
} from "@/components/data-display/operational-data-table";
import { EditableStringList } from "@/components/data-display/editable-string-list";
import { NeonCheckbox } from "@/components/ui/neon-checkbox";
import { Button } from "@/components/ui/button";
import type { OnDutySettingsConfig } from "@/modules/attendance/on-duty-settings";

const DURATION_TOGGLES: { key: "allowFullDay" | "allowHalfDay" | "allowQuarterDay" | "allowHourly"; label: string }[] = [
  { key: "allowFullDay", label: "Full day" },
  { key: "allowHalfDay", label: "Half day" },
  { key: "allowQuarterDay", label: "Quarter day" },
  { key: "allowHourly", label: "Hourly" },
];

export function OnDutySettingsClient({ initialSettings }: { initialSettings: OnDutySettingsConfig }) {
  const router = useRouter();
  const [settings, setSettings] = useState(initialSettings);
  const [saving, setSaving] = useState(false);

  function set<K extends keyof OnDutySettingsConfig>(key: K, value: OnDutySettingsConfig[K]) {
    setSettings((prev) => ({ ...prev, [key]: value }));
  }

  async function save() {
    setSaving(true);
    try {
      const res = await fetch("/api/attendance/on-duty-settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...settings, types: settings.types.filter((t) => t.trim().length > 0) }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error?.message ?? body.error ?? "Failed to save settings");
      }
      toast.success("On Duty settings saved");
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
          title="On Duty"
          description="On duty is used to mark the presence of an employee who is working away from their office location such as a work site, client location or working from home."
          actions={
            <Button onClick={save} disabled={saving}>
              {saving ? "Saving…" : "Save changes"}
            </Button>
          }
        />
        <div className="space-y-6 px-5 pb-5">
          <div className="space-y-2">
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">Allowed duration</p>
            <div className="flex flex-wrap gap-4">
              {DURATION_TOGGLES.map((t) => (
                <NeonCheckbox key={t.key} id={t.key} checked={settings[t.key]} onChange={(e) => set(t.key, e.target.checked)} label={t.label} />
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <NeonCheckbox
              id="enable-types"
              checked={settings.enableTypes}
              onChange={(e) => set("enableTypes", e.target.checked)}
              label="Types of On duty"
            />
            <p className="text-xs text-slate-500 dark:text-slate-400 pl-6">The appropriate type can be selected while raising an On duty request</p>
            {settings.enableTypes && (
              <EditableStringList items={settings.types} onChange={(v) => set("types", v)} addLabel="Add Type" itemAriaLabel="Type" />
            )}
          </div>

          <NeonCheckbox
            id="restrict-future-dates"
            checked={settings.restrictFutureDates}
            onChange={(e) => set("restrictFutureDates", e.target.checked)}
            label="Restrict on-duty requests for future dates"
          />

          <div className="space-y-2">
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">Visibility and mandatory settings</p>
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 overflow-hidden max-w-md">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/50">
                    <th className="px-4 py-2 text-left font-medium text-slate-500 dark:text-slate-400">Field</th>
                    <th className="px-4 py-2 text-left font-medium text-slate-500 dark:text-slate-400">Show</th>
                    <th className="px-4 py-2 text-left font-medium text-slate-500 dark:text-slate-400">Mandatory</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-t border-slate-200 dark:border-slate-800">
                    <td className="px-4 py-3 text-slate-900 dark:text-slate-100">Description</td>
                    <td className="px-4 py-3">
                      <NeonCheckbox checked={settings.showDescriptionField} onChange={(e) => set("showDescriptionField", e.target.checked)} aria-label="Show description" />
                    </td>
                    <td className="px-4 py-3">
                      <NeonCheckbox checked={settings.mandatoryDescriptionField} onChange={(e) => set("mandatoryDescriptionField", e.target.checked)} aria-label="Mandatory description" />
                    </td>
                  </tr>
                  <tr className="border-t border-slate-200 dark:border-slate-800">
                    <td className="px-4 py-3 text-slate-900 dark:text-slate-100">Attachment</td>
                    <td className="px-4 py-3">
                      <NeonCheckbox checked={settings.showAttachmentField} onChange={(e) => set("showAttachmentField", e.target.checked)} aria-label="Show attachment" />
                    </td>
                    <td className="px-4 py-3">
                      <NeonCheckbox checked={settings.mandatoryAttachmentField} onChange={(e) => set("mandatoryAttachmentField", e.target.checked)} aria-label="Mandatory attachment" />
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </OperationalDataTable>
    </div>
  );
}
