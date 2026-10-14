"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "@/modules/notifications/client";
import { Input } from "@/components/ui/input";
import { WorkspaceDialogLayer } from "@/components/layout/workspace-dialog";
import { LocationBadge } from "./location-badge";
import { fetchJson } from "./shared";

const cardClass =
  "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs";
const selectClass =
  "h-10 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-(--frappe-primary-soft-border)";

type Policy = {
  id: string | null;
  scopeType: string;
  scopeId: string | null;
  trackingEnabled: boolean;
  normalIntervalMinutes: number;
  movingIntervalMinutes: number;
  stationaryIntervalMinutes: number;
  liveSalesIntervalSeconds: number;
  visitIntervalMinutes: number;
  staleThresholdMinutes: number;
  offlineThresholdMinutes: number;
  consecutiveFailureLimit: number;
  autoCheckoutOnFailure: boolean;
};

type EmployeeOption = { id: string; name: string; designation?: string | null };

const POLICY_DEFAULTS = {
  trackingEnabled: true,
  normalIntervalMinutes: 5,
  movingIntervalMinutes: 1,
  stationaryIntervalMinutes: 5,
  liveSalesIntervalSeconds: 30,
  visitIntervalMinutes: 3,
  staleThresholdMinutes: 10,
  offlineThresholdMinutes: 30,
  consecutiveFailureLimit: 5,
  autoCheckoutOnFailure: false,
};

const FIELDS: Array<{ key: keyof typeof POLICY_DEFAULTS; label: string; hint?: string }> = [
  { key: "normalIntervalMinutes", label: "Normal capture interval (min)" },
  { key: "movingIntervalMinutes", label: "Moving capture interval (min)" },
  { key: "stationaryIntervalMinutes", label: "Stationary capture interval (min)" },
  { key: "liveSalesIntervalSeconds", label: "Live sales capture interval (sec)" },
  { key: "visitIntervalMinutes", label: "Customer-visit capture interval (min)" },
  { key: "staleThresholdMinutes", label: "Stale threshold (min)" },
  { key: "offlineThresholdMinutes", label: "Offline threshold (min)" },
  { key: "consecutiveFailureLimit", label: "Consecutive failures before alert" },
];

function Field({ label, htmlFor, required, children }: { label: string; htmlFor: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="text-sm font-medium text-slate-700 dark:text-slate-300">
        {label}
        {required ? <span className="text-rose-500"> *</span> : null}
      </label>
      {children}
    </div>
  );
}

function Alert({ tone, children }: { tone: "success" | "info"; children: React.ReactNode }) {
  const cls = tone === "success"
    ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400"
    : "bg-(--frappe-primary-soft) text-(--frappe-primary-strong)";
  return <div className={`rounded-lg px-3 py-2 text-xs leading-relaxed ${cls}`}>{children}</div>;
}

