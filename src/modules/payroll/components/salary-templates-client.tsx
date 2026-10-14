"use client";

import * as React from "react";
import { toast } from "@/modules/notifications/client";
import { Modal } from "@/components/ui/modal";
import { PeopleControlInput } from "@/modules/people/components";
import {
  createSalaryTemplateAction,
  deleteSalaryTemplateAction,
  duplicateSalaryTemplateAction,
} from "@/modules/payroll/salary-template-actions";

type SalaryComponentOption = { id: string; name: string; category: string };

type TemplateWithComponents = {
  id: string;
  name: string;
  description: string | null;
  components: { id: string; monthlyAmount: number; salaryComponent: { name: string; category: string } }[];
};

const selectClass =
  "w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 text-sm px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-500/20";
const btnSecondarySm =
  "py-1.5 px-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-xs rounded-lg transition-all disabled:opacity-60";
const btnDestructiveSm =
  "py-1.5 px-3 bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs rounded-lg transition-all disabled:opacity-60 active:scale-[0.99]";
const btnSecondary =
  "py-2 px-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-sm rounded-xl transition-all disabled:opacity-60";
const btnPrimary =
  "py-2 px-4 bg-gradient-to-r from-indigo-600 via-indigo-700 to-indigo-600 hover:from-indigo-700 hover:to-indigo-800 text-white font-semibold text-sm rounded-xl shadow-lg shadow-indigo-600/25 transition-all active:scale-[0.99] disabled:opacity-60";

