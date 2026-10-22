"use client";

import Link from "next/link";
import {
  ChevronDown,
  Download,
  FileSpreadsheet,
  IdCard,
  MailCheck,
  Plus,
  SlidersHorizontal,
  UserRoundPlus,
  X,
} from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";
import { toast } from "@/modules/notifications/client";

type Branch = {
  id: string;
  name: string;
};

type Department = {
  id: string;
  name: string;
};

type Role = {
  id: string;
  name: string;
};

type DirectoryFilterDraft = {
  active: string;
  branchId: string;
  departmentId: string;
  employeeStatus: string;
  onboardingStatus: string;
  roleId: string;
  search: string;
};

type ExportFormat = "xls" | "xlsx" | "csv" | "tsv";

type BasicEmployeeForm = {
  employeeNumber: string;
  firstName: string;
  lastName: string;
  email: string;
};

const EMPTY_BASIC_EMPLOYEE: BasicEmployeeForm = {
  employeeNumber: "",
  firstName: "",
  lastName: "",
  email: "",
};

const EXPORT_FORMATS: { value: ExportFormat; label: string }[] = [
  { value: "xls", label: "XLS" },
  { value: "xlsx", label: "XLSX" },
  { value: "csv", label: "CSV" },
  { value: "tsv", label: "TSV" },
];

const SELECT_CLASS =
  "text-xs bg-slate-50 dark:bg-slate-800 hover:bg-white dark:hover:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg py-1.5 px-3 text-slate-700 dark:text-slate-300 font-medium focus:ring-2 focus:ring-(--frappe-primary-soft-border) focus:border-(--frappe-primary) transition-colors";
// Toolbar selects (unlike the w-full modal selects below) size to their longest
// option natively; a generated role label can run very long and blow out the
// mobile filter row, so cap and let the browser truncate.
const TOOLBAR_SELECT_CLASS = `max-w-48 ${SELECT_CLASS}`;

function buildUrl(pathname: string, params: URLSearchParams) {
  const query = params.toString();
  return query ? `${pathname}?${query}` : pathname;
}

function currentFilterDraft(
  sp: ReturnType<typeof useSearchParams>,
): DirectoryFilterDraft {
  return {
    search: sp.get("search") ?? "",
    branchId: sp.get("branchId") ?? "",
    departmentId: sp.get("departmentId") ?? "",
    employeeStatus: sp.get("employeeStatus") ?? "",
    onboardingStatus: sp.get("onboardingStatus") ?? "",
    roleId: sp.get("roleId") ?? "",
    active: sp.get("active") ?? "all",
  };
}

function advancedFilterCount(draft: DirectoryFilterDraft) {
  let count = 0;
  if (draft.employeeStatus) count += 1;
  if (draft.onboardingStatus) count += 1;
  return count;
}

