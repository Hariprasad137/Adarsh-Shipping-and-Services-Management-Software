"use client";

import { ModuleListSettingsPage } from "@/components/data-display/module-list-settings-page";
import { NativeSelect } from "@/components/ui/native-select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ModuleListItem } from "@/lib/module-list-settings";
import { defaultRemoteWorkPolicyConfig, type RemoteWorkPolicyConfig } from "@/modules/attendance/remote-work-policy-settings";

export function RemoteWorkPolicyClient({ initialItems }: { initialItems: ModuleListItem<RemoteWorkPolicyConfig>[] }) {
  return (
    <ModuleListSettingsPage<RemoteWorkPolicyConfig>
      eyebrow="Settings → Attendance"
      title="Remote Work Policy"
      description="Configure remote work policies to limit the number of remote work days employees can take within a week or month."
      apiBase="/api/attendance/remote-work-policy"
      addLabel="Add Remote Work Policy"
      nameLabel="Policy name"
      initialItems={initialItems}
      defaultConfig={defaultRemoteWorkPolicyConfig}
      columns={[
        { header: "Limit", render: (item) => `${item.config.maxRemoteDays} day(s) per ${item.config.limitPeriod}` },
      ]}
      renderForm={(value, onChange) => (
        <div className="space-y-4">
          <div className="space-y-1">
            <Label>Maximum remote days</Label>
            <Input type="number" min={1} value={value.maxRemoteDays} onChange={(e) => onChange({ ...value, maxRemoteDays: Number(e.target.value) || 1 })} />
          </div>
          <div className="space-y-1">
            <Label>Per</Label>
            <NativeSelect value={value.limitPeriod} onChange={(e) => onChange({ ...value, limitPeriod: e.target.value as RemoteWorkPolicyConfig["limitPeriod"] })}>
              <option value="week">Week</option>
              <option value="month">Month</option>
            </NativeSelect>
          </div>
        </div>
      )}
    />
  );
}
