"use client";

import React, { useState, useEffect } from "react";
import { Settings, Save } from "lucide-react";
import { toast } from "@/modules/notifications/client";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";

interface SettingsServicesProps {
  onFetchServices: () => Promise<any[]>;
  onUpdateServices: (services: any[]) => Promise<any>;
}

export function SettingsServices({
  onFetchServices,
  onUpdateServices,
}: SettingsServicesProps) {
  const [services, setServices] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const fetched = await onFetchServices();
        setServices(fetched);
      } catch {
        toast.error("Failed to load settings definitions");
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [onFetchServices]);

  const handleToggle = (key: string) => {
    setServices((prev) =>
      prev.map((s) => (s.key === key ? { ...s, enabled: !s.enabled } : s)),
    );
  };

  const handleSave = async () => {
    setUpdating(true);
    try {
      await onUpdateServices(services);
      toast.success("Settings saved successfully.");
    } catch (err: any) {
      toast.error(err.message || "Failed to update service definitions");
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-6 flex flex-col gap-4">
      <div className="flex items-center justify-between border-b border-slate-200/90 dark:border-slate-800 pb-4">
        <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
          <Settings className="size-5 text-(--frappe-primary)" />
          Services
        </h3>
        <Button disabled={updating || loading} onClick={handleSave}>
          <Save className="size-3.5" />
          Save
        </Button>
      </div>

      {loading ? (
        <div className="h-64 flex items-center justify-center text-xs text-slate-500 dark:text-slate-400">
          Loading services...
        </div>
      ) : (
        <div className="space-y-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Disabled services are hidden from the sidebar.
          </p>

          <div className="divide-y divide-slate-200/90 dark:divide-slate-800">
            {services.map((item) => (
              <div
                key={item.key}
                className="flex items-center justify-between gap-3 py-2.5"
              >
                <span
                  className={`text-xs font-bold capitalize ${
                    item.enabled
                      ? "text-slate-800 dark:text-slate-100"
                      : "text-slate-400 dark:text-slate-500"
                  }`}
                >
                  {item.name}
                </span>
                <Switch
                  checked={item.enabled}
                  onCheckedChange={() => handleToggle(item.key)}
                  label={`Toggle ${item.name}`}
                />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
