"use client";

import { ModuleListSettingsPage } from "@/components/data-display/module-list-settings-page";
import { NativeSelect } from "@/components/ui/native-select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ModuleListItem } from "@/lib/module-list-settings";
import { defaultHourlyPermissionConfig, type HourlyPermissionConfig } from "@/modules/attendance/hourly-permission-settings";

function minutesToHhMm(minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function HourlyPermissionClient({ initialItems }: { initialItems: ModuleListItem<HourlyPermissionConfig>[] }) {
  return (
    <ModuleListSettingsPage<HourlyPermissionConfig>
      eyebrow="Settings → Attendance"
      title="Hourly Permission"
      description="Set up hourly permissions for short requests for time away from work during office hours."
      apiBase="/api/attendance/hourly-permission"
      addLabel="Add Permission"
      nameLabel="Permission name"
      initialItems={initialItems}
      defaultConfig={defaultHourlyPermissionConfig}
      columns={[
        { header: "Applicable period", render: (item) => (item.config.applicablePeriod === "week" ? "Week" : "Month") },
        { header: "Total allowed time", render: (item) => minutesToHhMm(item.config.totalAllowedMinutes) },
      ]}
      renderForm={(value, onChange) => (
        <div className="space-y-4">
          <div className="space-y-1">
            <Label>Applicable period</Label>
            <NativeSelect value={value.applicablePeriod} onChange={(e) => onChange({ ...value, applicablePeriod: e.target.value as HourlyPermissionConfig["applicablePeriod"] })}>
              <option value="week">Week</option>
              <option value="month">Month</option>
            </NativeSelect>
          </div>
          <div className="space-y-1">
            <Label>Total allowed time (minutes)</Label>
            <Input type="number" min={1} value={value.totalAllowedMinutes} onChange={(e) => onChange({ ...value, totalAllowedMinutes: Number(e.target.value) || 1 })} />
          </div>
        </div>
      )}
    />
  );
}