export function EmployeeDirectoryActions({
  canCreateEmployee,
  org,
  roles,
  totalCount,
}: {
  canCreateEmployee: boolean;
  org: {
    branches: Branch[];
    departments: Department[];
  } | null;
  roles: Role[];
  totalCount: number;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();

  const [, startTransition] = useTransition();
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [exportFormat, setExportFormat] = useState<ExportFormat>("xlsx");
  const [exporting, setExporting] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [quickAddForm, setQuickAddForm] = useState<BasicEmployeeForm>(
    EMPTY_BASIC_EMPLOYEE,
  );
  const [lastEmployeeNumber, setLastEmployeeNumber] = useState<number | null>(
    null,
  );
  const [generatingEmployeeNumber, setGeneratingEmployeeNumber] =
    useState(false);
  const [creatingEmployee, setCreatingEmployee] = useState(false);

  const currentDraft = useMemo(() => currentFilterDraft(sp), [sp]);
  const [draft, setDraft] = useState<DirectoryFilterDraft>(currentDraft);

  useEffect(() => {
    setDraft(currentDraft);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sp]);

  const advancedCount = advancedFilterCount(currentDraft);

  function updateDraft<K extends keyof DirectoryFilterDraft>(
    key: K,
    value: DirectoryFilterDraft[K],
  ) {
    const next = { ...draft, [key]: value };
    setDraft(next);
    pushFilters(next);
  }

  function pushFilters(next: DirectoryFilterDraft) {
    const params = new URLSearchParams(sp.toString());

    if (next.search.trim()) params.set("search", next.search.trim());
    else params.delete("search");

    if (next.branchId) params.set("branchId", next.branchId);
    else params.delete("branchId");

    if (next.departmentId) params.set("departmentId", next.departmentId);
    else params.delete("departmentId");

    if (next.roleId) params.set("roleId", next.roleId);
    else params.delete("roleId");

    if (next.employeeStatus) params.set("employeeStatus", next.employeeStatus);
    else params.delete("employeeStatus");

    if (next.onboardingStatus) params.set("onboardingStatus", next.onboardingStatus);
    else params.delete("onboardingStatus");

    if (next.active !== "all") params.set("active", next.active);
    else params.delete("active");

    startTransition(() => {
      router.push(buildUrl(pathname, params));
    });
  }

  function clearFilters() {
    const cleared: DirectoryFilterDraft = {
      search: "",
      branchId: "",
      departmentId: "",
      employeeStatus: "",
      onboardingStatus: "",
      roleId: "",
      active: "all",
    };
    setDraft(cleared);
    startTransition(() => {
      router.push(pathname);
    });
  }

  async function exportEmployees() {
    setExporting(true);

    try {
      const params = new URLSearchParams(sp.toString());
      params.set("format", exportFormat);

      const response = await fetch(
        `/api/hrms/employees/export?${params.toString()}`,
      );
      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as
          | { error?: { message?: string } | string }
          | null;
        const message =
          typeof payload?.error === "string"
            ? payload.error
            : payload?.error?.message;
        throw new Error(message || "Unable to export employee profiles");
      }

      const blob = await response.blob();
      const disposition = response.headers.get("content-disposition") ?? "";
      const filename =
        disposition.match(/filename="([^"]+)"/)?.[1] ??
        `employee-profiles.${exportFormat}`;
      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = objectUrl;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(objectUrl);

      toast.success("Employee profile export downloaded");
      setExportOpen(false);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to export employee profiles",
      );
    } finally {
      setExporting(false);
    }
  }

  function setQuickAddField<K extends keyof BasicEmployeeForm>(
    key: K,
    value: BasicEmployeeForm[K],
  ) {
    setQuickAddForm((current) => ({ ...current, [key]: value }));
  }

  async function generateEmployeeNumber() {
    setGeneratingEmployeeNumber(true);
    try {
      const response = await fetch("/api/hrms/invitations/basic", {
        cache: "no-store",
      });
      const payload = (await response.json().catch(() => null)) as
        | {
            data?: {
              lastEmployeeNumber: number | null;
              nextEmployeeNumber: number;
            };
            error?: string | { message?: string };
          }
        | null;
      if (!response.ok || !payload?.data) {
        const message =
          typeof payload?.error === "string"
            ? payload.error
            : payload?.error?.message;
        throw new Error(message || "Unable to generate an employee ID");
      }

      setLastEmployeeNumber(payload.data.lastEmployeeNumber);
      setQuickAddField(
        "employeeNumber",
        String(payload.data.nextEmployeeNumber),
      );
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to generate an employee ID",
      );
    } finally {
      setGeneratingEmployeeNumber(false);
    }
  }

  function openQuickAdd() {
    setQuickAddForm(EMPTY_BASIC_EMPLOYEE);
    setLastEmployeeNumber(null);
    setQuickAddOpen(true);
    void generateEmployeeNumber();
  }

  function closeQuickAdd() {
    if (creatingEmployee) return;
    setQuickAddOpen(false);
    setQuickAddForm(EMPTY_BASIC_EMPLOYEE);
  }

  async function createBasicEmployee(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const employeeNumber = Number(quickAddForm.employeeNumber);
    if (!Number.isInteger(employeeNumber) || employeeNumber <= 0) {
      toast.error("Enter a valid positive employee ID.");
      return;
    }

    setCreatingEmployee(true);
    try {
      const response = await fetch("/api/hrms/invitations/basic", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          employeeNumber,
          firstName: quickAddForm.firstName,
          lastName: quickAddForm.lastName,
          email: quickAddForm.email,
        }),
      });
      const payload = (await response.json().catch(() => null)) as
        | {
            data?: {
              user: { id: string };
              invitation: { deliveryStatus: string };
            };
            error?: string | { message?: string };
          }
        | null;
      if (!response.ok || !payload?.data?.user.id) {
        const message =
          typeof payload?.error === "string"
            ? payload.error
            : payload?.error?.message;
        throw new Error(message || "Unable to add the employee");
      }

      if (payload.data.invitation.deliveryStatus === "FAILED") {
        toast.warning(
          "Employee added, but email delivery failed. The invitation can be resent from the employee profile.",
        );
      } else {
        toast.success("Employee added and invitation sent.");
      }
      setQuickAddOpen(false);
      setQuickAddForm(EMPTY_BASIC_EMPLOYEE);
      router.push(`/hrms/employees/${payload.data.user.id}`);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to add the employee",
      );
    } finally {
      setCreatingEmployee(false);
    }
  }

  return (
    <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-4 space-y-3.5 w-full">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Filter employee directory
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Review employee records, access states, and onboarding progress.
          </p>
        </div>
        <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-(--frappe-primary-soft) text-(--frappe-primary-strong) border border-(--frappe-primary-soft-border) self-start lg:self-auto">
          {totalCount} visible
        </span>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <div className="relative w-64 md:w-72">
            <input
              value={draft.search}
              onChange={(event) => {
                const value = event.target.value;
                setDraft((current) => ({ ...current, search: value }));
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  updateDraft("search", draft.search);
                }
              }}
              onBlur={() => updateDraft("search", draft.search)}
              placeholder="Search by name, ID, role, or email..."
              className="w-full pl-8 pr-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs text-slate-800 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-(--frappe-primary-soft-border) focus:border-(--frappe-primary) transition-colors"
            />
            <div className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none text-slate-400">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} />
              </svg>
            </div>
          </div>

          <select
            value={draft.departmentId}
            onChange={(event) => updateDraft("departmentId", event.target.value)}
            className={TOOLBAR_SELECT_CLASS}
          >
            <option value="">Department: All</option>
            {org?.departments.map((department) => (
              <option key={department.id} value={department.id}>
                {department.name}
              </option>
            ))}
          </select>

          <select
            value={draft.roleId}
            onChange={(event) => updateDraft("roleId", event.target.value)}
            className={TOOLBAR_SELECT_CLASS}
          >
            <option value="">Role: All Roles</option>
            {roles.map((role) => (
              <option key={role.id} value={role.id}>
                {role.name}
              </option>
            ))}
          </select>

          <select
            value={draft.branchId}
            onChange={(event) => updateDraft("branchId", event.target.value)}
            className={TOOLBAR_SELECT_CLASS}
          >
            <option value="">Location: All</option>
            {org?.branches.map((branch) => (
              <option key={branch.id} value={branch.id}>
                {branch.name}
              </option>
            ))}
          </select>

          <select
            value={draft.active}
            onChange={(event) => updateDraft("active", event.target.value)}
            className={TOOLBAR_SELECT_CLASS}
          >
            <option value="all">Status: All</option>
            <option value="true">Login enabled</option>
            <option value="false">Login disabled</option>
            <option value="invited">Invited</option>
          </select>

          <button
            type="button"
            onClick={() => setShowAdvanced((current) => !current)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-300 transition"
          >
            <SlidersHorizontal size={14} className="text-slate-500" aria-hidden="true" />
            More filters
            {advancedCount > 0 ? (
              <span className="w-4 h-4 rounded-full bg-(--frappe-primary) text-white text-[10px] flex items-center justify-center font-bold">
                {advancedCount}
              </span>
            ) : null}
            <ChevronDown size={13} className={`transition-transform ${showAdvanced ? "rotate-180" : ""}`} aria-hidden="true" />
          </button>

          {advancedCount > 0 || draft.search || draft.active !== "all" || draft.branchId || draft.departmentId || draft.roleId ? (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition"
            >
              <X size={13} aria-hidden="true" />
              Clear
            </button>
          ) : null}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setExportOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 rounded-lg text-xs font-semibold transition shadow-xs"
          >
            <Download size={14} className="text-slate-500" aria-hidden="true" />
            Export
          </button>

          {canCreateEmployee ? (
            <>
              <button
                type="button"
                onClick={openQuickAdd}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-(--frappe-primary) hover:bg-(--frappe-primary-hover) text-white rounded-lg text-xs font-semibold transition shadow-sm"
              >
                <UserRoundPlus size={14} aria-hidden="true" />
                Add Employee
              </button>

              <Link
                href="/hrms/employees/new"
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 rounded-lg text-xs font-semibold transition shadow-xs"
              >
                <Plus size={14} aria-hidden="true" />
                Full Onboarding
              </Link>
            </>
          ) : null}
        </div>
      </div>

      {showAdvanced ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
          <div className="space-y-1.5">
            <label className="block text-[10px] font-bold tracking-wider uppercase text-slate-500 dark:text-slate-400">
              Employee status
            </label>
            <select
              value={draft.employeeStatus}
              onChange={(event) => updateDraft("employeeStatus", event.target.value)}
              className={`w-full ${SELECT_CLASS}`}
            >
              <option value="">All employee statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="EXITED">Exited</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="block text-[10px] font-bold tracking-wider uppercase text-slate-500 dark:text-slate-400">
              Onboarding status
            </label>
            <select
              value={draft.onboardingStatus}
              onChange={(event) => updateDraft("onboardingStatus", event.target.value)}
              className={`w-full ${SELECT_CLASS}`}
            >
              <option value="">All onboarding statuses</option>
              <option value="Not started">Not started</option>
              <option value="In progress">In progress</option>
              <option value="Completed">Completed</option>
              <option value="On hold">On hold</option>
            </select>
          </div>
        </div>
      ) : null}

      {/* Export modal */}
      {exportOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-slate-900/40 dark:bg-slate-950/60 backdrop-blur-[2px]"
            onClick={() => { if (!exporting) setExportOpen(false); }}
          />
          <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xl">
            <div className="flex items-start justify-between px-6 pt-6 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <span className="text-[11px] font-bold tracking-wider uppercase text-(--frappe-primary-strong)">
                  Employee profiles
                </span>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                  Export employee profiles
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Download the employee profile directory in your preferred spreadsheet format.
                </p>
              </div>
              <button
                type="button"
                onClick={() => { if (!exporting) setExportOpen(false); }}
                aria-label="Close"
                className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
              >
                <X size={16} />
              </button>
            </div>
            <div className="px-6 py-5 space-y-5">
              <div className="flex items-center gap-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-4">
                <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-(--frappe-primary-soft) text-(--frappe-primary)">
                  <FileSpreadsheet size={22} />
                </span>
                <div>
                  <p className="font-medium text-sm text-slate-800 dark:text-slate-200">Choose file format</p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                    Excel workbooks and delimited text files are supported.
                  </p>
                </div>
              </div>

              <fieldset>
                <legend className="sr-only">Export file format</legend>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {EXPORT_FORMATS.map((format) => (
                    <label
                      key={format.value}
                      className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl border px-3 py-3 text-sm font-medium transition ${
                        exportFormat === format.value
                          ? "border-(--frappe-primary-soft-border) bg-(--frappe-primary-soft) text-(--frappe-primary-strong)"
                          : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-(--frappe-primary-soft-border)"
                      }`}
                    >
                      <input
                        checked={exportFormat === format.value}
                        name="employee-export-format"
                        onChange={() => setExportFormat(format.value)}
                        type="radio"
                        value={format.value}
                        className="sr-only"
                      />
                      {format.label}
                    </label>
                  ))}
                </div>
              </fieldset>

              <div className="rounded-2xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-4">
                <p className="text-sm font-medium text-amber-800 dark:text-amber-300">
                  Current filters are respected
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  Only the {totalCount} employee record{totalCount === 1 ? "" : "s"} currently displayed by your
                  selected filters will be exported.
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 px-6 py-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/30 rounded-b-2xl">
              <button
                type="button"
                disabled={exporting}
                onClick={() => setExportOpen(false)}
                className="px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={exporting}
                onClick={exportEmployees}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-(--frappe-primary) rounded-lg hover:bg-(--frappe-primary-hover) shadow-sm transition-colors disabled:opacity-60"
              >
                <Download size={14} aria-hidden="true" />
                {exporting ? "Preparing…" : "Export"}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Quick-add employee modal */}
      {quickAddOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-slate-900/40 dark:bg-slate-950/60 backdrop-blur-[2px]"
            onClick={closeQuickAdd}
          />
          <div className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xl">
            <div className="flex items-start justify-between px-6 pt-6 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <span className="text-[11px] font-bold tracking-wider uppercase text-(--frappe-primary-strong)">
                  Quick employee creation
                </span>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                  Add employee
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Create the employee with basic identity details. Remaining employment and onboarding
                  information can be completed later from the employee profile.
                </p>
              </div>
              <button
                type="button"
                onClick={closeQuickAdd}
                aria-label="Close"
                className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
              >
                <X size={16} />
              </button>
            </div>

            <form id="quick-add-employee-form" onSubmit={createBasicEmployee} className="px-6 py-5 space-y-4">
              <div className="flex items-start gap-4 rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-4">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-amber-100 dark:bg-amber-900/50 text-amber-600 dark:text-amber-400">
                  <MailCheck size={18} />
                </span>
                <div>
                  <p className="font-medium text-sm text-slate-800 dark:text-slate-200">
                    Only the known details are required
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                    The employee receives a secure invitation to create their password. Joining date,
                    reporting line, department, salary, and other profile details remain blank until HR
                    adds them.
                  </p>
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="quick-employee-number" className="block text-[10px] font-bold tracking-wider uppercase text-slate-500 dark:text-slate-400">
                  Employee ID <span className="text-rose-500">*</span>
                </label>
                <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
                  <div className="relative">
                    <IdCard className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      autoComplete="off"
                      id="quick-employee-number"
                      min="1"
                      name="employeeNumber"
                      onChange={(event) => setQuickAddField("employeeNumber", event.target.value)}
                      required
                      type="number"
                      value={quickAddForm.employeeNumber}
                      className="w-full pl-9 py-2 px-3 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-(--frappe-primary-soft-border) focus:border-(--frappe-primary) transition-colors"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={generatingEmployeeNumber || creatingEmployee}
                    onClick={() => void generateEmployeeNumber()}
                    className="px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors disabled:opacity-60 whitespace-nowrap"
                  >
                    {generatingEmployeeNumber ? "Generating…" : "Generate"}
                  </button>
                </div>
                <p className="text-[11px] text-slate-400 dark:text-slate-500">
                  {lastEmployeeNumber === null
                    ? "Generate the next available employee ID or enter one manually."
                    : `Last employee ID: ${lastEmployeeNumber}`}
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label htmlFor="quick-employee-first-name" className="block text-[10px] font-bold tracking-wider uppercase text-slate-500 dark:text-slate-400">
                    First name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    autoComplete="given-name"
                    id="quick-employee-first-name"
                    maxLength={100}
                    name="firstName"
                    onChange={(event) => setQuickAddField("firstName", event.target.value)}
                    required
                    value={quickAddForm.firstName}
                    className="w-full py-2 px-3 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-(--frappe-primary-soft-border) focus:border-(--frappe-primary) transition-colors"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="quick-employee-last-name" className="block text-[10px] font-bold tracking-wider uppercase text-slate-500 dark:text-slate-400">
                    Last name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    autoComplete="family-name"
                    id="quick-employee-last-name"
                    maxLength={100}
                    name="lastName"
                    onChange={(event) => setQuickAddField("lastName", event.target.value)}
                    required
                    value={quickAddForm.lastName}
                    className="w-full py-2 px-3 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-(--frappe-primary-soft-border) focus:border-(--frappe-primary) transition-colors"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="quick-employee-email" className="block text-[10px] font-bold tracking-wider uppercase text-slate-500 dark:text-slate-400">
                  Email address <span className="text-rose-500">*</span>
                </label>
                <input
                  autoComplete="email"
                  id="quick-employee-email"
                  maxLength={320}
                  name="email"
                  onChange={(event) => setQuickAddField("email", event.target.value)}
                  required
                  type="email"
                  value={quickAddForm.email}
                  className="w-full py-2 px-3 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-(--frappe-primary-soft-border) focus:border-(--frappe-primary) transition-colors"
                />
              </div>
            </form>

            <div className="flex items-center justify-end gap-2 px-6 py-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/30 rounded-b-2xl">
              <button
                type="button"
                disabled={creatingEmployee}
                onClick={closeQuickAdd}
                className="px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="quick-add-employee-form"
                disabled={
                  creatingEmployee ||
                  generatingEmployeeNumber ||
                  !quickAddForm.employeeNumber ||
                  !quickAddForm.firstName.trim() ||
                  !quickAddForm.lastName.trim() ||
                  !quickAddForm.email.trim()
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-(--frappe-primary) rounded-lg hover:bg-(--frappe-primary-hover) shadow-sm transition-colors disabled:opacity-60"
              >
                <MailCheck size={14} aria-hidden="true" />
                {creatingEmployee ? "Adding employee…" : "Add and send invite"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
