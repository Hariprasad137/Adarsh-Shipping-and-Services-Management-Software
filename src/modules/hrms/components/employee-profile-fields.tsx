"use client";

import { useCallback, useEffect, useState } from "react";
import { Pencil, Plus, Settings2, Trash2 } from "lucide-react";
import { toast } from "@/modules/notifications/client";
import { Input } from "@/components/ui/input";

type FieldType =
  | "TEXT"
  | "TEXTAREA"
  | "NUMBER"
  | "DATE"
  | "SELECT"
  | "BOOLEAN";

type EmployeeField = {
  id: string;
  key: string;
  label: string;
  type: FieldType;
  section: string;
  required: boolean;
  options: unknown;
  position: number;
  active: boolean;
};

type FieldForm = {
  label: string;
  type: FieldType;
  section: string;
  required: boolean;
  options: string;
  position: string;
  active: boolean;
};

const emptyForm: FieldForm = {
  label: "",
  type: "TEXT",
  section: "Custom Details",
  required: false,
  options: "",
  position: "0",
  active: true,
};

const selectClass =
  "h-10 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-(--frappe-primary-soft-border)";

export function EmployeeProfileFields() {
  const [fields, setFields] = useState<EmployeeField[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FieldForm>(emptyForm);

  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/hrms/settings/employee-fields");
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Unable to load fields");
      setFields(result);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to load fields");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/hrms/settings/employee-fields")
      .then(async (response) => ({
        response,
        result: await response.json(),
      }))
      .then(({ response, result }) => {
        if (!active) return;
        if (!response.ok)
          throw new Error(result.error ?? "Unable to load fields");
        setFields(result);
      })
      .catch((error: unknown) => {
        if (active) {
          toast.error(
            error instanceof Error ? error.message : "Unable to load fields",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  function edit(field: EmployeeField) {
    setEditingId(field.id);
    setForm({
      label: field.label,
      type: field.type,
      section: field.section,
      required: field.required,
      options: Array.isArray(field.options) ? field.options.join(", ") : "",
      position: String(field.position),
      active: field.active,
    });
  }

  function reset() {
    setEditingId(null);
    setForm(emptyForm);
  }

  async function save() {
    if (!form.label.trim() || !form.section.trim()) {
      toast.error("Field label and section are required.");
      return;
    }
    const options = form.options
      .split(",")
      .map((option) => option.trim())
      .filter(Boolean);
    if (form.type === "SELECT" && options.length === 0) {
      toast.error("Add at least one comma-separated select option.");
      return;
    }

    setSaving(true);
    try {
      const response = await fetch(
        editingId
          ? `/api/hrms/settings/employee-fields/${editingId}`
          : "/api/hrms/settings/employee-fields",
        {
          method: editingId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            label: form.label,
            type: form.type,
            section: form.section,
            required: form.required,
            options,
            position: Number(form.position) || 0,
            active: form.active,
          }),
        },
      );
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Unable to save field");
      toast.success(editingId ? "Employee field updated." : "Employee field added.");
      reset();
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to save field");
    } finally {
      setSaving(false);
    }
  }

  async function remove(field: EmployeeField) {
    if (
      !window.confirm(
        `Delete "${field.label}"? Existing employee values for this field will no longer be shown.`,
      )
    )
      return;
    try {
      const response = await fetch(
        `/api/hrms/settings/employee-fields/${field.id}`,
        { method: "DELETE" },
      );
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Unable to delete field");
      toast.success("Employee field deleted.");
      if (editingId === field.id) reset();
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to delete field");
    }
  }

  return (
    <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-6">
      <div className="mb-5 flex items-start gap-3">
        <Settings2 className="mt-0.5 size-5 text-slate-800 dark:text-slate-100" />
        <div>
          <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100">Employee profile fields</h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Add organisation-specific fields that appear on every HRMS employee profile.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field label="Field label">
          <Input
            value={form.label}
            onChange={(event) =>
              setForm((current) => ({ ...current, label: event.target.value }))
            }
            placeholder="e.g. T-shirt size"
          />
        </Field>
        <Field label="Field type">
          <select
            aria-label="Field type"
            value={form.type}
            onChange={(event) =>
              setForm((current) => ({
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
        </Field>
        <Field label="Profile section">
          <Input
            value={form.section}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                section: event.target.value,
              }))
            }
            placeholder="Custom Details"
          />
        </Field>
        <Field label="Display order">
          <Input
            type="number"
            min="0"
            value={form.position}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                position: event.target.value,
              }))
            }
          />
        </Field>
        {form.type === "SELECT" ? (
          <div className="sm:col-span-2">
            <Field label="Select options (comma-separated)">
              <Input
                value={form.options}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    options: event.target.value,
                  }))
                }
                placeholder="Small, Medium, Large"
              />
            </Field>
          </div>
        ) : null}
        <label className="flex items-center gap-2 text-xs text-slate-800 dark:text-slate-100">
          <input
            type="checkbox"
            checked={form.required}
            onChange={(event) =>
              setForm((current) => ({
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
            checked={form.active}
            onChange={(event) =>
              setForm((current) => ({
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
          onClick={save}
          disabled={saving}
          className="inline-flex items-center gap-1.5 py-2.5 px-4 bg-gradient-to-r from-indigo-600 via-indigo-700 to-indigo-600 hover:from-indigo-700 hover:to-indigo-800 text-white font-semibold text-sm rounded-xl shadow-lg shadow-indigo-600/25 transition-all active:scale-[0.99] disabled:opacity-60"
        >
          {editingId ? <Pencil className="size-4" /> : <Plus className="size-4" />}
          {editingId ? "Update field" : "Add field"}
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
          <p className="text-sm text-slate-500 dark:text-slate-400">Loading employee fields…</p>
        ) : fields.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">No custom employee fields yet.</p>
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
                  {!field.active ? (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">Inactive</span>
                  ) : null}
                  {field.required ? (
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-(--frappe-primary-soft) text-(--frappe-primary-strong)">Required</span>
                  ) : null}
                </div>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {field.section} · {field.type.toLowerCase()} · key: {field.key}
                </p>
              </div>
              <div className="flex shrink-0 gap-2">
                <button
                  aria-label={`Edit ${field.label}`}
                  onClick={() => edit(field)}
                  className="inline-flex items-center justify-center size-9 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                >
                  <Pencil className="size-4" />
                </button>
                <button
                  aria-label={`Delete ${field.label}`}
                  onClick={() => remove(field)}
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
