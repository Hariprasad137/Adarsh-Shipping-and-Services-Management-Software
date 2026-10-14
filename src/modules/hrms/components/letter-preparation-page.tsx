"use client";

/* eslint-disable @typescript-eslint/no-explicit-any, react-hooks/set-state-in-effect */

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Eye, FilePenLine, Loader2, Plus } from "lucide-react";
import { toast } from "@/modules/notifications/client";
import { LetterPdfPreviewModal } from "@/modules/hrms/components/letter-pdf-preview-modal";
import {
  type TemplateRecord,
} from "@/modules/hrms/components/letters-shared";

const cardClass =
  "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs";
const selectClass =
  "h-10 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-(--frappe-primary-soft-border)";

export function LetterPreparationPage() {
  const router = useRouter();
  const [userPermissions, setUserPermissions] = useState<string[]>([]);
  const [templates, setTemplates] = useState<TemplateRecord[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewPdfPath, setPreviewPdfPath] = useState<string | null>(null);
  const [wizardLoading, setWizardLoading] = useState(false);
  const [wizardUserId, setWizardUserId] = useState("");
  const [wizardTemplateId, setWizardTemplateId] = useState("");
  const [wizardDetails, setWizardDetails] = useState<Record<string, string>>({});

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [meRes, tempRes, empRes] = await Promise.all([
        fetch("/api/hrms/me"),
        fetch("/api/hrms/letters?type=templates"),
        fetch("/api/hrms/letters?type=employees"),
      ]);

      const [meJson, tempJson, empJson] = await Promise.all([
        meRes.json(),
        tempRes.json(),
        empRes.json(),
      ]);

      if (meJson.ok) {
        setUserPermissions(meJson.data.permissions || []);
      }
      if (tempJson.ok) {
        const activeTemplates = (tempJson.data || []).filter(
          (template: TemplateRecord) => template.isActive,
        );
        setTemplates(activeTemplates);
      }
      if (empJson.ok) {
        setEmployees(empJson.data || []);
      }
    } catch {
      toast.error("Failed to load letter preparation data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const isHR =
    userPermissions.includes("hrms.letters.settings") ||
    userPermissions.includes("hrms.letters.manage");

  const activeTemplate =
    templates.find((template) => template.id === wizardTemplateId) ?? null;

  const loadTemplateDefaults = async (userId: string, templateId: string) => {
    if (!userId || !templateId) return;
    setWizardLoading(true);
    try {
      const response = await fetch(
        `/api/hrms/letters?type=prepopulate&userId=${userId}&templateId=${templateId}`,
      );
      const json = await response.json();
      if (!json.ok) {
        throw new Error(json.error?.message || "Failed to load defaults");
      }
      setWizardDetails(json.data || {});
    } catch (error: any) {
      toast.error(error.message || "Failed to load prefilled template fields");
    } finally {
      setWizardLoading(false);
    }
  };

  const handleOpenPreview = async () => {
    if (!wizardUserId || !wizardTemplateId) {
      toast.error("Choose the employee and template before previewing");
      return;
    }

    setPreviewOpen(true);
    setPreviewPdfPath(null);
    setPreviewing(true);

    try {
      const response = await fetch("/api/hrms/letters/preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          templateId: wizardTemplateId,
          userId: wizardUserId,
          details: wizardDetails,
        }),
      });
      const json = await response.json();
      if (!json.ok) {
        throw new Error(json.error?.message || "Failed to generate preview");
      }
      if (!json.data?.pdfPath) {
        throw new Error("Preview PDF was not generated");
      }
      setPreviewPdfPath(json.data.pdfPath);
    } catch (error: any) {
      setPreviewOpen(false);
      setPreviewPdfPath(null);
      toast.error(error.message || "Failed to generate preview");
    } finally {
      setPreviewing(false);
    }
  };

  const handleCreateRequest = async (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      const response = await fetch("/api/hrms/letters", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          templateId: wizardTemplateId,
          userId: wizardUserId,
          details: wizardDetails,
        }),
      });
      const json = await response.json();
      if (!json.ok) {
        throw new Error(json.error?.message || "Failed to create draft");
      }

      toast.success("Letter draft created");
      router.push("/hrms/letters");
    } catch (error: any) {
      toast.error(error.message || "Failed to create draft");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className={`${cardClass} flex min-h-72 items-center justify-center`}>
        <div className="flex items-center gap-3 text-slate-500 dark:text-slate-400">
          <Loader2 className="size-5 animate-spin text-(--frappe-primary)" />
          <span className="text-sm">Loading letter preparation workspace...</span>
        </div>
      </div>
    );
  }

  if (!isHR) {
    return (
      <div className="space-y-4">
        <div className={`${cardClass} p-5 flex items-center justify-between gap-3`}>
          <div>
            <p className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">HR letters</p>
            <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100 mt-0.5">Prepare letter</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Only HR letter managers can draft new document requests.</p>
          </div>
          <button onClick={() => router.push("/hrms/letters")} className="inline-flex items-center gap-1.5 py-1.5 px-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-xs rounded-lg transition-all disabled:opacity-60">
            <ArrowLeft className="size-4" />
            <span>Back to letters</span>
          </button>
        </div>
        <div className="rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 px-4 py-3 text-sm">
          You do not have permission to prepare new HR letters from this workspace.
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className={cardClass}>
        <div className="border-b border-slate-200/90 dark:border-slate-800 px-6 py-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">HR letters</p>
            <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100 mt-0.5">Letter details</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Choose the employee and template, fill only the required fields, then open the draft in the browser PDF viewer before creating it.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button onClick={() => router.push("/hrms/letters")} className="inline-flex items-center gap-1.5 py-1.5 px-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-xs rounded-lg transition-all disabled:opacity-60">
              <ArrowLeft className="size-4" />
              <span>Back</span>
            </button>
            <button
              onClick={() => void handleOpenPreview()}
              disabled={!activeTemplate || !wizardUserId || previewing}
              className="inline-flex items-center gap-1.5 py-1.5 px-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-xs rounded-lg transition-all disabled:opacity-60"
            >
              {previewing ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Eye className="size-4" />
              )}
              <span>{previewing ? "Opening preview..." : "Preview letter"}</span>
            </button>
            <button
              type="submit"
              form="letter-preparation-form"
              disabled={submitting || !wizardUserId || !wizardTemplateId}
              className="inline-flex items-center gap-1.5 py-1.5 px-3 bg-gradient-to-r from-indigo-600 via-indigo-700 to-indigo-600 hover:from-indigo-700 hover:to-indigo-800 text-white font-semibold text-xs rounded-lg shadow-sm transition-all active:scale-[0.99] disabled:opacity-60"
            >
              {submitting ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Plus className="size-4" />
              )}
              <span>{submitting ? "Creating..." : "Create draft"}</span>
            </button>
          </div>
        </div>

        <form
          id="letter-preparation-form"
          onSubmit={handleCreateRequest}
          className="space-y-5 px-6 pb-6 pt-4"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Recipient employee
              </label>
              <select
                value={wizardUserId}
                onChange={(event) => {
                  const value = event.target.value;
                  setWizardUserId(value);
                  setWizardDetails({});
                  if (value && wizardTemplateId) {
                    void loadTemplateDefaults(value, wizardTemplateId);
                  }
                }}
                required
                className={selectClass}
              >
                <option value="">Choose employee</option>
                {employees.map((employee) => (
                  <option key={employee.id} value={employee.id}>
                    {employee.name} ({employee.email})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Letter format</label>
              <select
                value={wizardTemplateId}
                onChange={(event) => {
                  const value = event.target.value;
                  setWizardTemplateId(value);
                  setWizardDetails({});
                  if (wizardUserId && value) {
                    void loadTemplateDefaults(wizardUserId, value);
                  }
                }}
                required
                className={selectClass}
              >
                <option value="">Choose format</option>
                {templates.map((template) => (
                  <option key={template.id} value={template.id}>
                    {template.name} (v{template.version})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {wizardLoading ? (
            <div className="flex min-h-40 items-center justify-center rounded-xl bg-slate-50/70 dark:bg-slate-800/40">
              <Loader2 className="size-6 animate-spin text-(--frappe-primary)" />
            </div>
          ) : activeTemplate ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 px-4 py-3">
                <div>
                  <p className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">Selected template</p>
                  <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100">
                    {activeTemplate.name}
                  </h2>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    Version {activeTemplate.version} - DOCX-backed revision flow
                  </p>
                </div>
                <div className="rounded-full bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {activeTemplate.fieldSchema.length} fields
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {activeTemplate.fieldSchema.map((field) => (
                  <div
                    key={field.key}
                    className={`space-y-1.5 ${field.inputType === "textarea" ? "md:col-span-2 xl:col-span-3" : ""}`}
                  >
                    <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                      {field.label}
                    </label>
                    {field.inputType === "textarea" ? (
                      <textarea
                        rows={4}
                        required={field.required}
                        readOnly={field.readOnly}
                        value={wizardDetails[field.key] || ""}
                        onChange={(event) =>
                          setWizardDetails((current) => ({
                            ...current,
                            [field.key]: event.target.value,
                          }))
                        }
                        placeholder={field.placeholder}
                        className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-(--frappe-primary-soft-border)"
                      />
                    ) : (
                      <input
                        type={
                          field.inputType === "currency"
                            ? "text"
                            : field.inputType
                        }
                        required={field.required}
                        readOnly={field.readOnly}
                        value={wizardDetails[field.key] || ""}
                        onChange={(event) =>
                          setWizardDetails((current) => ({
                            ...current,
                            [field.key]: event.target.value,
                          }))
                        }
                        placeholder={field.placeholder}
                        className="h-10 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-(--frappe-primary-soft-border)"
                      />
                    )}
                    {field.helpText ? (
                      <p className="text-xs text-slate-500 dark:text-slate-400">{field.helpText}</p>
                    ) : null}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex min-h-36 flex-col items-center justify-center gap-3 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 text-center text-slate-500 dark:text-slate-400">
              <FilePenLine className="size-8 text-(--frappe-primary)" />
              <p className="text-sm">
                Choose an employee and template to start preparing the letter.
              </p>
            </div>
          )}
        </form>
      </div>
      <LetterPdfPreviewModal
        open={previewOpen}
        onClose={() => {
          setPreviewOpen(false);
          setPreviewPdfPath(null);
        }}
        title={activeTemplate ? activeTemplate.name : "Draft preview"}
        description="Review the draft inside the popup using the PDF viewer before creating the letter request."
        pdfPath={previewPdfPath}
        loading={previewing}
      />
    </div>
  );
}
