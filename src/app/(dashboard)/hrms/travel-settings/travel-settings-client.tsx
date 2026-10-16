"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "@/modules/notifications/client";
import {
  OperationalDataTable,
  OperationalDataTableHeader,
} from "@/components/data-display/operational-data-table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import type { TravelPolicySettingsConfig } from "@/modules/hrms/travel-policy-settings";

const TRAVEL_EXPENSE_CATEGORIES = ["HOTEL", "FOOD", "CAB", "FLIGHT", "OTHER"] as const;

const CATEGORY_LABEL: Record<string, string> = {
  HOTEL: "Hotel",
  FOOD: "Food",
  CAB: "Cab",
  FLIGHT: "Flight",
  OTHER: "Other",
};

export function TravelSettingsClient({ initialSettings }: { initialSettings: TravelPolicySettingsConfig }) {
  const router = useRouter();
  const [settings, setSettings] = useState(initialSettings);
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    try {
      const res = await fetch("/api/hrms/travel/policy-settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error?.message ?? body.error ?? "Failed to save settings");
      }
      toast.success("Travel policy settings saved");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to save settings");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <OperationalDataTable>
        <OperationalDataTableHeader
          eyebrow="Settings → Travel"
          title="Expense Policy Limits"
          description="Set a maximum claimable amount per expense category. Leave at 0 for no cap — expenses over the limit are rejected at submission."
          actions={
            <Button onClick={save} disabled={saving}>
              {saving ? "Saving…" : "Save changes"}
            </Button>
          }
        />
        <div className="px-5 pb-5">
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 overflow-hidden max-w-md">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/50">
                  <th className="px-4 py-2 text-left font-medium text-slate-500 dark:text-slate-400">Category</th>
                  <th className="px-4 py-2 text-left font-medium text-slate-500 dark:text-slate-400">Max amount</th>
                </tr>
              </thead>
              <tbody>
                {TRAVEL_EXPENSE_CATEGORIES.map((cat) => (
                  <tr key={cat} className="border-t border-slate-200 dark:border-slate-800">
                    <td className="px-4 py-3 text-slate-900 dark:text-slate-100">{CATEGORY_LABEL[cat]}</td>
                    <td className="px-4 py-3">
                      <Input
                        type="number"
                        min={0}
                        className="w-32"
                        value={settings.limits[cat].maxAmount}
                        onChange={(e) =>
                          setSettings((prev) => ({
                            ...prev,
                            limits: { ...prev.limits, [cat]: { maxAmount: Number(e.target.value) || 0 } },
                          }))
                        }
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </OperationalDataTable>
    </div>
  );
}