export function SettingsTab() {
  const [policies, setPolicies] = useState<Policy[] | null>(null);
  const [orgPolicy, setOrgPolicy] = useState<Policy | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [employees, setEmployees] = useState<EmployeeOption[]>([]);
  const [employeeNames, setEmployeeNames] = useState<Map<string, string>>(new Map());
  const [overrideModalOpen, setOverrideModalOpen] = useState(false);
  const [overrideSaving, setOverrideSaving] = useState(false);
  const [overrideForm, setOverrideForm] = useState({ userId: "", ...POLICY_DEFAULTS });

  const load = useCallback(async () => {
    try {
      setError(null);
      const data = await fetchJson<Policy[]>("/api/hrms/location-tracking/policies");
      setPolicies(data);
      const org = data.find((p) => p.scopeType === "ORG");
      setOrgPolicy(org ?? { id: null, scopeType: "ORG", scopeId: null, ...POLICY_DEFAULTS });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load tracking policy");
    }
  }, []);

  useEffect(() => {
    const timeout = window.setTimeout(load, 0);
    return () => window.clearTimeout(timeout);
  }, [load]);

  useEffect(() => {
    if (!overrideModalOpen) return;
    fetchJson<EmployeeOption[]>("/api/hrms/employees?active=true").then(setEmployees).catch(() => setEmployees([]));
  }, [overrideModalOpen]);

  // Resolve EMPLOYEE-scoped policies' scopeId (a userId) to a display name for the table below.
  useEffect(() => {
    const employeeScoped = (policies ?? []).filter((p) => p.scopeType === "EMPLOYEE" && p.scopeId);
    if (employeeScoped.length === 0) return;
    fetchJson<EmployeeOption[]>("/api/hrms/employees?active=true")
      .then((list) => setEmployeeNames(new Map(list.map((e) => [e.id, e.name]))))
      .catch(() => {});
  }, [policies]);

  async function save() {
    if (!orgPolicy) return;
    setSaving(true);
    try {
      const { id: _id, scopeId: _scopeId, scopeType: _scopeType, ...settings } = orgPolicy;
      await fetchJson("/api/hrms/location-tracking/policies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scopeType: "ORG", scopeId: null, ...settings }),
      });
      toast.success("Tracking policy saved");
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save policy");
    } finally {
      setSaving(false);
    }
  }

  async function saveOverride() {
    if (!overrideForm.userId) {
      toast.error("Select an employee.");
      return;
    }
    setOverrideSaving(true);
    try {
      const { userId, ...settings } = overrideForm;
      await fetchJson("/api/hrms/location-tracking/policies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scopeType: "EMPLOYEE", scopeId: userId, ...settings }),
      });
      toast.success("Employee policy override saved");
      setOverrideModalOpen(false);
      setOverrideForm({ userId: "", ...POLICY_DEFAULTS });
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save override");
    } finally {
      setOverrideSaving(false);
    }
  }

  if (error && !orgPolicy) {
    return (
      <div className={`${cardClass} p-10 flex flex-col items-center text-center gap-3`}>
        <p className="text-sm text-rose-600 dark:text-rose-400">{error}</p>
        <button onClick={load} className="py-2 px-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-sm rounded-xl transition-all">
          Try again
        </button>
      </div>
    );
  }
  if (!orgPolicy || !policies) {
    return (
      <div className={`${cardClass} p-10 text-center text-sm text-slate-500 dark:text-slate-400`}>
        Loading tracking settings.
      </div>
    );
  }

  const scopedPolicies = policies.filter((p) => p.scopeType !== "ORG");

  return (
    <div className="flex flex-col gap-4">
      <div className={`${cardClass} p-6`}>
        <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">Organization tracking policy</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-4">
          Capture intervals and thresholds applied org-wide unless a more specific branch/department/designation/employee policy overrides them.
        </p>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FIELDS.map((f) => (
            <Field key={f.key} label={f.label} htmlFor={f.key}>
              <Input
                id={f.key}
                type="number"
                min={0}
                value={orgPolicy[f.key] as number}
                onChange={(e) => setOrgPolicy((p) => (p ? { ...p, [f.key]: Number(e.target.value) } : p))}
              />
            </Field>
          ))}
        </div>
        <label className="mt-4 flex items-center gap-2 text-sm text-slate-800 dark:text-slate-100">
          <input
            type="checkbox"
            checked={orgPolicy.autoCheckoutOnFailure}
            onChange={(e) => setOrgPolicy((p) => (p ? { ...p, autoCheckoutOnFailure: e.target.checked } : p))}
            className="size-4 rounded border-slate-300 dark:border-slate-600 accent-(--frappe-primary)"
          />
          Auto-checkout employee after consecutive capture failures (disabled by default — enable only if this matches an existing business rule)
        </label>
        <div className="mt-4">
          <button onClick={save} disabled={saving} className="py-2.5 px-4 bg-gradient-to-r from-indigo-600 via-indigo-700 to-indigo-600 hover:from-indigo-700 hover:to-indigo-800 text-white font-semibold text-sm rounded-xl shadow-lg shadow-indigo-600/25 transition-all active:scale-[0.99] disabled:opacity-60">
            {saving ? "Saving…" : "Save policy"}
          </button>
        </div>
      </div>

      <div className={cardClass}>
        <div className="border-b border-slate-200/90 dark:border-slate-800 px-6 py-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">Scoped policy overrides</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-2xl">
              Employee-specific overrides take priority over the org policy. Branch/department/designation scoping is supported by the API and data model but has no picker here yet — this org doesn&apos;t currently expose a branch/department list API for the UI to reuse.
            </p>
          </div>
          <button onClick={() => setOverrideModalOpen(true)} className="py-1.5 px-3 bg-gradient-to-r from-indigo-600 via-indigo-700 to-indigo-600 hover:from-indigo-700 hover:to-indigo-800 text-white font-semibold text-xs rounded-lg shadow-sm transition-all active:scale-[0.99]">
            Add employee override
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-200/90 dark:border-slate-800">
                <th className="px-4 py-2.5">Scope</th>
                <th className="px-4 py-2.5">Tracking</th>
                <th className="px-4 py-2.5">Normal / Moving / Live sales</th>
                <th className="px-4 py-2.5">Stale / Offline</th>
                <th className="px-4 py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {scopedPolicies.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-xs italic text-slate-500 dark:text-slate-400">
                    No scoped overrides configured — every employee follows the org policy above.
                  </td>
                </tr>
              ) : (
                scopedPolicies.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-2.5 text-slate-700 dark:text-slate-300">
                      {p.scopeType}
                      {p.scopeType === "EMPLOYEE" && p.scopeId ? ` — ${employeeNames.get(p.scopeId) ?? p.scopeId}` : ""}
                    </td>
                    <td className="px-4 py-2.5 text-slate-700 dark:text-slate-300">{p.trackingEnabled ? "Enabled" : "Disabled"}</td>
                    <td className="px-4 py-2.5 text-slate-700 dark:text-slate-300">
                      {p.normalIntervalMinutes}m / {p.movingIntervalMinutes}m / {p.liveSalesIntervalSeconds}s
                    </td>
                    <td className="px-4 py-2.5 text-slate-700 dark:text-slate-300">
                      {p.staleThresholdMinutes}m / {p.offlineThresholdMinutes}m
                    </td>
                    <td className="px-4 py-2.5">
                      <LocationBadge tone="accent">Active</LocationBadge>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className={`${cardClass} p-6`}>
        <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">Remaining dependencies</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-4">Honest status of what this module still needs to reach the full spec.</p>
        <div className="flex flex-col gap-3">
          <Alert tone="success">
            <strong>Interactive map:</strong> Leaflet + OpenStreetMap tiles are wired into Overview (employee markers colour-coded by freshness) and Geofences (existing geofences drawn as circles, plus click-drag to draw a new one). No API key needed. Polygon-shaped geofences are supported by the data model but not yet drawable on the map — the draw tool creates circles only.
          </Alert>
          <Alert tone="info">
            <strong>Mobile capture client:</strong> adaptive capture frequency, offline queueing, device health diagnostics, and mock-location detection are policy/data-model ready (LocationTrackingPolicy, LocationPoint.isMocked, TrackingAlert) but require the mobile app to actually honor the new interval fields and push failure diagnostics — that app isn&apos;t in this repository.
          </Alert>
          <Alert tone="info">
            <strong>Route planning, deviation detection, sales territories, heatmaps:</strong> not built this pass — they need a planned-route/territory data model this change intentionally kept out of scope to avoid over-building speculative structure. Customer visits, geofences, and exceptions (the load-bearing pieces) are implemented and working.
          </Alert>
        </div>
      </div>

      <WorkspaceDialogLayer open={overrideModalOpen} onClose={() => setOverrideModalOpen(false)} size="wide">
        <div className="p-6 space-y-4">
          <div>
            <p className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">Location & Field Tracking</p>
            <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-100 mt-0.5">Add employee tracking-policy override</h2>
          </div>
          <Field label="Employee" htmlFor="override-employee" required>
            <select id="override-employee" value={overrideForm.userId} onChange={(e) => setOverrideForm((f) => ({ ...f, userId: e.target.value }))} className={selectClass}>
              <option value="">— select employee —</option>
              {employees.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name}
                  {e.designation ? ` (${e.designation})` : ""}
                </option>
              ))}
            </select>
          </Field>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FIELDS.map((f) => (
              <Field key={f.key} label={f.label} htmlFor={`override-${f.key}`}>
                <Input
                  id={`override-${f.key}`}
                  type="number"
                  min={0}
                  value={overrideForm[f.key] as number}
                  onChange={(e) => setOverrideForm((form) => ({ ...form, [f.key]: Number(e.target.value) }))}
                />
              </Field>
            ))}
          </div>
          <div className="flex justify-end gap-2 border-t border-slate-200/90 dark:border-slate-800 pt-4">
            <button onClick={() => setOverrideModalOpen(false)} disabled={overrideSaving} className="py-2.5 px-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-sm rounded-xl transition-all disabled:opacity-60">
              Cancel
            </button>
            <button onClick={saveOverride} disabled={overrideSaving} className="py-2.5 px-4 bg-gradient-to-r from-indigo-600 via-indigo-700 to-indigo-600 hover:from-indigo-700 hover:to-indigo-800 text-white font-semibold text-sm rounded-xl shadow-lg shadow-indigo-600/25 transition-all active:scale-[0.99] disabled:opacity-60">
              {overrideSaving ? "Saving…" : "Save override"}
            </button>
          </div>
        </div>
      </WorkspaceDialogLayer>
    </div>
  );
}
