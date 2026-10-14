"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  ClipboardCheck,
  Pencil,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import { toast } from "@/modules/notifications/client";
import { Input } from "@/components/ui/input";

type FieldType = "TEXT" | "TEXTAREA" | "NUMBER" | "DATE" | "SELECT" | "BOOLEAN";

type WorkReportField = {
  id: string;
  key: string;
  label: string;
  type: FieldType;
  required: boolean;
  options: unknown;
  position: number;
  active: boolean;
};

type Settings = {
  approvalLevels: 1 | 2;
  requireApprovedReportForOt: boolean;
};

type FieldForm = {
  label: string;
  type: FieldType;
  required: boolean;
  options: string;
  position: string;
  active: boolean;
};

const defaultSettings: Settings = {
  approvalLevels: 1,
  requireApprovedReportForOt: false,
};

const emptyField: FieldForm = {
  label: "",
  type: "TEXT",
  required: false,
  options: "",
  position: "0",
  active: true,
};

const selectClass =
  "h-10 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-(--frappe-primary-soft-border)";

function errorMessage(result: unknown, fallback: string) {
  if (
    result &&
    typeof result === "object" &&
    "error" in result &&
    result.error &&
    typeof result.error === "object" &&
    "message" in result.error &&
    typeof result.error.message === "string"
  ) {
    return result.error.message;
  }
  return fallback;
}