function formatMoney(value: number) {
  return `₹${value.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function Panel({ className = "", ...props }: React.HTMLAttributes<HTMLElement>) {
  return (
    <section
      className={`rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4 ${className}`}
      {...props}
    />
  );
}

function SectionHeading({
  title,
  description,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
}) {
  return (
    <header>
      <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{title}</h3>
      {description ? (
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{description}</p>
      ) : null}
    </header>
  );
}

export function SalaryTemplatesClient({
  templates,
  earningComponents,
}: {
  templates: TemplateWithComponents[];
  earningComponents: SalaryComponentOption[];
}) {
  const [modalOpen, setModalOpen] = React.useState(false);
  const [name, setName] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [rows, setRows] = React.useState<{ salaryComponentId: string; monthlyAmount: string }[]>([
    { salaryComponentId: earningComponents[0]?.id ?? "", monthlyAmount: "" },
  ]);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const monthlyTotal = rows.reduce((sum, row) => sum + (Number(row.monthlyAmount) || 0), 0);

  const resetForm = () => {
    setName("");
    setDescription("");
    setRows([{ salaryComponentId: earningComponents[0]?.id ?? "", monthlyAmount: "" }]);
  };

  const handleCreate = async () => {
    setIsSubmitting(true);
    try {
      const response = await createSalaryTemplateAction({
        name,
        description,
        components: rows
          .filter((r) => r.salaryComponentId && Number(r.monthlyAmount) > 0)
          .map((r) => ({ salaryComponentId: r.salaryComponentId, monthlyAmount: Number(r.monthlyAmount) })),
      });
      if (!response.ok) {
        toast.error(response.error);
        return;
      }
      toast.success("Salary template created");
      setModalOpen(false);
      resetForm();
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDuplicate = async (id: string) => {
    const response = await duplicateSalaryTemplateAction(id);
    if (!response.ok) toast.error(response.error);
    else toast.success("Template duplicated");
  };

  const handleDelete = async (id: string) => {
    const response = await deleteSalaryTemplateAction(id);
    if (!response.ok) toast.error(response.error);
  };

  if (templates.length === 0) {
    return (
      <Panel className="p-8 text-center">
        <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
          You haven&apos;t created any salary templates yet.
        </p>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Create salary templates for commonly used salary structures and assign them to employees.
        </p>
        <div>
          <button type="button" onClick={() => setModalOpen(true)} disabled={earningComponents.length === 0} className={btnPrimary}>
            Create Salary Template
          </button>
          {earningComponents.length === 0 ? (
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
              Add earning components under Salary Components first.
            </p>
          ) : null}
        </div>
        <div className="grid gap-4 pt-4 text-left sm:grid-cols-3">
          <div>
            <strong className="block text-sm text-slate-900 dark:text-slate-100">Design</strong>
            <p className="text-xs text-slate-500 dark:text-slate-400">Design multiple salary structures for each designation.</p>
          </div>
          <div>
            <strong className="block text-sm text-slate-900 dark:text-slate-100">Duplicate</strong>
            <p className="text-xs text-slate-500 dark:text-slate-400">Clone a template and modify it to create a new template.</p>
          </div>
          <div>
            <strong className="block text-sm text-slate-900 dark:text-slate-100">Save Time</strong>
            <p className="text-xs text-slate-500 dark:text-slate-400">Associate predefined salary templates to complete employee profiles quickly.</p>
          </div>
        </div>
        {renderModal()}
      </Panel>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button type="button" onClick={() => setModalOpen(true)} disabled={earningComponents.length === 0} className={btnPrimary}>
          Create Salary Template
        </button>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {templates.map((template) => {
          const monthly = template.components.reduce((sum, c) => sum + c.monthlyAmount, 0);
          return (
            <Panel key={template.id} className="p-5">
              <SectionHeading
                title={template.name}
                description={template.description || undefined}
              />
              <ul className="space-y-1 text-sm text-slate-500 dark:text-slate-400">
                {template.components.map((c) => (
                  <li key={c.id} className="flex justify-between">
                    <span>{c.salaryComponent.name}</span>
                    <span>{formatMoney(c.monthlyAmount)}</span>
                  </li>
                ))}
              </ul>
              <div className="flex justify-between border-t border-slate-200 dark:border-slate-800 pt-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                <span>Monthly CTC</span>
                <span>{formatMoney(monthly)}</span>
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => void handleDuplicate(template.id)} className={btnSecondarySm}>
                  Duplicate
                </button>
                <button type="button" onClick={() => void handleDelete(template.id)} className={btnDestructiveSm}>
                  Delete
                </button>
              </div>
            </Panel>
          );
        })}
      </div>
      {renderModal()}
    </div>
  );

  function renderModal() {
    return (
      <Modal open={modalOpen} title="Create Salary Template" onClose={() => setModalOpen(false)}>
        <div className="space-y-4">
          <label className="block space-y-1 text-sm">
            <span className="font-medium text-slate-900 dark:text-slate-100">Template name</span>
            <PeopleControlInput value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Standard - Executive" />
          </label>
          <label className="block space-y-1 text-sm">
            <span className="font-medium text-slate-900 dark:text-slate-100">Description</span>
            <PeopleControlInput value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Optional" />
          </label>
          <div className="space-y-2">
            <span className="text-sm font-medium text-slate-900 dark:text-slate-100">Earnings</span>
            {rows.map((row, index) => (
              <div key={index} className="flex items-center gap-2">
                <select
                  value={row.salaryComponentId}
                  onChange={(e) => {
                    const next = [...rows];
                    next[index]!.salaryComponentId = e.target.value;
                    setRows(next);
                  }}
                  className={`${selectClass} flex-1`}
                >
                  {earningComponents.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
                <PeopleControlInput
                  type="number"
                  value={row.monthlyAmount}
                  onChange={(e) => {
                    const next = [...rows];
                    next[index]!.monthlyAmount = e.target.value;
                    setRows(next);
                  }}
                  placeholder="Monthly amount"
                  className="w-40"
                />
                <button
                  type="button"
                  onClick={() => setRows(rows.filter((_, i) => i !== index))}
                  disabled={rows.length === 1}
                  className={btnSecondarySm}
                >
                  Remove
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => setRows([...rows, { salaryComponentId: earningComponents[0]?.id ?? "", monthlyAmount: "" }])}
              className={btnSecondarySm}
            >
              Add component
            </button>
          </div>
          <div className="flex justify-between border-t border-slate-200 dark:border-slate-800 pt-3 text-sm font-semibold text-slate-900 dark:text-slate-100">
            <span>Monthly CTC</span>
            <span>{formatMoney(monthlyTotal)} ({formatMoney(monthlyTotal * 12)} / year)</span>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondary}>
              Cancel
            </button>
            <button type="button" onClick={() => void handleCreate()} disabled={isSubmitting || !name.trim()} className={btnPrimary}>
              {isSubmitting ? "Saving…" : "Save"}
            </button>
          </div>
        </div>
      </Modal>
    );
  }
}
