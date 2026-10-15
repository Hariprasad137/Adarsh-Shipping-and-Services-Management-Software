"use client";

import type { ReactNode } from "react";
import { useMemo, useState } from "react";
import { FileSpreadsheet, IndianRupee, TrendingUp } from "lucide-react";
import { DemoFillButton } from "@/components/forms/development/demo-fill-button";
import { Input } from "@/components/ui/input";
import { useNotifications } from "@/modules/notifications/components/notification-provider";
import { getSalaryDemoValues } from "@/lib/demo-fill";
import {
  cityLabel,
  computeSalary,
  formatINR,
  type City,
  type InsuranceCoverage,
  type PFType,
  type SalaryInputs,
  type TaxRegime,
} from "@/modules/hrms/salary-structure";

type Employee = { id: string; name: string; designation: string | null };

const CITIES: Array<{ value: City; label: string }> = [
  { value: "CHENNAI", label: "Chennai" },
  { value: "MUMBAI", label: "Mumbai" },
  { value: "DELHI", label: "Delhi" },
  { value: "KOLKATA", label: "Kolkata" },
  { value: "MUNDRA", label: "Mundra" },
];

const INSURANCE_OPTIONS: Array<{ value: InsuranceCoverage; label: string }> = [
  { value: "NIL", label: "Nil" },
  { value: "SELF", label: "Self Only" },
  { value: "SELF_SPOUSE", label: "Self + Spouse" },
  { value: "FAMILY", label: "Family" },
  { value: "FAMILY_PARENTS", label: "Family + Parents" },
];

const TAX_OPTIONS: Array<{ value: TaxRegime; label: string }> = [
  { value: "NEW", label: "New" },
  { value: "OLD", label: "Old" },
];

const PF_OPTIONS: Array<{ value: PFType; label: string }> = [
  { value: "CAPPED", label: "Capped" },
  { value: "UNCAPPED", label: "Uncapped" },
];

const cardClass =
  "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs";
const selectClass =
  "h-10 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-(--frappe-primary-soft-border)";

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(
    value,
  );
}

function Row({
  label,
  monthly,
  annual,
  note,
  highlight,
}: {
  label: string;
  monthly: number;
  annual: number;
  note?: string;
  highlight?: boolean;
}) {
  return (
    <tr className={highlight ? "bg-slate-50 dark:bg-slate-800/40 font-semibold" : ""}>
      <td className="px-4 py-3 text-sm text-slate-800 dark:text-slate-100">
        {label}
        {note ? (
          <span className="ml-1.5 text-xs text-slate-500 dark:text-slate-400">({note})</span>
        ) : null}
      </td>
      <td className="px-4 py-3 text-right text-sm text-slate-800 dark:text-slate-100">
        ₹{formatNumber(monthly)}
      </td>
      <td className="px-4 py-3 text-right text-sm text-slate-800 dark:text-slate-100">
        ₹{formatNumber(annual)}
      </td>
    </tr>
  );
}

function SummaryCard({
  label,
  value,
  annual,
  tone,
}: {
  label: string;
  value: number;
  annual: number;
  tone: string;
}) {
  return (
    <div className={`${cardClass} p-5`}>
      <p className={`text-xs font-medium ${tone}`}>{label}</p>
      <p className="mt-1 text-3xl font-semibold tracking-tight text-slate-800 dark:text-slate-100">
        ₹{formatNumber(value)}
      </p>
      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
        ₹{formatNumber(annual)} / yr
      </p>
    </div>
  );
}

