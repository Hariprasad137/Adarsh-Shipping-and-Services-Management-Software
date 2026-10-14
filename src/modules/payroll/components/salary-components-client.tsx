"use client";

import * as React from "react";
import { toast } from "@/modules/notifications/client";
import { Modal } from "@/components/ui/modal";
import {
  PeopleControlInput,
  PeopleTable,
  PeopleTableBody,
  PeopleTableCell,
  PeopleTableHead,
  PeopleTableHeader,
  PeopleTableRow,
} from "@/modules/people/components";
import {
  createSalaryComponentAction,
  seedStandardSalaryComponentsAction,
  toggleSalaryComponentActiveAction,
  type CalculationType,
  type SalaryComponentCategory,
} from "@/modules/payroll/salary-component-actions";

type SalaryComponent = {
  id: string;
  category: string;
  name: string;
  componentType: string;
  calculationType: string;
  considerForEpf: boolean;
  considerForEsi: boolean;
  active: boolean;
};

const CATEGORIES: { value: SalaryComponentCategory; label: string }[] = [
  { value: "EARNING", label: "Earnings" },
  { value: "DEDUCTION", label: "Deductions" },
  { value: "BENEFIT", label: "Benefits" },
  { value: "REIMBURSEMENT", label: "Reimbursements" },
];

const CALCULATION_LABELS: Record<string, string> = {
  FIXED_FLAT: "Fixed; Flat Amount",
  FIXED_PERCENT: "Fixed; % of Basic",
  VARIABLE_FLAT: "Variable; Flat Amount",
  VARIABLE_PERCENT: "Variable; % of Basic",
};

const selectClass =
  "w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 text-sm px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-500/20";
const btnSecondary =
  "py-2 px-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-sm rounded-xl transition-all disabled:opacity-60";
const btnPrimary =
  "py-2 px-4 bg-gradient-to-r from-indigo-600 via-indigo-700 to-indigo-600 hover:from-indigo-700 hover:to-indigo-800 text-white font-semibold text-sm rounded-xl shadow-lg shadow-indigo-600/25 transition-all active:scale-[0.99] disabled:opacity-60";

const badgeClass =
  "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold";
const badgeVariantClass: Record<"success" | "neutral", string> = {
  success: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400",
  neutral: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
};