export function WorkReportSettings() {
  const [settings, setSettings] = useState<Settings>(defaultSettings);
  const [fields, setFields] = useState<WorkReportField[]>([]);
  const [fieldForm, setFieldForm] = useState<FieldForm>(emptyField);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);
  const [savingField, setSavingField] = useState(false);

  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/hrms/settings/work-reports");
      const result = await response.json();
      if (!response.ok || !result.ok) {
        throw new Error(
          errorMessage(result, "Unable to load work report settings"),
        );
      }
      setSettings({
        approvalLevels: result.data.settings.approvalLevels === 2 ? 2 : 1,
        requireApprovedReportForOt:
          result.data.settings.requireApprovedReportForOt === true,
      });
      setFields(result.data.fields);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to load work report settings",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void load();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  async function saveSettings() {
    setSavingSettings(true);
    try {
      const response = await fetch("/api/hrms/settings/work-reports", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      const result = await response.json();
      if (!response.ok || !result.ok) {
        throw new Error(errorMessage(result, "Unable to save settings"));
      }
      toast.success("Work report workflow settings saved.");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to save settings",
      );
    } finally {
      setSavingSettings(false);
    }
  }

  function editField(field: WorkReportField) {
    setEditingId(field.id);
    setFieldForm({
      label: field.label,
      type: field.type,
      required: field.required,
      options: Array.isArray(field.options) ? field.options.join(", ") : "",
      position: String(field.position),
      active: field.active,
    });
  }

  function resetField() {
    setEditingId(null);
    setFieldForm(emptyField);
  }

  async function saveField() {
    if (!fieldForm.label.trim()) {
      toast.error("Field label is required.");
      return;
    }
    const options = fieldForm.options
      .split(",")
      .map((option) => option.trim())
      .filter(Boolean);
    if (fieldForm.type === "SELECT" && options.length === 0) {
      toast.error("Add at least one comma-separated select option.");
      return;
    }

    setSavingField(true);
    try {
      const response = await fetch(
        editingId
          ? `/api/hrms/settings/work-reports/${editingId}`
          : "/api/hrms/settings/work-reports",
        {
          method: editingId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            label: fieldForm.label,
            type: fieldForm.type,
            required: fieldForm.required,
            options,
            position: Number(fieldForm.position) || 0,
            active: fieldForm.active,
          }),
        },
      );
      const result = await response.json();
      if (!response.ok || !result.ok) {
        throw new Error(errorMessage(result, "Unable to save field"));
      }
      toast.success(
        editingId ? "Work report field updated." : "Work report field added.",
      );
      resetField();
      await load();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to save field",
      );
    } finally {
      setSavingField(false);
    }
  }

  async function removeField(field: WorkReportField) {
    if (!window.confirm(`Delete “${field.label}” from future work reports?`)) {
      return;
    }
    try {
      const response = await fetch(
        `/api/hrms/settings/work-reports/${field.id}`,
        { method: "DELETE" },
      );
      const result = await response.json();
      if (!response.ok || !result.ok) {
        throw new Error(errorMessage(result, "Unable to delete field"));
      }
      toast.success("Work report field deleted.");
      if (editingId === field.id) resetField();
      await load();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to delete field",
      );
    }
  }

  return (
    <section className="border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xs">
      <div className="mb-5 flex items-start gap-3">
        <ClipboardCheck className="mt-0.5 size-5 text-slate-800 dark:text-slate-100" />
        <div>
          <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100">Work report setup</h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Configure approvals, OT eligibility, and additional fields shown on
            every daily report.
          </p>
        </div>
      </div>

      {loading ? (
        <p className="py-8 text-sm text-slate-500 dark:text-slate-400">
          Loading work report configuration…
        </p>
      ) : (
        <>
          <div className="space-y-4">
            <SettingField label="Approval route">
              <select
                aria-label="Work report approval route"
                value={String(settings.approvalLevels)}
                onChange={(event) =>
                  setSettings((current) => ({
                    ...current,
                    approvalLevels: event.target.value === "2" ? 2 : 1,
                  }))
                }
                className={selectClass}
              >
                <option value="1">One level — primary manager</option>
                <option value="2">Two levels — primary, then secondary</option>
              </select>
            </SettingField>

            <label className="flex items-start gap-3 rounded-xl border border-slate-200/90 dark:border-slate-800 p-3 text-xs text-slate-800 dark:text-slate-100">
              <input
                type="checkbox"
                className="mt-0.5 size-4 rounded border-slate-300 dark:border-slate-600 accent-(--frappe-primary)"
                checked={settings.requireApprovedReportForOt}
                onChange={(event) =>
                  setSettings((current) => ({
                    ...current,
                    requireApprovedReportForOt: event.target.checked,
                  }))
                }
              />
              <span>
                <span className="block font-semibold">
                  Require an approved report for daily OT
                </span>
                <span className="mt-1 block leading-relaxed text-slate-500 dark:text-slate-400">
                  OT is zero for that day until the report completes every
                  configured approval level.
                </span>
              </span>
            </label>

            <button
              onClick={saveSettings}
              disabled={savingSettings}
              className="inline-flex items-center gap-1.5 py-2.5 px-4 bg-gradient-to-r from-indigo-600 via-indigo-700 to-indigo-600 hover:from-indigo-700 hover:to-indigo-800 text-white font-semibold text-sm rounded-xl shadow-lg shadow-indigo-600/25 transition-all active:scale-[0.99] disabled:opacity-60"
            >
              <Save className="size-4" />
              {savingSettings ? "Saving…" : "Save workflow"}
            </button>
          </div>

          <div className="mt-6 border-t border-slate-200/90 dark:border-slate-800 pt-5">
            <div className="mb-4 flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 size-4 text-(--frappe-primary)" />
              <div>
                <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                  Additional report fields
                </h3>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Add fields such as client, vessel, quantity, or next action.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <SettingField label="Field label">
                <Input
                  value={fieldForm.label}
                  onChange={(event) =>
                    setFieldForm((current) => ({
                      ...current,
                      label: event.target.value,
                    }))
                  }
                  placeholder="e.g. Next action"
                />
              </SettingField>
              <SettingField label="Field type">
                <select
                  aria-label="Work report field type"
                  value={fieldForm.type}
                  onChange={(event) =>
                    setFieldForm((current) => ({
                      ...current,
                      type: event.target.value as FieldType,
                    }))
                  }
                  className={selectClass}
                >
                  <option value="TEXT">Text</option>
                  <option value="TEXTAREA">Long text</option>
                  <option value="NUMBER">Number</option>
                  <option value="DATE">Date</option>
                  <option value="SELECT">Select</option>
                  <option value="BOOLEAN">Yes / No</option>
                </select>
              </SettingField>
              <SettingField label="Display order">
                <Input
                  type="number"
                  min="0"
                  value={fieldForm.position}
                  onChange={(event) =>
                    setFieldForm((current) => ({
                      ...current,
                      position: event.target.value,
                    }))
                  }
                />
              </SettingField>
              {fieldForm.type === "SELECT" ? (
                <SettingField label="Options (comma-separated)">
                  <Input
                    value={fieldForm.options}
                    onChange={(event) =>
                      setFieldForm((current) => ({
                        ...current,
                        options: event.target.value,
                      }))
                    }
                    placeholder="Pending, Done, Blocked"
                  />
                </SettingField>
              ) : null}
              <label className="flex items-center gap-2 text-xs text-slate-800 dark:text-slate-100">
                <input
                  type="checkbox"
                  checked={fieldForm.required}
                  onChange={(event) =>
                    setFieldForm((current) => ({
                      ...current,
                      required: event.target.checked,
                    }))
                  }
                  className="size-4 rounded border-slate-300 dark:border-slate-600 accent-(--frappe-primary)"
                />
                Required
              </label>
              <label className="flex items-center gap-2 text-xs text-slate-800 dark:text-slate-100">
                <input
                  type="checkbox"
                  checked={fieldForm.active}
                  onChange={(event) =>
                    setFieldForm((current) => ({
                      ...current,
                      active: event.target.checked,
                    }))
                  }
                  className="size-4 rounded border-slate-300 dark:border-slate-600 accent-(--frappe-primary)"
                />
                Active
              </label>
            </div>

            <div className="mt-4 flex gap-2">
              <button
                onClick={saveField}
                disabled={savingField}
                className="inline-flex items-center gap-1.5 py-2.5 px-4 bg-gradient-to-r from-indigo-600 via-indigo-700 to-indigo-600 hover:from-indigo-700 hover:to-indigo-800 text-white font-semibold text-sm rounded-xl shadow-lg shadow-indigo-600/25 transition-all active:scale-[0.99] disabled:opacity-60"
              >
                {editingId ? (
                  <Pencil className="size-4" />
                ) : (
                  <Plus className="size-4" />
                )}
                {editingId ? "Update field" : "Add field"}
              </button>
              {editingId ? (
                <button onClick={resetField} className="py-2.5 px-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-sm rounded-xl transition-all">Cancel</button>
              ) : null}
            </div>

            <div className="mt-5 space-y-2">
              {fields.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  No additional work report fields yet.
                </p>
              ) : (
                fields.map((field) => (
                  <div
                    key={field.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/90 dark:border-slate-800 p-3"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-medium text-slate-800 dark:text-slate-100">
                          {field.label}
                        </span>
                        {field.required ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-(--frappe-primary-soft) text-(--frappe-primary-strong)">
                            Required
                          </span>
                        ) : null}
                        {!field.active ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                            Inactive
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {field.type.toLowerCase()} · key: {field.key}
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <button
                        aria-label={`Edit ${field.label}`}
                        onClick={() => editField(field)}
                        className="inline-flex items-center justify-center size-9 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                      >
                        <Pencil className="size-4" />
                      </button>
                      <button
                        aria-label={`Delete ${field.label}`}
                        onClick={() => removeField(field)}
                        className="inline-flex items-center justify-center size-9 rounded-lg border border-rose-200 dark:border-rose-900 bg-white dark:bg-slate-900 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/20 transition-colors"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </section>
  );
}

function SettingField({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1 text-xs text-slate-500 dark:text-slate-400">
      {label}
      {children}
    </label>
  );
}
