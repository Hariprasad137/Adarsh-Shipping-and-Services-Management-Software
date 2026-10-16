"use client";

import { ModuleListSettingsPage } from "@/components/data-display/module-list-settings-page";
import { NativeSelect } from "@/components/ui/native-select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ModuleListItem } from "@/lib/module-list-settings";
import { defaultPayPeriodConfig, type PayPeriodConfig } from "@/modules/attendance/pay-period-settings";

function cycleLabel(config: PayPeriodConfig) {
  const end = config.cycleEndMode === "LAST_DAY_OF_MONTH" ? "Last day of current month" : `${config.cycleEndDay} of current month`;
  return `${config.cycleStartDay} of current month - ${end}`;
}
function processingLabel(config: PayPeriodConfig) {
  return config.processingDayMode === "LAST_DAY_OF_MONTH" ? "Last day of current month" : `Day ${config.processingDay} of current month`;
}

export function PayPeriodClient({ initialItems }: { initialItems: ModuleListItem<PayPeriodConfig>[] }) {
  return (
    <ModuleListSettingsPage<PayPeriodConfig>
      eyebrow="Settings → Attendance"
      title="Pay Period"
      description="Creating a pay period can help you automate the payroll process, generate payroll reports, and ensure that employees are paid on time."
      apiBase="/api/attendance/pay-period"
      addLabel="Add Pay Period"
      nameLabel="Pay period name"
      initialItems={initialItems}
      defaultConfig={defaultPayPeriodConfig}
      columns={[
        { header: "Pay period cycle", render: (item) => cycleLabel(item.config) },
        { header: "Payroll processing day", render: (item) => processingLabel(item.config) },
      ]}
      renderForm={(value, onChange) => (
        <div className="space-y-4">
          <div className="space-y-1">
            <Label>Cycle starts on day</Label>
            <Input type="number" min={1} max={31} value={value.cycleStartDay} onChange={(e) => onChange({ ...value, cycleStartDay: Number(e.target.value) || 1 })} />
          </div>
          <div className="space-y-1">
            <Label>Cycle ends</Label>
            <NativeSelect value={value.cycleEndMode} onChange={(e) => onChange({ ...value, cycleEndMode: e.target.value as PayPeriodConfig["cycleEndMode"] })}>
              <option value="LAST_DAY_OF_MONTH">Last day of current month</option>
              <option value="FIXED_DAY">Fixed day of month</option>
            </NativeSelect>
            {value.cycleEndMode === "FIXED_DAY" && (
              <Input type="number" min={1} max={31} value={value.cycleEndDay ?? 1} onChange={(e) => onChange({ ...value, cycleEndDay: Number(e.target.value) || 1 })} />
            )}
          </div>
          <div className="space-y-1">
            <Label>Payroll processing day</Label>
            <NativeSelect value={value.processingDayMode} onChange={(e) => onChange({ ...value, processingDayMode: e.target.value as PayPeriodConfig["processingDayMode"] })}>
              <option value="LAST_DAY_OF_MONTH">Last day of current month</option>
              <option value="FIXED_DAY">Fixed day of month</option>
            </NativeSelect>
            {value.processingDayMode === "FIXED_DAY" && (
              <Input type="number" min={1} max={31} value={value.processingDay ?? 1} onChange={(e) => onChange({ ...value, processingDay: Number(e.target.value) || 1 })} />
            )}
          </div>
        </div>
      )}
    />
  );
}
