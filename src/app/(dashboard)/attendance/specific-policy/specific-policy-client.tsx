"use client";

import { ModuleListSettingsPage } from "@/components/data-display/module-list-settings-page";
import { NativeSelect } from "@/components/ui/native-select";
import { NeonCheckbox } from "@/components/ui/neon-checkbox";
import { Label } from "@/components/ui/label";
import type { ModuleListItem } from "@/lib/module-list-settings";
import { defaultSpecificPolicyConfig, type SpecificPolicyConfig } from "@/modules/attendance/specific-policy-settings";

const CALCULATION_LABEL: Record<SpecificPolicyConfig["totalHoursCalculation"], string> = {
  FIRST_LAST_PUNCH: "First check-in and last check-out",
  ALL_PUNCHES_SUM: "Sum of all check-in/check-out pairs",
};

export function SpecificPolicyClient({ initialItems }: { initialItems: ModuleListItem<SpecificPolicyConfig>[] }) {
  return (
    <ModuleListSettingsPage<SpecificPolicyConfig>
      eyebrow="Settings → Attendance"
      title="Specific Policies"
      description="Configure the various attendance related settings that can be customized specifically for shifts or particular employees."
      apiBase="/api/attendance/specific-policy"
      addLabel="Add Specific Policy"
      nameLabel="Settings name"
      initialItems={initialItems}
      defaultConfig={defaultSpecificPolicyConfig}
      columns={[
        { header: "Settings type", render: () => "Shifts" },
        { header: "Total hours calculation", render: (item) => CALCULATION_LABEL[item.config.totalHoursCalculation] },
        { header: "Web check-in / check-out", render: (item) => (item.config.webCheckInOutEnabled ? "Enabled" : "Disabled") },
      ]}
      renderForm={(value, onChange) => (
        <div className="space-y-4">
          <div className="space-y-1">
            <Label>Total hours calculation</Label>
            <NativeSelect
              value={value.totalHoursCalculation}
              onChange={(e) => onChange({ ...value, totalHoursCalculation: e.target.value as SpecificPolicyConfig["totalHoursCalculation"] })}
            >
              <option value="FIRST_LAST_PUNCH">First check-in and last check-out</option>
              <option value="ALL_PUNCHES_SUM">Sum of all check-in/check-out pairs</option>
            </NativeSelect>
          </div>
          <NeonCheckbox
            id="web-checkin-enabled"
            checked={value.webCheckInOutEnabled}
            onChange={(e) => onChange({ ...value, webCheckInOutEnabled: e.target.checked })}
            label="Web check-in / check-out enabled"
          />
        </div>
      )}
    />
  );
}
