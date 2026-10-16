"use client";

import { ModuleListSettingsPage } from "@/components/data-display/module-list-settings-page";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NeonCheckbox } from "@/components/ui/neon-checkbox";
import type { ModuleListItem } from "@/lib/module-list-settings";
import { defaultBreakConfig, type BreakConfig } from "@/modules/attendance/break-settings";

export function BreakClient({ initialItems }: { initialItems: ModuleListItem<BreakConfig>[] }) {
  return (
    <ModuleListSettingsPage<BreakConfig>
      eyebrow="Settings → Attendance"
      title="Break"
      description="Define the time during the workday when employees step away from work for coffee, lunch breaks, and more."
      apiBase="/api/attendance/break"
      addLabel="Add Break"
      nameLabel="Break name"
      initialItems={initialItems}
      defaultConfig={defaultBreakConfig}
      columns={[
        { header: "Time window", render: (item) => `${item.config.startTime} - ${item.config.endTime}` },
        { header: "Paid", render: (item) => (item.config.paid ? "Paid" : "Unpaid") },
      ]}
      renderForm={(value, onChange) => (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label>Start time</Label>
              <Input type="time" value={value.startTime} onChange={(e) => onChange({ ...value, startTime: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label>End time</Label>
              <Input type="time" value={value.endTime} onChange={(e) => onChange({ ...value, endTime: e.target.value })} />
            </div>
          </div>
          <NeonCheckbox id="break-paid" checked={value.paid} onChange={(e) => onChange({ ...value, paid: e.target.checked })} label="Paid break" />
        </div>
      )}
    />
  );
}
