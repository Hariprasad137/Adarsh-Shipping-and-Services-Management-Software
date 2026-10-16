"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "@/modules/notifications/client";
import {
  OperationalDataTable,
  OperationalDataTableHeader,
} from "@/components/data-display/operational-data-table";
import { ModuleListSettingsPage } from "@/components/data-display/module-list-settings-page";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import type { ModuleListItem } from "@/lib/module-list-settings";
import type { KioskSettingsConfig } from "@/modules/attendance/kiosk-settings";
import { defaultKioskDeviceConfig, type KioskDeviceConfig } from "@/modules/attendance/kiosk-device-settings";

export function KioskSetupClient({
  initialSettings,
  initialDevices,
}: {
  initialSettings: KioskSettingsConfig;
  initialDevices: ModuleListItem<KioskDeviceConfig>[];
}) {
  const router = useRouter();
  const [settings, setSettings] = useState(initialSettings);
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    try {
      const res = await fetch("/api/attendance/kiosk-settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error?.message ?? body.error ?? "Failed to save settings");
      }
      toast.success("Kiosk settings saved");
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
          title="Kiosk Setup"
          description="Set up quick facial recognition-based employee check-in systems in your organization."
          actions={
            <Button onClick={save} disabled={saving}>
              {saving ? "Saving…" : "Save changes"}
            </Button>
          }
        />
        <div className="px-5 pb-5 max-w-sm space-y-1">
          <Label htmlFor="kiosk-name">Kiosk name</Label>
          <Input id="kiosk-name" value={settings.kioskName} onChange={(e) => setSettings({ ...settings, kioskName: e.target.value })} />
        </div>
      </OperationalDataTable>

      <ModuleListSettingsPage<KioskDeviceConfig>
        eyebrow="Settings → Attendance"
        title="Kiosk Devices"
        description="Devices registered to this kiosk. Login credential provisioning isn't available here — set up device sign-in separately before relying on this for check-ins."
        apiBase="/api/attendance/kiosk-devices"
        addLabel="Add Device"
        nameLabel="Device name"
        initialItems={initialDevices}
        defaultConfig={defaultKioskDeviceConfig}
        columns={[
          { header: "Country", render: (item) => item.config.country },
          { header: "Language", render: (item) => item.config.language },
          { header: "Time zone", render: (item) => item.config.timezone },
        ]}
        renderForm={(value, onChange) => (
          <div className="space-y-4">
            <div className="space-y-1">
              <Label>Country</Label>
              <Input value={value.country} onChange={(e) => onChange({ ...value, country: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label>Language</Label>
              <Input value={value.language} onChange={(e) => onChange({ ...value, language: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label>Time zone</Label>
              <Input value={value.timezone} onChange={(e) => onChange({ ...value, timezone: e.target.value })} />
            </div>
          </div>
        )}
      />
    </div>
  );
}
