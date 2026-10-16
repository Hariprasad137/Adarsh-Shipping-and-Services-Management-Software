"use client";

import { ModuleListSettingsPage } from "@/components/data-display/module-list-settings-page";
import { EditableStringList } from "@/components/data-display/editable-string-list";
import { NeonCheckbox } from "@/components/ui/neon-checkbox";
import type { ModuleListItem } from "@/lib/module-list-settings";
import { defaultOnboardingChecklistConfig, type OnboardingChecklistConfig } from "@/modules/hrms/onboarding-checklist-settings";

export function OnboardingSettingsClient({ initialItems }: { initialItems: ModuleListItem<OnboardingChecklistConfig>[] }) {
  return (
    <ModuleListSettingsPage<OnboardingChecklistConfig>
      eyebrow="Settings → Onboarding"
      title="Checklist Templates"
      description="Reusable onboarding checklists HR can apply when bringing on a new hire. Applying a template to a live onboarding isn't wired up yet — this is the template library only."
      apiBase="/api/hrms/onboarding/checklist-templates"
      addLabel="Add Template"
      nameLabel="Template name"
      initialItems={initialItems}
      defaultConfig={defaultOnboardingChecklistConfig}
      columns={[
        { header: "Tasks", render: (item) => `${item.config.tasks.filter((t) => t.trim()).length} task(s)` },
        { header: "Assign buddy", render: (item) => (item.config.assignBuddy ? "Yes" : "No") },
      ]}
      renderForm={(value, onChange) => (
        <div className="space-y-4">
          <div className="space-y-1.5">
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">Tasks</p>
            <EditableStringList items={value.tasks} onChange={(tasks) => onChange({ ...value, tasks })} addLabel="Add Task" itemAriaLabel="Task" />
          </div>
          <NeonCheckbox
            id="assign-buddy"
            checked={value.assignBuddy}
            onChange={(e) => onChange({ ...value, assignBuddy: e.target.checked })}
            label="Automatically assign an onboarding buddy"
          />
        </div>
      )}
    />
  );
}
