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
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Button } from "@/components/ui/button";
import type { RegularizationSettingsConfig } from "@/modules/attendance/regularization-settings";

const BEHAVIOR_OPTIONS: { value: RegularizationSettingsConfig["entryBehavior"]; label: string }[] = [
  { value: "CREATE_NEW_ENTRY", label: "Create a new check-in / check-out entry" },
  { value: "REPLACE_FIRST_LAST_ENTRY", label: "Replace the existing first check-in / last check-out entry" },
];

export function RegularizationSettingsClient({ initialSettings }: { initialSettings: RegularizationSettingsConfig }) {
  const router = useRouter();
  const [settings, setSettings] = useState(initialSettings);
  const [saving, setSaving] = useState(false);

  function set<K extends keyof RegularizationSettingsConfig>(key: K, value: RegularizationSettingsConfig[K]) {
    setSettings((prev) => ({ ...prev, [key]: value }));
  }

  async function save() {
    setSaving(true);
    try {
      const res = await fetch("/api/attendance/regularization-settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...settings, reasons: settings.reasons.filter((r) => r.trim().length > 0) }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error?.message ?? body.error ?? "Failed to save settings");
      }
      toast.success("Regularization settings saved");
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
          title="Regularization"
          description="An option given to employees to raise a request and rectify their incorrect or missed attendance entries."
          actions={
            <Button onClick={save} disabled={saving}>
              {saving ? "Saving…" : "Save changes"}
            </Button>
          }
        />
        <div className="space-y-6 px-5 pb-5">
          <div className="space-y-2">
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">Regularization entries will</p>
            <div className="space-y-2">
              {BEHAVIOR_OPTIONS.map((opt) => (
                <label key={opt.value} className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                  <Input
                    type="radio"
                    name="regularization-behavior"
                    checked={settings.entryBehavior === opt.value}
                    onChange={() => set("entryBehavior", opt.value)}
                  />
                  {opt.label}
                </label>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <NeonCheckbox
              id="show-reasons-list"
              checked={settings.showReasonsList}
              onChange={(e) => set("showReasonsList", e.target.checked)}
              label="Add reasons to select while raising a regularization request"
            />
            {settings.showReasonsList && (
              <EditableStringList items={settings.reasons} onChange={(v) => set("reasons", v)} addLabel="Add Reason" itemAriaLabel="Reason" />
            )}
            <NeonCheckbox
              id="mandatory-reason"
              checked={settings.requireReason}
              onChange={(e) => set("requireReason", e.target.checked)}
              label="Make reason mandatory for regularization request"
            />
          </div>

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
                    <td className="px-4 py-3 text-slate-900 dark:text-slate-100">Supporting document</td>
                    <td className="px-4 py-3">
                      <NeonCheckbox checked={settings.showSupportingDocumentField} onChange={(e) => set("showSupportingDocumentField", e.target.checked)} aria-label="Show supporting document" />
                    </td>
                    <td className="px-4 py-3">
                      <NeonCheckbox checked={settings.mandatorySupportingDocumentField} onChange={(e) => set("mandatorySupportingDocumentField", e.target.checked)} aria-label="Mandatory supporting document" />
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">Restrictions</p>
            <div className="space-y-2">
              <div className="flex items-center gap-2 flex-wrap">
                <NeonCheckbox
                  id="restrict-raise-window"
                  checked={settings.restrictRaiseWindow}
                  onChange={(e) => set("restrictRaiseWindow", e.target.checked)}
                  label="Regularization requests can be raised within"
                />
                <Input
                  type="number"
                  min={0}
                  className="w-20"
                  value={settings.raiseWindowDays}
                  onChange={(e) => set("raiseWindowDays", Number(e.target.value) || 0)}
                />
                <span className="text-sm text-slate-600 dark:text-slate-400">days from the date to be regularized</span>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <NeonCheckbox
                  id="restrict-request-count"
                  checked={settings.restrictRequestCount}
                  onChange={(e) => set("restrictRequestCount", e.target.checked)}
                  label="Regularization requests can be raised for"
                />
                <Input
                  type="number"
                  min={0}
                  className="w-20"
                  value={settings.maxRequests}
                  onChange={(e) => set("maxRequests", Number(e.target.value) || 0)}
                />
                <span className="text-sm text-slate-600 dark:text-slate-400">day per</span>
                <NativeSelect value={settings.maxRequestsPeriod} onChange={(e) => set("maxRequestsPeriod", e.target.value as "week" | "month")}>
                  <option value="week">week</option>
                  <option value="month">month</option>
                </NativeSelect>
              </div>
              <NeonCheckbox
                id="allow-future-dates"
                checked={settings.allowFutureDates}
                onChange={(e) => set("allowFutureDates", e.target.checked)}
                label="Allow regularization requests for future dates and times"
              />
              <NeonCheckbox
                id="restrict-remote-days"
                checked={settings.restrictToApprovedRemoteDays}
                onChange={(e) => set("restrictToApprovedRemoteDays", e.target.checked)}
                label="Allow regularization requests only on approved remote work days"
              />
            </div>
          </div>
        </div>
      </OperationalDataTable>
    </div>
  );
}
