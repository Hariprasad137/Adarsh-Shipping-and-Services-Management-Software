"use client";

import {
  Building2,
  Building2Icon,
  ChevronRight,
  GitBranch,
  Layers3,
  Network,
  PencilLine,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  Workflow,
} from "lucide-react";
import { startTransition, useState } from "react";
import { Tabs } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { WorkspaceDialogLayer } from "@/components/layout/workspace-dialog";
import {
  EmployeeTreeExplorer,
  OrganisationTreeExplorer,
} from "@/modules/hrms/components/organisation-tree-explorers";
import { cn } from "@/lib/utils";
import { useRouter } from "next/navigation";
import { ListPagination, paginate } from "@/components/data-display/list-pagination";

type Division = { id: string; name: string };
type Department = {
  id: string;
  name: string;
  code: string;
  divisions: Division[];
};
type Branch = { id: string; name: string; code: string };
type Org = {
  id: string;
  name: string;
  branches: Branch[];
  departments: Department[];
} | null;

type FilterMode = "all" | "branches" | "departments" | "attention";
type StructureView = "control-centre" | "organisation-tree" | "employee-tree";
type BadgeTone = "success" | "danger" | "warning" | "accent" | "neutral";

type FormState =
  | {
      entity: "branch";
      mode: "create" | "edit";
      id?: string;
      name: string;
      code: string;
    }
  | {
      entity: "department";
      mode: "create" | "edit";
      id?: string;
      name: string;
      code: string;
    }
  | {
      entity: "division";
      mode: "create" | "edit";
      id?: string;
      departmentId: string;
      departmentName: string;
      name: string;
    };

type DeleteState = {
  entity: "branch" | "department" | "division";
  id: string;
  name: string;
  url: string;
  description: string;
};

type FeedbackState =
  | { tone: "success"; message: string }
  | { tone: "error"; message: string }
  | null;

const cardClass =
  "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs";
const primaryButtonClass =
  "inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-primary px-3.5 py-2 text-xs font-bold text-primary-foreground shadow-sm shadow-primary/25 transition-all hover:bg-primary/90 active:scale-[0.99] disabled:pointer-events-none disabled:opacity-60";
const outlineButtonClass =
  "inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 transition-all hover:bg-slate-50 dark:hover:bg-slate-800 disabled:pointer-events-none disabled:opacity-60";
const destructiveButtonClass =
  "inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-(--frappe-danger-border) bg-(--frappe-danger-soft) px-3.5 py-2 text-xs font-bold text-(--mnx-danger) transition-all hover:bg-rose-100 dark:hover:bg-rose-950/60 active:scale-[0.99] disabled:pointer-events-none disabled:opacity-60";
const outlineButtonSmClass =
  "inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-[11px] font-bold text-slate-700 dark:text-slate-200 transition-all hover:bg-slate-50 dark:hover:bg-slate-800 disabled:pointer-events-none disabled:opacity-60";
const destructiveButtonSmClass =
  "inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-md border border-(--frappe-danger-border) bg-(--frappe-danger-soft) px-2.5 py-1.5 text-[11px] font-bold text-(--mnx-danger) transition-all hover:bg-rose-100 dark:hover:bg-rose-950/60 active:scale-[0.99] disabled:pointer-events-none disabled:opacity-60";
const BADGE_CLASS: Record<BadgeTone, string> = {
  success: "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400",
  danger: "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400",
  warning: "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400",
  accent: "bg-(--frappe-primary-soft) text-(--frappe-primary-strong)",
  neutral: "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300",
};

