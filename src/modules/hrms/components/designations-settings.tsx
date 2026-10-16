"use client";

import { useCallback, useEffect, useState } from "react";
import { Pencil, Plus, RefreshCw, Tag, Trash2 } from "lucide-react";
import { toast } from "@/modules/notifications/client";
import { Input } from "@/components/ui/input";

type Role = { id: string; name: string };
type Designation = {
  id: string;
  name: string;
  isActive: boolean;
  crmDefaultRoleId: string | null;
};

type Form = { name: string; crmDefaultRoleId: string };
const emptyForm: Form = { name: "", crmDefaultRoleId: "" };

const selectClass =
  "h-10 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-(--frappe-primary-soft-border)";

export function DesignationsSettings() {
  const [designations, setDesignations] = useState<Designation[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Form>(emptyForm);

  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/hrms/settings/designations");
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Unable to load designations");
      setDesignations(result.designations);
      setRoles(result.roles);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to load designations");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function edit(designation: Designation) {
    setEditingId(designation.id);
    setForm({ name: designation.name, crmDefaultRoleId: designation.crmDefaultRoleId || "" });
  }

  function reset() {
    setEditingId(null);
    setForm(emptyForm);
  }

  async function save() {
    if (!form.name.trim()) {
      toast.error("Designation name is required.");
      return;
    }
    setSaving(true);
    try {
      const response = await fetch(
        editingId ? `/api/hrms/settings/designations/${editingId}` : "/api/hrms/settings/designations",
        {
          method: editingId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: form.name,
            isActive: true,
            crmDefaultRoleId: form.crmDefaultRoleId || null,
          }),
        },
      );
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Unable to save designation");
      toast.success(editingId ? "Designation updated." : "Designation added.");
      reset();
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to save designation");
    } finally {
      setSaving(false);
    }
  }

  async function remove(designation: Designation) {
    if (!window.confirm(`Deactivate "${designation.name}"? It stays attached to existing employees but drops off new onboarding.`)) return;
    try {
      const response = await fetch(`/api/hrms/settings/designations/${designation.id}`, { method: "DELETE" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Unable to deactivate designation");
      toast.success("Designation deactivated.");
      if (editingId === designation.id) reset();
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to deactivate designation");
    }
  }

  async function syncCrmRoles() {
    setSyncing(true);
    try {
      const response = await fetch("/api/hrms/settings/designations/sync-crm-roles", { method: "POST" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Sync failed");
      toast.success(`Granted CRM roles to ${result.rolesGranted} of ${result.usersScanned} active users.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Sync failed");
    } finally {
      setSyncing(false);
    }
  }

  const roleName = (id: string | null) => roles.find((r) => r.id === id)?.name;

  return (
    <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-6">
      <div className="mb-5 flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <Tag className="mt-0.5 size-5 text-slate-800 dark:text-slate-100" />
          <div>
            <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100">Designations</h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              The managed designation list used across onboarding. Map one to a
              Role to auto-grant it — e.g. CRM Sales / Customer Support — to
              every employee with that designation.
            </p>
          </div>
        </div>
        <button
          onClick={syncCrmRoles}
          disabled={syncing}
          className="inline-flex shrink-0 items-center gap-1.5 py-2 px-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-xs rounded-lg transition-all disabled:opacity-60"
        >
          <RefreshCw className={`size-3.5 ${syncing ? "animate-spin" : ""}`} />
          Sync CRM Roles
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field label="Designation name">
          <Input
            value={form.name}
            onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
            placeholder="e.g. Sales Executive"
          />
        </Field>
        <Field label="Default CRM role (optional)">
          <select
            aria-label="Default CRM role"
            value={form.crmDefaultRoleId}
            onChange={(event) => setForm((current) => ({ ...current, crmDefaultRoleId: event.target.value }))}
            className={selectClass}
          >
            <option value="">No automatic role</option>
            {roles.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <div className="mt-4 flex gap-2">
        <button
          onClick={save}
          disabled={saving}
          className="inline-flex items-center gap-1.5 py-2.5 px-4 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-sm rounded-xl shadow-lg shadow-primary/25 transition-all active:scale-[0.99] disabled:opacity-60"
        >
          {editingId ? <Pencil className="size-4" /> : <Plus className="size-4" />}
          {editingId ? "Update designation" : "Add designation"}
        </button>
        {editingId ? (
          <button
            onClick={reset}
            className="py-2.5 px-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-sm rounded-xl transition-all"
          >
            Cancel
          </button>
        ) : null}
      </div>

      <div className="mt-6 space-y-2 border-t border-slate-200/90 dark:border-slate-800 pt-5">
        {loading ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">Loading designations…</p>
        ) : designations.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">No designations yet.</p>
        ) : (
          designations.map((designation) => (
            <div
              key={designation.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/90 dark:border-slate-800 p-3"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-medium text-slate-800 dark:text-slate-100">{designation.name}</span>
                  {!designation.isActive ? (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">Inactive</span>
                  ) : null}
                </div>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {designation.crmDefaultRoleId ? `Grants CRM role: ${roleName(designation.crmDefaultRoleId) || "(role removed)"}` : "No CRM role mapped"}
                </p>
              </div>
              <div className="flex shrink-0 gap-2">
                <button
                  aria-label={`Edit ${designation.name}`}
                  onClick={() => edit(designation)}
                  className="inline-flex items-center justify-center size-9 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                >
                  <Pencil className="size-4" />
                </button>
                <button
                  aria-label={`Deactivate ${designation.name}`}
                  onClick={() => remove(designation)}
                  className="inline-flex items-center justify-center size-9 rounded-lg border border-rose-200 dark:border-rose-900 bg-white dark:bg-slate-900 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/20 transition-colors"
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1 text-xs text-slate-500 dark:text-slate-400">
      {label}
      {children}
    </label>
  );
}
