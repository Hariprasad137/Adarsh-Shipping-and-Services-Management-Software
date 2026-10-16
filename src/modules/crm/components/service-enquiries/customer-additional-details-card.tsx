"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "@/modules/notifications/client";
import { Edit2, X } from "lucide-react";

type FieldDef = {
  id: string;
  key: string;
  label: string;
  fieldType: string;
  helpText: string | null;
  required: boolean;
  options: unknown;
};

type ActionResponse = { ok: boolean; error?: string; data?: unknown };

/**
 * Renders whatever custom fields CRM Settings → "Enquiry customer fields" has
 * configured for this org. Field set is entirely data-driven — adding or
 * removing a field never needs a code change here.
 */
export function CustomerAdditionalDetailsCard({
  leadId,
  fieldDefs,
  initialValues,
  onSave,
  cardClass,
  fieldLabelClass,
  inputClass,
  primaryBtnClass,
  compactSecondaryBtnClass,
}: {
  leadId: string;
  fieldDefs: FieldDef[];
  initialValues: Record<string, unknown>;
  onSave: (leadId: string, patch: Record<string, unknown>) => Promise<ActionResponse>;
  cardClass: string;
  fieldLabelClass: string;
  inputClass: string;
  primaryBtnClass: string;
  compactSecondaryBtnClass: string;
}) {
  const router = useRouter();
  const [isEditing, setIsEditing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [draft, setDraft] = useState<Record<string, unknown>>(initialValues);

  function optionList(options: unknown): { value: string; label?: string }[] {
    if (!Array.isArray(options)) return [];
    return options.map((o) =>
      typeof o === "string" ? { value: o } : (o as { value: string; label?: string }),
    );
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setIsSubmitting(true);
    const res = await onSave(leadId, draft);
    setIsSubmitting(false);
    if (res.ok) {
      toast.success("Customer details saved");
      setIsEditing(false);
      router.refresh();
    } else {
      toast.error(res.error || "Failed to save customer details");
    }
  }

  return (
    <div className={`${cardClass} p-6 space-y-5`}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
            Step 1
          </span>
          <h3 className="mt-1 text-base font-semibold text-slate-800 dark:text-slate-100">
            Customer additional details
          </h3>
          <p className="mt-1 max-w-2xl text-xs leading-5 text-slate-500 dark:text-slate-400">
            Configured under CRM Settings → Enquiry customer fields.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setDraft(initialValues);
            setIsEditing(!isEditing);
          }}
          className={compactSecondaryBtnClass}
        >
          {isEditing ? <X className="size-3.5" /> : <Edit2 className="size-3.5" />}
          <span>{isEditing ? "Cancel" : "Edit"}</span>
        </button>
      </div>

      {isEditing ? (
        <form onSubmit={handleSave} className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {fieldDefs.map((def) => {
              const value = draft[def.key];
              const setValue = (v: unknown) => setDraft((prev) => ({ ...prev, [def.key]: v }));
              return (
                <div key={def.id}>
                  <label className={fieldLabelClass}>
                    {def.label}
                    {def.required ? <span className="text-rose-600 dark:text-rose-400"> *</span> : null}
                  </label>
                  {def.fieldType === "TEXTAREA" ? (
                    <textarea
                      rows={2}
                      required={def.required}
                      value={(value as string) ?? ""}
                      onChange={(e) => setValue(e.target.value)}
                      className={inputClass}
                    />
                  ) : def.fieldType === "BOOLEAN" ? (
                    <label className="inline-flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
                      <input
                        type="checkbox"
                        checked={Boolean(value)}
                        onChange={(e) => setValue(e.target.checked)}
                      />
                      Yes
                    </label>
                  ) : def.fieldType === "SELECT" ? (
                    <select
                      required={def.required}
                      value={(value as string) ?? ""}
                      onChange={(e) => setValue(e.target.value)}
                      className={inputClass}
                    >
                      <option value="">Select…</option>
                      {optionList(def.options).map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label || o.value}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type={
                        def.fieldType === "NUMBER" || def.fieldType === "CURRENCY"
                          ? "number"
                          : def.fieldType === "DATE"
                            ? "date"
                            : def.fieldType === "EMAIL"
                              ? "email"
                              : "text"
                      }
                      required={def.required}
                      value={(value as string | number) ?? ""}
                      onChange={(e) => setValue(e.target.value)}
                      className={inputClass}
                    />
                  )}
                  {def.helpText ? (
                    <p className="mt-1 text-[10px] text-slate-400">{def.helpText}</p>
                  ) : null}
                </div>
              );
            })}
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="submit" disabled={isSubmitting} className={primaryBtnClass}>
              {isSubmitting ? "Saving..." : "Save details"}
            </button>
          </div>
        </form>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {fieldDefs.map((def) => (
            <div key={def.id}>
              <span className={fieldLabelClass}>{def.label}</span>
              <span className="block text-sm font-medium text-slate-800 dark:text-slate-100">
                {initialValues[def.key] !== null && initialValues[def.key] !== undefined && initialValues[def.key] !== ""
                  ? def.fieldType === "BOOLEAN"
                    ? initialValues[def.key]
                      ? "Yes"
                      : "No"
                    : String(initialValues[def.key])
                  : "Not specified"}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