function Badge({ tone, children }: { tone: BadgeTone; children: React.ReactNode }) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${BADGE_CLASS[tone]}`}>
      {children}
    </span>
  );
}

function Section({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`${cardClass} p-5 space-y-4 ${className}`}>{children}</div>;
}

function SectionHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: React.ReactNode;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        {eyebrow ? <p className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">{eyebrow}</p> : null}
        <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100 mt-0.5">{title}</h3>
        {description ? <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

function FieldWrap({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="text-sm font-medium text-slate-700 dark:text-slate-300">{label}</label>
      {children}
    </div>
  );
}

function MetricTile({ icon, label, value, detail }: { icon: React.ReactNode; label: string; value: React.ReactNode; detail: string }) {
  return (
    <div className={`${cardClass} p-4`}>
      <div className="flex items-center gap-2 mb-1 text-(--frappe-primary-strong)">
        {icon}
        <span className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">{label}</span>
      </div>
      <p className="text-2xl font-bold text-slate-800 dark:text-slate-100">{value}</p>
      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{detail}</p>
    </div>
  );
}

function Alert({ tone, children }: { tone: "success" | "danger"; children: React.ReactNode }) {
  const cls = tone === "success"
    ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400"
    : "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400";
  return <div className={`rounded-lg px-3 py-2 text-sm leading-relaxed ${cls}`}>{children}</div>;
}

export function OrganisationStructureWorkspace({
  employees,
  org,
}: {
  employees: unknown[];
  org: Org;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<FilterMode>("all");
  const [activeView, setActiveView] = useState<StructureView>("control-centre");
  const [selectedDepartmentId, setSelectedDepartmentId] = useState<
    string | null
  >(org?.departments[0]?.id ?? null);
  const [formState, setFormState] = useState<FormState | null>(null);
  const [deleteState, setDeleteState] = useState<DeleteState | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<FeedbackState>(null);
  const [departmentPage, setDepartmentPage] = useState(1);
  const [departmentRowsPerPage, setDepartmentRowsPerPage] = useState(10);
  const [branchPage, setBranchPage] = useState(1);
  const [branchRowsPerPage, setBranchRowsPerPage] = useState(10);

  function updateQuery(value: string) {
    setQuery(value);
    setDepartmentPage(1);
    setBranchPage(1);
  }

  function updateFilter(value: FilterMode) {
    setFilter(value);
    setDepartmentPage(1);
    setBranchPage(1);
  }

  if (!org) {
    return (
      <div className={`${cardClass} p-10 flex flex-col items-center text-center gap-3`}>
        <Building2 className="size-8 text-slate-400" aria-hidden="true" />
        <div>
          <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">No organisation record is available</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Create the parent organisation first so branches, departments, and divisions can be managed here.</p>
        </div>
      </div>
    );
  }

  const queryValue = query.trim().toLowerCase();
  const branches = org.branches;
  const departments = org.departments;
  const totalDivisions = departments.reduce(
    (count, department) => count + department.divisions.length,
    0,
  );
  const departmentsWithoutDivisions = departments.filter(
    (department) => department.divisions.length === 0,
  );
  const filteredBranches = branches.filter((branch) =>
    `${branch.name} ${branch.code}`.toLowerCase().includes(queryValue),
  );
  const filteredDepartments = departments.filter((department) => {
    const matchesQuery =
      `${department.name} ${department.code}`.toLowerCase().includes(queryValue) ||
      department.divisions.some((division) =>
        division.name.toLowerCase().includes(queryValue),
      );

    if (!matchesQuery) return false;
    if (filter === "departments") return true;
    if (filter === "attention") return department.divisions.length === 0;
    if (filter === "branches") return false;
    return true;
  });
  const branchCountShown =
    filter === "departments" || filter === "attention"
      ? branches.length
      : filteredBranches.length;
  const departmentCountShown =
    filter === "branches" ? departments.length : filteredDepartments.length;
  const selectedDepartment =
    departments.find((department) => department.id === selectedDepartmentId) ??
    filteredDepartments[0] ??
    departments[0] ??
    null;
  const pagedDepartments = paginate(filteredDepartments, departmentPage, departmentRowsPerPage);
  const pagedBranches = paginate(filteredBranches, branchPage, branchRowsPerPage);
  const structureTabs = [
    {
      value: "control-centre",
      label: "Control centre",
      icon: <Workflow aria-hidden="true" />,
    },
    {
      value: "organisation-tree",
      label: "Organisation tree",
      icon: <Network aria-hidden="true" />,
    },
    {
      value: "employee-tree",
      label: "Employee tree",
      icon: <GitBranch aria-hidden="true" />,
    },
  ];

  async function apiFetch(
    url: string,
    method: "POST" | "PATCH" | "DELETE",
    body?: Record<string, string>,
  ) {
    setIsSubmitting(true);
    setFeedback(null);

    try {
      const response = await fetch(url, {
        method,
        headers: body ? { "Content-Type": "application/json" } : undefined,
        body: body ? JSON.stringify(body) : undefined,
      });

      if (!response.ok) {
        const errorText = (await response.text()).trim();
        throw new Error(errorText || "The request could not be completed.");
      }

      startTransition(() => {
        router.refresh();
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  function openCreateBranch() {
    setFormState({ entity: "branch", mode: "create", name: "", code: "" });
  }

  function openEditBranch(branch: Branch) {
    setFormState({
      entity: "branch",
      mode: "edit",
      id: branch.id,
      name: branch.name,
      code: branch.code,
    });
  }

  function openCreateDepartment() {
    setFormState({
      entity: "department",
      mode: "create",
      name: "",
      code: "",
    });
  }

  function openEditDepartment(department: Department) {
    setSelectedDepartmentId(department.id);
    setFormState({
      entity: "department",
      mode: "edit",
      id: department.id,
      name: department.name,
      code: department.code,
    });
  }

  function openCreateDivision(department: Department) {
    setSelectedDepartmentId(department.id);
    setFormState({
      entity: "division",
      mode: "create",
      departmentId: department.id,
      departmentName: department.name,
      name: "",
    });
  }

  function openEditDivision(department: Department, division: Division) {
    setSelectedDepartmentId(department.id);
    setFormState({
      entity: "division",
      mode: "edit",
      id: division.id,
      departmentId: department.id,
      departmentName: department.name,
      name: division.name,
    });
  }

  function requestDeleteBranch(branch: Branch) {
    setDeleteState({
      entity: "branch",
      id: branch.id,
      name: branch.name,
      url: `/api/org/branches/${branch.id}`,
      description:
        "This removes the branch from the organisation structure. Use this only when the branch should no longer exist.",
    });
  }

  function requestDeleteDepartment(department: Department) {
    setDeleteState({
      entity: "department",
      id: department.id,
      name: department.name,
      url: `/api/org/departments/${department.id}`,
      description:
        "Deleting a department also removes every division inside it. Review dependent assignments before confirming.",
    });
  }

  function requestDeleteDivision(division: Division) {
    setDeleteState({
      entity: "division",
      id: division.id,
      name: division.name,
      url: `/api/org/divisions/${division.id}`,
      description:
        "This removes the division from the department hierarchy immediately.",
    });
  }

  async function submitForm() {
    if (!formState) return;

    const name = formState.name.trim();
    if (!name) return;

    try {
      if (formState.entity === "branch") {
        const code = formState.code.trim().toUpperCase();
        if (!code) return;

        await apiFetch(
          formState.mode === "create"
            ? "/api/org/branches"
            : `/api/org/branches/${formState.id}`,
          formState.mode === "create" ? "POST" : "PATCH",
          { name, code },
        );
      } else if (formState.entity === "department") {
        const code = formState.code.trim().toUpperCase();
        if (!code) return;

        await apiFetch(
          formState.mode === "create"
            ? "/api/org/departments"
            : `/api/org/departments/${formState.id}`,
          formState.mode === "create" ? "POST" : "PATCH",
          { name, code },
        );
      } else {
        await apiFetch(
          formState.mode === "create"
            ? `/api/org/departments/${formState.departmentId}/divisions`
            : `/api/org/divisions/${formState.id}`,
          formState.mode === "create" ? "POST" : "PATCH",
          { name },
        );
      }

      setFeedback({
        tone: "success",
        message: `${getEntityLabel(formState.entity)} ${
          formState.mode === "create" ? "created" : "updated"
        } successfully.`,
      });
      setFormState(null);
    } catch (error) {
      setFeedback({
        tone: "error",
        message: getErrorMessage(error),
      });
    }
  }

  async function confirmDelete() {
    if (!deleteState) return;

    try {
      await apiFetch(deleteState.url, "DELETE");
      setFeedback({
        tone: "success",
        message: `${getEntityLabel(deleteState.entity)} deleted successfully.`,
      });
      setDeleteState(null);
    } catch (error) {
      setFeedback({
        tone: "error",
        message: getErrorMessage(error),
      });
    }
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        <MetricTile
          icon={<Building2Icon className="size-4" aria-hidden="true" />}
          label="Branches"
          value={branches.length}
          detail={`${branchCountShown} in current view`}
        />
        <MetricTile
          icon={<Network className="size-4" aria-hidden="true" />}
          label="Departments"
          value={departments.length}
          detail={`${departmentCountShown} in current view`}
        />
        <MetricTile
          icon={<GitBranch className="size-4" aria-hidden="true" />}
          label="Divisions"
          value={totalDivisions}
          detail="Operational layers inside departments"
        />
        <MetricTile
          icon={<ShieldCheck className="size-4" aria-hidden="true" />}
          label="Needs design attention"
          value={departmentsWithoutDivisions.length}
          detail="Departments without at least one division"
        />
      </div>

      {feedback ? (
        <Alert tone={feedback.tone === "error" ? "danger" : "success"}>
          {feedback.message}
        </Alert>
      ) : null}

      <Tabs
        items={structureTabs}
        value={activeView}
        onChange={(value) => setActiveView(value as StructureView)}
      />

      {activeView === "control-centre" ? (
        <>
          <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1.5fr)_minmax(280px,0.85fr)] gap-4">
            <div>
              <Section>
                <SectionHeader
                  eyebrow="Explorer"
                  title="Organisation map"
                  description="Search branches, departments, and divisions, then shape the hierarchy from one surface."
                  actions={
                    <div className="flex flex-wrap gap-2">
                      <button type="button" className={outlineButtonClass} onClick={openCreateBranch}>
                        <Plus className="size-4" aria-hidden="true" />
                        Add branch
                      </button>
                      <button type="button" className={outlineButtonClass} onClick={openCreateDepartment}>
                        <Plus className="size-4" aria-hidden="true" />
                        Add department
                      </button>
                      {selectedDepartment ? (
                        <button
                          type="button"
                          className={primaryButtonClass}
                          onClick={() => openCreateDivision(selectedDepartment)}
                        >
                          <Plus className="size-4" aria-hidden="true" />
                          Add division
                        </button>
                      ) : null}
                    </div>
                  }
                />

                <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400" aria-hidden="true" />
                    <Input
                      aria-label="Search organisation structure"
                      value={query}
                      onChange={(event) => updateQuery(event.target.value)}
                      placeholder="Search branches, departments, divisions, or codes"
                      className="pl-9"
                    />
                  </div>

                  <FieldWrap label="Scope">
                    <select
                      value={filter}
                      onChange={(event) =>
                        updateFilter(event.target.value as FilterMode)
                      }
                      className="h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-(--frappe-primary-soft-border)"
                    >
                      <option value="all">All entities</option>
                      <option value="departments">Departments only</option>
                      <option value="branches">Branches only</option>
                      <option value="attention">Needs attention</option>
                    </select>
                  </FieldWrap>
                </div>

                {filter !== "branches" ? (
                  <section className="space-y-3">
                    {filteredDepartments.length === 0 ? (
                      <EmptyStateCard
                        title="No departments match this view"
                        description="Try a different search or create a new department to start shaping the hierarchy."
                        action={
                          <button type="button" className={primaryButtonClass} onClick={openCreateDepartment}>
                            Add department
                          </button>
                        }
                      />
                    ) : (
                      pagedDepartments.paginated.map((department) => {
                        const active = selectedDepartment?.id === department.id;

                        return (
                          <article
                            key={department.id}
                            className={cn(
                              "rounded-xl border p-4",
                              active
                                ? "border-(--frappe-primary-soft-border) bg-(--frappe-primary-soft)"
                                : "border-slate-200/90 dark:border-slate-800",
                            )}
                          >
                            <button
                              type="button"
                              className="w-full flex items-center justify-between gap-3 text-left"
                              onClick={() => setSelectedDepartmentId(department.id)}
                            >
                              <div>
                                <div className="flex items-center gap-2">
                                  <strong className="text-slate-800 dark:text-slate-100">{department.name}</strong>
                                  <span className="text-xs text-slate-500 dark:text-slate-400">{department.code}</span>
                                </div>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                                  {department.divisions.length === 0
                                    ? "No divisions have been framed for this department yet."
                                    : `${department.divisions.length} division${
                                        department.divisions.length === 1 ? "" : "s"
                                      } active inside this department.`}
                                </p>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <Badge tone={department.divisions.length === 0 ? "warning" : "accent"}>
                                  {department.divisions.length === 0
                                    ? "Needs division"
                                    : `${department.divisions.length} divisions`}
                                </Badge>
                                <ChevronRight className="size-4 text-slate-400" aria-hidden="true" />
                              </div>
                            </button>

                            <div className="flex flex-wrap gap-2 mt-3">
                              <button
                                type="button"
                                className={outlineButtonSmClass}
                                onClick={() => openEditDepartment(department)}
                              >
                                <PencilLine className="size-4" aria-hidden="true" />
                                Edit
                              </button>
                              <button
                                type="button"
                                className={outlineButtonSmClass}
                                onClick={() => openCreateDivision(department)}
                              >
                                <Plus className="size-4" aria-hidden="true" />
                                Add division
                              </button>
                              <button
                                type="button"
                                className={destructiveButtonSmClass}
                                onClick={() => requestDeleteDepartment(department)}
                              >
                                <Trash2 className="size-4" aria-hidden="true" />
                                Delete
                              </button>
                            </div>

                            <div className="mt-3 space-y-2">
                              {department.divisions.length === 0 ? (
                                <div className="flex items-start gap-3 rounded-lg bg-slate-50/70 dark:bg-slate-800/40 p-3">
                                  <Workflow className="size-5 text-slate-400 shrink-0" aria-hidden="true" />
                                  <div>
                                    <strong className="text-sm text-slate-800 dark:text-slate-100">Build the first division</strong>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                      Create subdivisions for teams, desks, service
                                      lines, or reporting clusters.
                                    </p>
                                  </div>
                                </div>
                              ) : (
                                department.divisions.map((division) => (
                                  <div
                                    key={division.id}
                                    className="flex items-center justify-between gap-3 rounded-lg bg-slate-50/70 dark:bg-slate-800/40 px-3 py-2"
                                  >
                                    <div>
                                      <strong className="text-sm text-slate-800 dark:text-slate-100">{division.name}</strong>
                                      <p className="text-xs text-slate-500 dark:text-slate-400">{department.name}</p>
                                    </div>
                                    <div className="flex gap-2">
                                      <button
                                        type="button"
                                        className={outlineButtonSmClass}
                                        onClick={() =>
                                          openEditDivision(department, division)
                                        }
                                      >
                                        <PencilLine className="size-4" aria-hidden="true" />
                                        Edit
                                      </button>
                                      <button
                                        type="button"
                                        className={destructiveButtonSmClass}
                                        onClick={() =>
                                          requestDeleteDivision(division)
                                        }
                                      >
                                        <Trash2 className="size-4" aria-hidden="true" />
                                        Delete
                                      </button>
                                    </div>
                                  </div>
                                ))
                              )}
                            </div>
                          </article>
                        );
                      })
                    )}
                    <ListPagination
                      page={pagedDepartments.currentPage}
                      totalPages={pagedDepartments.totalPages}
                      totalItems={filteredDepartments.length}
                      rowsPerPage={departmentRowsPerPage}
                      onPageChange={setDepartmentPage}
                      onRowsPerPageChange={(value) => {
                        setDepartmentRowsPerPage(value);
                        setDepartmentPage(1);
                      }}
                      itemLabel="departments"
                    />
                  </section>
                ) : null}

                {filter !== "departments" && filter !== "attention" ? (
                  <section className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {filteredBranches.length === 0 ? (
                        <EmptyStateCard
                          title="No branches match this search"
                          description="Search by branch name or code, or add a new operating location."
                          action={
                            <button
                              type="button"
                              className={outlineButtonClass}
                              onClick={openCreateBranch}
                            >
                              Add branch
                            </button>
                          }
                        />
                      ) : (
                        pagedBranches.paginated.map((branch) => (
                          <article
                            key={branch.id}
                            className="rounded-xl border border-slate-200/90 dark:border-slate-800 p-4"
                          >
                            <div>
                              <span className="text-xs text-slate-500 dark:text-slate-400">{branch.code}</span>
                              <strong className="block text-slate-800 dark:text-slate-100">{branch.name}</strong>
                              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Available for assignment across HR and operations.</p>
                            </div>
                            <div className="flex gap-2 mt-3">
                              <button
                                type="button"
                                className={outlineButtonSmClass}
                                onClick={() => openEditBranch(branch)}
                              >
                                <PencilLine className="size-4" aria-hidden="true" />
                                Edit
                              </button>
                              <button
                                type="button"
                                className={destructiveButtonSmClass}
                                onClick={() => requestDeleteBranch(branch)}
                              >
                                <Trash2 className="size-4" aria-hidden="true" />
                                Delete
                              </button>
                            </div>
                          </article>
                        ))
                      )}
                    </div>
                    <ListPagination
                      page={pagedBranches.currentPage}
                      totalPages={pagedBranches.totalPages}
                      totalItems={filteredBranches.length}
                      rowsPerPage={branchRowsPerPage}
                      onPageChange={setBranchPage}
                      onRowsPerPageChange={(value) => {
                        setBranchRowsPerPage(value);
                        setBranchPage(1);
                      }}
                      itemLabel="branches"
                    />
                  </section>
                ) : null}
              </Section>
            </div>

            <aside className="space-y-4">
              <Section>
                <SectionHeader
                  eyebrow="Blueprint"
                  title={
                    selectedDepartment
                      ? selectedDepartment.name
                      : "Department blueprint"
                  }
                  description={
                    selectedDepartment
                      ? "Use this focused view to frame and maintain the selected department."
                      : "Select a department to inspect its current operating shape."
                  }
                />

                {selectedDepartment ? (
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          {selectedDepartment.code}
                        </span>
                        <strong className="block text-slate-800 dark:text-slate-100">{selectedDepartment.name}</strong>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                          {selectedDepartment.divisions.length === 0
                            ? "No subordinate divisions exist yet."
                            : `${selectedDepartment.divisions.length} operating division${
                                selectedDepartment.divisions.length === 1 ? "" : "s"
                              } defined.`}
                        </p>
                      </div>
                      <Badge tone={selectedDepartment.divisions.length === 0 ? "warning" : "success"}>
                        {selectedDepartment.divisions.length === 0
                          ? "Draft structure"
                          : "Structured"}
                      </Badge>
                    </div>

                    <div className="flex gap-2">
                      <button
                        type="button"
                        className={outlineButtonClass}
                        onClick={() => openEditDepartment(selectedDepartment)}
                      >
                        <PencilLine className="size-4" aria-hidden="true" />
                        Edit department
                      </button>
                      <button
                        type="button"
                        className={primaryButtonClass}
                        onClick={() => openCreateDivision(selectedDepartment)}
                      >
                        <Plus className="size-4" aria-hidden="true" />
                        Add division
                      </button>
                    </div>

                    <div className="space-y-2">
                      {selectedDepartment.divisions.length === 0 ? (
                        <div className="flex items-start gap-3 rounded-lg bg-slate-50/70 dark:bg-slate-800/40 p-3">
                          <Layers3 className="size-5 text-slate-400 shrink-0" aria-hidden="true" />
                          <div>
                            <strong className="text-sm text-slate-800 dark:text-slate-100">Division framing is pending</strong>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              Add units for specialist teams, management cells, or
                              service lines to complete this department.
                            </p>
                          </div>
                        </div>
                      ) : (
                        selectedDepartment.divisions.map((division, index) => (
                          <div
                            key={division.id}
                            className="flex gap-3 rounded-lg bg-slate-50/70 dark:bg-slate-800/40 px-3 py-2"
                          >
                            <span className="text-xs font-semibold text-(--frappe-primary) shrink-0">{String(index + 1).padStart(2, "0")}</span>
                            <div>
                              <strong className="text-sm text-slate-800 dark:text-slate-100">{division.name}</strong>
                              <p className="text-xs text-slate-500 dark:text-slate-400">Division under {selectedDepartment.name}</p>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start gap-3 rounded-lg bg-slate-50/70 dark:bg-slate-800/40 p-3">
                    <Network className="size-5 text-slate-400 shrink-0" aria-hidden="true" />
                    <div>
                      <strong className="text-sm text-slate-800 dark:text-slate-100">No department selected</strong>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Create or select a department from the explorer to start
                        shaping its internal hierarchy.
                      </p>
                    </div>
                  </div>
                )}
              </Section>

              <Section>
                <SectionHeader
                  eyebrow="Governance"
                  title="Structure health"
                  description="Quick checks modeled after advanced ERP setup workspaces."
                />

                <div className="space-y-3">
                  <HealthRow
                    label="Branch footprint"
                    value={`${branches.length} locations`}
                    tone={branches.length > 0 ? "success" : "warning"}
                    detail="Maintain a clean branch list for employee assignments and downstream module mapping."
                  />
                  <HealthRow
                    label="Department coverage"
                    value={`${departments.length} departments`}
                    tone={departments.length > 0 ? "success" : "warning"}
                    detail="Departments create the top-level management map used across HR workflows."
                  />
                  <HealthRow
                    label="Division readiness"
                    value={`${departmentsWithoutDivisions.length} gaps`}
                    tone={
                      departmentsWithoutDivisions.length === 0
                        ? "success"
                        : "warning"
                    }
                    detail="Departments without divisions are the main design gaps in the current structure."
                  />
                </div>
              </Section>
            </aside>
          </div>
        </>
      ) : null}

      {activeView === "organisation-tree" ? (
        <Section>
          <OrganisationTreeExplorer org={org} />
        </Section>
      ) : null}

      {activeView === "employee-tree" ? (
        <Section>
          <EmployeeTreeExplorer employees={employees} />
        </Section>
      ) : null}

      <StructureEntityDialog
        open={Boolean(formState)}
        state={formState}
        loading={isSubmitting}
        onClose={() => {
          if (!isSubmitting) setFormState(null);
        }}
        onChange={setFormState}
        onSubmit={() => void submitForm()}
      />

      <DeleteDialog
        open={Boolean(deleteState)}
        state={deleteState}
        loading={isSubmitting}
        onClose={() => {
          if (!isSubmitting) setDeleteState(null);
        }}
        onConfirm={() => void confirmDelete()}
      />
    </div>
  );
}

function EmptyStateCard({
  action,
  description,
  title,
}: {
  action?: React.ReactNode;
  description: string;
  title: string;
}) {
  return (
    <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 p-6 text-center space-y-2">
      <strong className="text-sm text-slate-800 dark:text-slate-100">{title}</strong>
      <p className="text-xs text-slate-500 dark:text-slate-400">{description}</p>
      {action ? <div className="flex justify-center pt-1">{action}</div> : null}
    </div>
  );
}

function HealthRow({
  detail,
  label,
  tone,
  value,
}: {
  detail: string;
  label: string;
  tone: "success" | "warning";
  value: string;
}) {
  return (
    <div className="rounded-lg bg-slate-50/70 dark:bg-slate-800/40 p-3">
      <div className="flex items-center justify-between gap-2">
        <strong className="text-sm text-slate-800 dark:text-slate-100">{label}</strong>
        <Badge tone={tone}>{value}</Badge>
      </div>
      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{detail}</p>
    </div>
  );
}

function StructureEntityDialog({
  loading,
  onChange,
  onClose,
  onSubmit,
  open,
  state,
}: {
  loading: boolean;
  onChange: (state: FormState | null) => void;
  onClose: () => void;
  onSubmit: () => void;
  open: boolean;
  state: FormState | null;
}) {
  if (!state) return null;

  const isDivision = state.entity === "division";
  const title =
    state.mode === "create"
      ? `Create ${getEntityLabel(state.entity)}`
      : `Edit ${getEntityLabel(state.entity)}`;
  const description = isDivision
    ? `This division will sit under ${state.departmentName}.`
    : "Keep the name and code clean so downstream workspaces remain consistent.";

  return (
    <WorkspaceDialogLayer open={open} onClose={onClose}>
      <div className="p-6 space-y-4">
        <div>
          <p className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">Organisation structure</p>
          <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-100 mt-0.5">{title}</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{description}</p>
        </div>

        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            onSubmit();
          }}
        >
          <FieldWrap label="Name">
            <Input
              id="org-structure-name"
              autoFocus
              value={state.name}
              onChange={(event) =>
                onChange({
                  ...state,
                  name: event.target.value,
                })
              }
              placeholder={
                isDivision ? "Enter division name" : "Enter display name"
              }
            />
          </FieldWrap>

          {!isDivision ? (
            <FieldWrap label="Code">
              <Input
                id="org-structure-code"
                value={state.code}
                onChange={(event) =>
                  onChange({
                    ...state,
                    code: event.target.value.toUpperCase(),
                  })
                }
                maxLength={12}
                placeholder="Short code"
              />
            </FieldWrap>
          ) : null}
        </form>

        <div className="flex justify-end gap-2 border-t border-slate-200/90 dark:border-slate-800 pt-4">
          <button
            type="button"
            className={outlineButtonClass}
            onClick={onClose}
            disabled={loading}
          >
            Cancel
          </button>
          <button
            type="button"
            className={primaryButtonClass}
            onClick={onSubmit}
            disabled={
              loading ||
              !state.name.trim() ||
              (!isDivision && !state.code.trim())
            }
          >
            {loading
              ? state.mode === "create"
                ? "Creating..."
                : "Saving..."
              : state.mode === "create"
                ? "Create"
                : "Save changes"}
          </button>
        </div>
      </div>
    </WorkspaceDialogLayer>
  );
}

function DeleteDialog({
  loading,
  onClose,
  onConfirm,
  open,
  state,
}: {
  loading: boolean;
  onClose: () => void;
  onConfirm: () => void;
  open: boolean;
  state: DeleteState | null;
}) {
  if (!state) return null;

  return (
    <WorkspaceDialogLayer open={open} onClose={onClose}>
      <div className="p-6 space-y-4">
        <div>
          <p className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">Organisation structure</p>
          <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-100 mt-0.5">{`Delete ${getEntityLabel(state.entity)}`}</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{`You are about to delete "${state.name}".`}</p>
        </div>

        <p className="text-sm text-slate-600 dark:text-slate-300">{state.description}</p>

        <div className="flex justify-end gap-2 border-t border-slate-200/90 dark:border-slate-800 pt-4">
          <button
            type="button"
            className={outlineButtonClass}
            onClick={onClose}
            disabled={loading}
          >
            Cancel
          </button>
          <button
            type="button"
            className={destructiveButtonClass}
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? "Deleting..." : "Delete"}
          </button>
        </div>
      </div>
    </WorkspaceDialogLayer>
  );
}

function getEntityLabel(entity: FormState["entity"] | DeleteState["entity"]) {
  if (entity === "branch") return "Branch";
  if (entity === "department") return "Department";
  return "Division";
}

function getErrorMessage(error: unknown) {
  if (error instanceof Error && error.message) return error.message;
  return "Something went wrong while saving the organisation structure.";
}