export function SalaryComponentsClient({ components }: { components: SalaryComponent[] }) {
  const [activeCategory, setActiveCategory] = React.useState<SalaryComponentCategory>("EARNING");
  const [modalOpen, setModalOpen] = React.useState(false);
  const [isSeeding, setIsSeeding] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [form, setForm] = React.useState({
    name: "",
    componentType: "",
    calculationType: "FIXED_FLAT" as CalculationType,
    considerForEpf: false,
    considerForEsi: false,
    includeInCtc: true,
    taxable: true,
    fbpEligible: false,
  });

  const visible = components.filter((c) => c.category === activeCategory);

  const handleSeed = async () => {
    setIsSeeding(true);
    try {
      const response = await seedStandardSalaryComponentsAction();
      if (!response.ok) toast.error(response.error);
      else toast.success("Standard components loaded");
    } finally {
      setIsSeeding(false);
    }
  };

  const handleToggle = async (id: string, active: boolean) => {
    const response = await toggleSalaryComponentActiveAction(id, active);
    if (!response.ok) toast.error(response.error);
  };

  const handleCreate = async () => {
    setIsSubmitting(true);
    try {
      const response = await createSalaryComponentAction({ category: activeCategory, ...form });
      if (!response.ok) {
        toast.error(response.error);
        return;
      }
      toast.success("Component added");
      setModalOpen(false);
      setForm({ name: "", componentType: "", calculationType: "FIXED_FLAT", considerForEpf: false, considerForEsi: false, includeInCtc: true, taxable: true, fbpEligible: false });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Salary component categories" className="flex flex-wrap gap-1 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 p-1">
          {CATEGORIES.map((category) => (
            // eslint-disable-next-line no-restricted-syntax -- custom segmented-tab control, not a standard action button
            <button
              key={category.value}
              type="button"
              onClick={() => setActiveCategory(category.value)}
              className={
                activeCategory === category.value
                  ? "rounded-lg bg-white dark:bg-slate-900 px-3 py-1.5 text-sm font-medium text-(--frappe-primary-strong) shadow-sm"
                  : "rounded-lg px-3 py-1.5 text-sm font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
              }
            >
              {category.label}
            </button>
          ))}
        </nav>
        <div className="flex gap-2">
          {components.length === 0 ? (
            <button type="button" onClick={() => void handleSeed()} disabled={isSeeding} className={btnSecondary}>
              {isSeeding ? "Loading…" : "Load standard components"}
            </button>
          ) : null}
          <button type="button" onClick={() => setModalOpen(true)} className={btnPrimary}>
            Add Component
          </button>
        </div>
      </div>

      {visible.length === 0 ? (
        <p className="text-sm text-slate-500 dark:text-slate-400">
          No {CATEGORIES.find((c) => c.value === activeCategory)?.label.toLowerCase()} configured yet.
        </p>
      ) : (
        <PeopleTable>
          <PeopleTableHeader>
            <PeopleTableRow>
              <PeopleTableHead>Name</PeopleTableHead>
              <PeopleTableHead>Type</PeopleTableHead>
              <PeopleTableHead>Calculation Type</PeopleTableHead>
              <PeopleTableHead>Consider for EPF</PeopleTableHead>
              <PeopleTableHead>Consider for ESI</PeopleTableHead>
              <PeopleTableHead>Status</PeopleTableHead>
            </PeopleTableRow>
          </PeopleTableHeader>
          <PeopleTableBody>
            {visible.map((component) => (
              <PeopleTableRow key={component.id}>
                <PeopleTableCell>{component.name}</PeopleTableCell>
                <PeopleTableCell>{component.componentType}</PeopleTableCell>
                <PeopleTableCell>{CALCULATION_LABELS[component.calculationType] ?? component.calculationType}</PeopleTableCell>
                <PeopleTableCell>{component.considerForEpf ? "Yes" : "No"}</PeopleTableCell>
                <PeopleTableCell>{component.considerForEsi ? "Yes" : "No"}</PeopleTableCell>
                <PeopleTableCell>
                  {/* eslint-disable-next-line no-restricted-syntax -- badge-shaped toggle, not a standard action button */}
                  <button
                    type="button"
                    onClick={() => void handleToggle(component.id, !component.active)}
                  >
                    <span
                      className={`${badgeClass} ${badgeVariantClass[component.active ? "success" : "neutral"]}`}
                    >
                      {component.active ? "Active" : "Inactive"}
                    </span>
                  </button>
                </PeopleTableCell>
              </PeopleTableRow>
            ))}
          </PeopleTableBody>
        </PeopleTable>
      )}

      <Modal
        open={modalOpen}
        title={`Add ${CATEGORIES.find((c) => c.value === activeCategory)?.label.slice(0, -1)} Component`}
        onClose={() => setModalOpen(false)}
      >
        <div className="space-y-4">
          <label className="block space-y-1 text-sm">
            <span className="font-medium text-slate-900 dark:text-slate-100">Name</span>
            <PeopleControlInput
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="e.g. Special Allowance"
            />
          </label>
          <label className="block space-y-1 text-sm">
            <span className="font-medium text-slate-900 dark:text-slate-100">Component type</span>
            <PeopleControlInput
              value={form.componentType}
              onChange={(e) => setForm((f) => ({ ...f, componentType: e.target.value }))}
              placeholder="e.g. Custom Allowance"
            />
          </label>
          <label className="block space-y-1 text-sm">
            <span className="font-medium text-slate-900 dark:text-slate-100">Calculation type</span>
            <select
              value={form.calculationType}
              onChange={(e) => setForm((f) => ({ ...f, calculationType: e.target.value as CalculationType }))}
              className={selectClass}
            >
              {Object.entries(CALCULATION_LABELS).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </label>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <label className="flex items-center gap-2">
              {/* eslint-disable-next-line no-restricted-syntax -- boolean toggle, not a text field */}
              <input
                type="checkbox"
                checked={form.considerForEpf}
                onChange={(e) => setForm((f) => ({ ...f, considerForEpf: e.target.checked }))}
              />
              Consider for EPF
            </label>
            <label className="flex items-center gap-2">
              {/* eslint-disable-next-line no-restricted-syntax -- boolean toggle, not a text field */}
              <input
                type="checkbox"
                checked={form.considerForEsi}
                onChange={(e) => setForm((f) => ({ ...f, considerForEsi: e.target.checked }))}
              />
              Consider for ESI
            </label>
            <label className="flex items-center gap-2">
              {/* eslint-disable-next-line no-restricted-syntax -- boolean toggle, not a text field */}
              <input
                type="checkbox"
                checked={form.includeInCtc}
                onChange={(e) => setForm((f) => ({ ...f, includeInCtc: e.target.checked }))}
              />
              Include in CTC
            </label>
            <label className="flex items-center gap-2">
              {/* eslint-disable-next-line no-restricted-syntax -- boolean toggle, not a text field */}
              <input
                type="checkbox"
                checked={form.taxable}
                onChange={(e) => setForm((f) => ({ ...f, taxable: e.target.checked }))}
              />
              Taxable
            </label>
            {activeCategory === "REIMBURSEMENT" ? (
              <label className="flex items-center gap-2">
                {/* eslint-disable-next-line no-restricted-syntax -- boolean toggle, not a text field */}
                <input
                  type="checkbox"
                  checked={form.fbpEligible}
                  onChange={(e) => setForm((f) => ({ ...f, fbpEligible: e.target.checked }))}
                />
                FBP component
              </label>
            ) : null}
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondary}>
              Cancel
            </button>
            <button type="button" onClick={() => void handleCreate()} disabled={isSubmitting || !form.name.trim()} className={btnPrimary}>
              {isSubmitting ? "Saving…" : "Save"}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