function ComparisonRow({
  label,
  before,
  after,
}: {
  label: string;
  before: number;
  after: number;
}) {
  const delta = after - before;
  const deltaTone =
    delta > 0
      ? "text-emerald-600 dark:text-emerald-400"
      : delta < 0
        ? "text-rose-600 dark:text-rose-400"
        : "text-slate-500 dark:text-slate-400";
  const deltaLabel =
    delta === 0 ? "No change" : `${delta > 0 ? "+" : ""}₹${formatNumber(delta)}/mo`;

  return (
    <div className="flex items-center justify-between gap-3 py-2.5 border-b border-slate-100 dark:border-slate-800 last:border-b-0">
      <span className="text-sm text-slate-600 dark:text-slate-300">{label}</span>
      <div className="flex items-center gap-2 text-sm">
        <span className="text-slate-400 dark:text-slate-500 line-through">
          ₹{formatNumber(before)}
        </span>
        <span className="text-slate-400 dark:text-slate-500">→</span>
        <span className="font-semibold text-slate-800 dark:text-slate-100">
          ₹{formatNumber(after)}
        </span>
        <span className={`text-xs font-medium ${deltaTone}`}>({deltaLabel})</span>
      </div>
    </div>
  );
}

function TableCard({
  icon,
  title,
  rows,
}: {
  icon: ReactNode;
  title: string;
  rows: Array<{
    label: string;
    monthly: number;
    annual: number;
    note?: string;
    highlight?: boolean;
  }>;
}) {
  return (
    <div className={`${cardClass} overflow-hidden`}>
      <div className="border-b border-slate-200/90 dark:border-slate-800 px-5 py-4">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-100">
          {icon}
          {title}
        </h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50/70 dark:bg-slate-800/40">
            <tr>
              <th className="px-4 py-3 text-left text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Component
              </th>
              <th className="px-4 py-3 text-right text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Monthly
              </th>
              <th className="px-4 py-3 text-right text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Annual
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {rows.map((row) => (
              <Row key={row.label} {...row} />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function SalaryStructureClient({
  employees,
}: {
  employees: Employee[];
}) {
  const { success, error } = useNotifications();

  const [selectedEmployeeId, setSelectedEmployeeId] = useState("");
  const [employeeName, setEmployeeName] = useState("");
  const [employeeRole, setEmployeeRole] = useState("");
  const [dateOfJoining, setDateOfJoining] = useState("");
  const [inputs, setInputs] = useState<SalaryInputs>({
    annualCTC: 0,
    pfType: "CAPPED",
    city: "CHENNAI",
    monthlyIncentive: 0,
    insurance: "NIL",
    taxRegime: "NEW",
  });
  const [confirmed, setConfirmed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loadingExisting, setLoadingExisting] = useState(false);
  const [beforeInputs, setBeforeInputs] = useState<SalaryInputs | null>(null);
  const [recordStatus, setRecordStatus] = useState<"none" | "legacy" | "full">("none");

  const breakup = useMemo(() => computeSalary(inputs), [inputs]);
  const beforeBreakup = useMemo(
    () => (beforeInputs ? computeSalary(beforeInputs) : null),
    [beforeInputs],
  );
  const hasChanges =
    beforeInputs !== null &&
    JSON.stringify(beforeInputs) !== JSON.stringify(inputs);

  const selectedEmployee =
    employees.find((employee) => employee.id === selectedEmployeeId) ?? null;

  function set<K extends keyof SalaryInputs>(key: K, value: SalaryInputs[K]) {
    setInputs((current) => ({ ...current, [key]: value }));
    setConfirmed(false);
  }

  async function loadExistingSalary(employeeId: string) {
    setLoadingExisting(true);
    try {
      const res = await fetch(`/api/hrms/employees/${employeeId}/salary-structure`);
      if (!res.ok) {
        setBeforeInputs(null);
        setRecordStatus("none");
        return;
      }
      const data = (await res.json().catch(() => null)) as {
        annualCTC: number | null;
        joinDate: string | null;
        inputs: SalaryInputs | null;
      } | null;

      if (data?.inputs) {
        // Full record: every input field was captured at save time.
        setInputs(data.inputs);
        setBeforeInputs(data.inputs);
        setRecordStatus("full");
      } else if (data && data.annualCTC) {
        // Legacy record: saved before input fields were persisted, so only
        // the CTC is known. Prefill what we have; no before/after baseline
        // since the other fields were never captured.
        setInputs((current) => ({ ...current, annualCTC: data.annualCTC! }));
        setBeforeInputs(null);
        setRecordStatus("legacy");
      } else {
        setBeforeInputs(null);
        setRecordStatus("none");
      }
      if (data?.joinDate) setDateOfJoining(data.joinDate);
      setConfirmed(false);
    } finally {
      setLoadingExisting(false);
    }
  }

  async function updateEmployee() {
    if (!selectedEmployeeId) return;

    setSaving(true);
    const res = await fetch(
      `/api/hrms/employees/${selectedEmployeeId}/salary-structure`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          annualCTC: breakup.annualCTC,
          monthlyGross: breakup.monthlyGross,
          inputs,
          dateOfJoining: dateOfJoining || undefined,
          breakup: {
            monthlyCTC: breakup.monthlyCTC,
            basic: breakup.basic,
            hra: breakup.hra,
            specialAllowance: breakup.specialAllowance,
            employerPF: breakup.employerPF,
            employeePF: breakup.employeePF,
            travelAllowance: breakup.travelAllowance,
            gratuity: breakup.gratuity,
            esiEmployer: breakup.esiEmployer,
            esi: breakup.esi,
            professionalTax: breakup.professionalTax,
            insurancePremium: breakup.insurancePremium,
            tax: breakup.tax,
            inHand: breakup.inHand,
            finalTakeHome: breakup.finalTakeHome,
          },
        }),
      },
    );
    setSaving(false);

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      error(data.error ?? "Update failed");
      return;
    }

    setConfirmed(true);
    setBeforeInputs(inputs);
    setRecordStatus("full");
    success(`Salary updated for ${selectedEmployee?.name ?? "employee"}`);
  }

  function handlePrint() {
    window.print();
  }

  function fillDemoData() {
    const demo = getSalaryDemoValues(employees);
    setSelectedEmployeeId(demo.selectedEmployeeId);
    setInputs({
      ...demo.inputs,
      insurance: demo.inputs.insurance ?? "NIL",
    });
    setBeforeInputs(null);
    setRecordStatus("none");
    setConfirmed(false);
  }

  const detailedRows = [
    {
      label: "Monthly CTC",
      monthly: breakup.monthlyCTC,
      annual: breakup.monthlyCTC * 12,
      note: "CTC / 12",
    },
    {
      label: "Basic (50%)",
      monthly: breakup.basic,
      annual: breakup.basic * 12,
      note: "50% of monthly CTC",
    },
    {
      label: "HRA",
      monthly: breakup.hra,
      annual: breakup.hra * 12,
      note: `${inputs.city === "CHENNAI" ? "50%" : "40%"} of basic`,
    },
    {
      label: "Employer PF",
      monthly: breakup.employerPF,
      annual: breakup.employerPF * 12,
      note: inputs.pfType === "CAPPED" ? "min(12%, ₹1800)" : "12% of basic",
    },
    {
      label: "travelAllowance",
      monthly: breakup.travelAllowance,
      annual: breakup.travelAllowance * 12,
      note: "15% of basic",
    },
    {
      label: "Special Allowance",
      monthly: breakup.specialAllowance,
      annual: breakup.specialAllowance * 12,
      note: "Balancing",
    },
    {
      label: "Gross Earnings",
      monthly: breakup.gross,
      annual: breakup.annualGross,
      highlight: true,
    },
    {
      label: "Employee PF (deduction)",
      monthly: -breakup.employeePF,
      annual: -(breakup.employeePF * 12),
    },
    {
      label: "ESI Employer",
      monthly: breakup.esiEmployer,
      annual: breakup.esiEmployer * 12,
      note: breakup.gross <= 21000 ? "3.25% of gross" : "N/A (gross > 21k)",
    },
    {
      label: "ESI Employee (deduction)",
      monthly: -breakup.esi,
      annual: -(breakup.esi * 12),
    },
    {
      label: "Professional Tax (deduction)",
      monthly: -breakup.professionalTax,
      annual: -(breakup.professionalTax * 12),
      note: cityLabel(inputs.city),
    },
    {
      label: "Insurance",
      monthly: breakup.insurancePremium,
      annual: breakup.insurancePremium * 12,
      note: inputs.insurance === "NIL" ? "Nil" : "Benefit cover",
    },
    {
      label: "In-Hand Salary",
      monthly: breakup.inHand,
      annual: breakup.annualInHand,
      highlight: true,
    },
    {
      label: "Income Tax (deduction)",
      monthly: -breakup.tax,
      annual: -(breakup.tax * 12),
      note: `${inputs.taxRegime === "NEW" ? "New" : "Old"} regime`,
    },
    {
      label: "Monthly Incentive",
      monthly: inputs.monthlyIncentive,
      annual: inputs.monthlyIncentive * 12,
    },
    {
      label: "Final Take Home",
      monthly: breakup.finalTakeHome,
      annual: breakup.annualFinalTakeHome,
      highlight: true,
    },
  ];

  const offerRows = [
    { label: "Basic", monthly: breakup.basic, annual: breakup.basic * 12 },
    { label: "HRA", monthly: breakup.hra, annual: breakup.hra * 12 },
    {
      label: "Special Allowance",
      monthly: breakup.specialAllowance,
      annual: breakup.specialAllowance * 12,
    },
    {
      label: "Employer PF",
      monthly: breakup.employerPF,
      annual: breakup.employerPF * 12,
    },
    {
      label: "travelAllowance",
      monthly: breakup.travelAllowance,
      annual: breakup.travelAllowance * 12,
    },
    {
      label: "Insurance",
      monthly: breakup.insurancePremium,
      annual: breakup.insurancePremium * 12,
    },
    {
      label: "Total CTC",
      monthly: breakup.monthlyCTC,
      annual: breakup.annualCTC,
      highlight: true,
    },
    {
      label: "CTC + Benefits",
      monthly: breakup.monthlyCTC + breakup.insurancePremium,
      annual: breakup.annualCTC + breakup.insurancePremium * 12,
      highlight: true,
    },
  ];

  const insuranceBadge =
    breakup.gross > 21000
      ? `Insurance applicable (gross > ₹21,000) · ${INSURANCE_OPTIONS.find((option) => option.value === inputs.insurance)?.label ?? "Nil"}`
      : "ESI applicable (gross ≤ ₹21,000)";

  const taxNote =
    inputs.taxRegime === "NEW" && breakup.tax === 0
      ? "No income tax (rebate applies under new regime)"
      : `Tax regime: ${inputs.taxRegime === "NEW" ? "New" : "Old"}`;

  return (
    <div className="space-y-4">
      <div className={cardClass}>
        <div className="border-b border-slate-200/90 dark:border-slate-800 px-5 py-4 flex flex-wrap items-center justify-between gap-3">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-100">
            <FileSpreadsheet className="size-4 text-(--frappe-primary)" />
            Salary Inputs
          </h3>
          <DemoFillButton disabled={saving} onClick={fillDemoData} />
        </div>
        <div className="p-5 space-y-5">
          {employees.length > 0 ? (
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Employee (optional)
              </label>
              <select
                aria-label="Employee"
                className={selectClass}
                value={selectedEmployeeId}
                disabled={loadingExisting}
                onChange={(event) => {
                  const nextEmployeeId = event.target.value;
                  const nextEmployee =
                    employees.find(
                      (employee) => employee.id === nextEmployeeId,
                    ) ?? null;
                  setSelectedEmployeeId(nextEmployeeId);
                  if (nextEmployee) {
                    setEmployeeName(nextEmployee.name);
                    setEmployeeRole(nextEmployee.designation ?? "");
                    void loadExistingSalary(nextEmployeeId);
                  } else {
                    setBeforeInputs(null);
                    setRecordStatus("none");
                  }
                  setConfirmed(false);
                }}
              >
                <option value="">No employee selected</option>
                {employees.map((employee) => (
                  <option key={employee.id} value={employee.id}>
                    {employee.name}
                    {employee.designation ? ` - ${employee.designation}` : ""}
                  </option>
                ))}
              </select>
              {loadingExisting ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Loading existing salary record…
                </p>
              ) : recordStatus === "full" ? (
                <p className="text-xs text-emerald-600 dark:text-emerald-400">
                  Existing salary record loaded for this employee.
                </p>
              ) : recordStatus === "legacy" ? (
                <p className="text-xs text-amber-600 dark:text-amber-400">
                  CTC loaded from an older record — other fields were not saved then, so fill them in to update.
                </p>
              ) : selectedEmployeeId ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  No salary record on file yet for this employee.
                </p>
              ) : null}
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Employee Name
              </label>
              <Input
                value={employeeName}
                onChange={(event) => setEmployeeName(event.target.value)}
                placeholder="Full name"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Role / Designation
              </label>
              <Input
                value={employeeRole}
                onChange={(event) => setEmployeeRole(event.target.value)}
                placeholder="e.g. Manager"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Date of Joining
              </label>
              <Input
                type="date"
                value={dateOfJoining}
                onChange={(event) => setDateOfJoining(event.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 border-t border-slate-200/90 dark:border-slate-800 pt-5 md:grid-cols-3">
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Annual CTC (₹)
              </label>
              <Input
                type="number"
                min={0}
                step={1000}
                value={inputs.annualCTC === 0 ? "" : inputs.annualCTC}
                onChange={(event) =>
                  set("annualCTC", Number(event.target.value) || 0)
                }
                placeholder="0"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                PF Type
              </label>
              <select
                aria-label="PF Type"
                className={selectClass}
                value={inputs.pfType}
                onChange={(event) => set("pfType", event.target.value as PFType)}
              >
                {PF_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300">City</label>
              <select
                aria-label="City"
                className={selectClass}
                value={inputs.city}
                onChange={(event) => set("city", event.target.value as City)}
              >
                {CITIES.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Monthly Incentive (₹)
              </label>
              <Input
                type="number"
                min={0}
                value={
                  inputs.monthlyIncentive === 0 ? "" : inputs.monthlyIncentive
                }
                onChange={(event) =>
                  set("monthlyIncentive", Number(event.target.value) || 0)
                }
                placeholder="0"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Insurance Coverage
              </label>
              <select
                aria-label="Insurance Coverage"
                className={selectClass}
                value={inputs.insurance}
                onChange={(event) =>
                  set("insurance", event.target.value as InsuranceCoverage)
                }
              >
                {INSURANCE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Tax Regime
              </label>
              <select
                aria-label="Tax Regime"
                className={selectClass}
                value={inputs.taxRegime}
                onChange={(event) => set("taxRegime", event.target.value as TaxRegime)}
              >
                {TAX_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      {hasChanges && beforeBreakup ? (
        <div className={`${cardClass} print:hidden overflow-hidden`}>
          <div className="border-b border-slate-200/90 dark:border-slate-800 px-5 py-4">
            <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
              Change preview — before vs after
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Comparing the saved salary record against the unsaved edits above.
            </p>
          </div>
          <div className="px-5 py-1">
            <ComparisonRow
              label="Monthly CTC"
              before={beforeBreakup.monthlyCTC}
              after={breakup.monthlyCTC}
            />
            <ComparisonRow
              label="Gross Monthly"
              before={beforeBreakup.gross}
              after={breakup.gross}
            />
            <ComparisonRow
              label="In-Hand Monthly"
              before={beforeBreakup.inHand}
              after={breakup.inHand}
            />
            <ComparisonRow
              label="Final Take Home"
              before={beforeBreakup.finalTakeHome}
              after={breakup.finalTakeHome}
            />
          </div>
        </div>
      ) : null}

      <div id="salary-print-area" className="space-y-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
          <SummaryCard
            label="Monthly CTC"
            value={breakup.monthlyCTC}
            annual={breakup.monthlyCTC * 12}
            tone="text-(--frappe-primary)"
          />
          <SummaryCard
            label="Gross Monthly"
            value={breakup.gross}
            annual={breakup.annualGross}
            tone="text-(--frappe-primary-strong)"
          />
          <SummaryCard
            label="In-Hand Monthly"
            value={breakup.inHand}
            annual={breakup.annualInHand}
            tone="text-emerald-600 dark:text-emerald-400"
          />
          <SummaryCard
            label="Final Take Home"
            value={breakup.finalTakeHome}
            annual={breakup.annualFinalTakeHome}
            tone="text-sky-600 dark:text-sky-400"
          />
        </div>

        <div className="flex flex-wrap gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-3 py-1">
            {insuranceBadge}
          </span>
          <span className="rounded-full bg-emerald-50 dark:bg-emerald-950/40 px-3 py-1 text-emerald-700 dark:text-emerald-400">
            {taxNote}
          </span>
          <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-3 py-1">
            PT: {cityLabel(inputs.city)} · ₹
            {formatNumber(breakup.professionalTax)}/mo
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(340px,0.98fr)]">
          <TableCard
            icon={<TrendingUp className="size-4" />}
            title="Detailed Breakdown"
            rows={detailedRows}
          />

          <div className="space-y-4">
            <TableCard
              icon={<IndianRupee className="size-4" />}
              title="Offer Letter Structure"
              rows={offerRows}
            />

            <div className={cardClass}>
              <div className="border-b border-slate-200/90 dark:border-slate-800 px-5 py-4">
                <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">Salary Notes</h3>
              </div>
              <div className="p-5 space-y-3 text-sm text-slate-500 dark:text-slate-400">
                {employeeName ? (
                  <p>
                    <span className="font-medium text-slate-800 dark:text-slate-100">
                      Employee:
                    </span>{" "}
                    {employeeName}
                  </p>
                ) : null}
                {employeeRole ? (
                  <p>
                    <span className="font-medium text-slate-800 dark:text-slate-100">Role:</span>{" "}
                    {employeeRole}
                  </p>
                ) : null}
                {dateOfJoining ? (
                  <p>
                    <span className="font-medium text-slate-800 dark:text-slate-100">DOJ:</span>{" "}
                    {new Date(dateOfJoining).toLocaleDateString("en-IN", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })}
                  </p>
                ) : null}
                <div className="border-t border-slate-200/90 dark:border-slate-800 pt-3 text-xs leading-6">
                  <p>• Basic is 50% of CTC.</p>
                  <p>
                    • HRA based on city ({cityLabel(inputs.city)}) —{" "}
                    {inputs.city === "CHENNAI" ? "50%" : "40%"} of basic.
                  </p>
                  <p>
                    • PF applied as per{" "}
                    {inputs.pfType === "CAPPED" ? "Capped" : "Uncapped"} method.
                  </p>
                  <p>• travelAllowance included as long-term benefit.</p>
                  <p>
                    •{" "}
                    {inputs.insurance === "NIL"
                      ? "Covered under insurance (Nil)."
                      : `Insurance cover selected: ${INSURANCE_OPTIONS.find((option) => option.value === inputs.insurance)?.label}.`}
                  </p>
                  <p>
                    • PT applied based on location — ₹
                    {formatNumber(breakup.professionalTax)}/month.
                  </p>
                  <p>
                    •{" "}
                    {breakup.tax > 0
                      ? `Income tax applied as per ${inputs.taxRegime === "NEW" ? "new" : "old"} regime.`
                      : "No income tax applicable under new regime."}
                  </p>
                </div>
              </div>
            </div>

            <div className={`${cardClass} print:hidden`}>
              <div className="p-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-slate-800 dark:text-slate-100">Actions</p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Save gross salary for AMS hike calculations or export the
                    page as PDF.
                  </p>
                  {confirmed ? (
                    <p className="mt-1 text-xs text-emerald-600 dark:text-emerald-400">
                      Saved — monthly gross: {formatINR(breakup.monthlyGross)}
                    </p>
                  ) : null}
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={handlePrint}
                    className="py-2.5 px-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-sm rounded-xl transition-all"
                  >
                    Print / PDF
                  </button>
                  {selectedEmployeeId ? (
                    <button
                      onClick={updateEmployee}
                      disabled={saving || confirmed}
                      className="py-2.5 px-4 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-sm rounded-xl shadow-lg shadow-primary/25 transition-all active:scale-[0.99] disabled:opacity-60"
                    >
                      {saving
                        ? "Saving..."
                        : confirmed
                          ? "Updated"
                          : "Update Employee Salary"}
                    </button>
                  ) : null}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @media print {
          body > * { display: none !important; }
          #salary-print-area { display: block !important; position: absolute; inset: 0; }
        }
      `}</style>
    </div>
  );
}
