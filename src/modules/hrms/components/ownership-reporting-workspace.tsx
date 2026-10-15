"use client";

import {
  AlertTriangle,
  ArrowRightLeft,
  Building2,
  GitBranch,
  Network,
  Search,
  ShieldCheck,
  Users,
  UserCheck,
  UserCog,
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ListPagination, paginate } from "@/components/data-display/list-pagination";
import {
  assignEmployeesToTlAction,
  assignTlsToManagerAction,
  unassignEmployeeFromTlAction,
  unassignTlFromManagerAction,
} from "@/modules/hrms/ownership-actions";

type OwnershipUser = {
  id: string;
  name: string;
  employeeNumber: string | null;
  designation: string | null;
  departmentId: string | null;
  departmentName: string | null;
  divisionId: string | null;
  divisionName: string | null;
  tlId: string | null;
  managerId: string | null;
  roles: string[];
};

type OwnershipDepartment = {
  id: string;
  name: string;
};

type OwnershipDivision = {
  id: string;
  name: string;
  departmentId: string;
};

type OwnershipReportingWorkspaceProps = {
  departments: OwnershipDepartment[];
  divisions: OwnershipDivision[];
  users: OwnershipUser[];
};

type OwnershipView = "overview" | "tl" | "manager" | "departments";
type TlRosterFilter = "all" | "active" | "unassigned" | "stretched";
type ManagerRosterFilter = "all" | "active" | "unassigned" | "stretched";
type PoolMode = "unassigned" | "all" | "department";
type DepartmentFilter = "all" | "gaps" | "healthy";
type BadgeTone = "success" | "danger" | "warning" | "accent" | "neutral";

const leadershipExclusions = new Set([
  "TL",
  "Manager",
  "HR",
  "Admin",
  "Management",
  "Director",
]);

const cardClass =
  "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs";
const selectClass =
  "h-10 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-(--frappe-primary-soft-border)";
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

function Person({ name, secondary }: { name: string; secondary?: string }) {
  return (
    <div>
      <p className="font-medium text-slate-800 dark:text-slate-100">{name}</p>
      {secondary ? <p className="text-xs text-slate-500 dark:text-slate-400">{secondary}</p> : null}
    </div>
  );
}

export function OwnershipReportingWorkspace({
  departments,
  divisions,
  users,
}: OwnershipReportingWorkspaceProps) {
  const [activeView, setActiveView] = useState<OwnershipView>("overview");
  const [tlSearch, setTlSearch] = useState("");
  const [tlRosterFilter, setTlRosterFilter] = useState<TlRosterFilter>("all");
  const [selectedTlId, setSelectedTlId] = useState("");
  const [employeePoolMode, setEmployeePoolMode] =
    useState<PoolMode>("unassigned");
  const [employeeSearch, setEmployeeSearch] = useState("");
  const [selectedEmployeeIds, setSelectedEmployeeIds] = useState<string[]>([]);
  const [managerSearch, setManagerSearch] = useState("");
  const [managerRosterFilter, setManagerRosterFilter] =
    useState<ManagerRosterFilter>("all");
  const [selectedManagerId, setSelectedManagerId] = useState("");
  const [tlPoolMode, setTlPoolMode] = useState<PoolMode>("unassigned");
  const [tlPoolSearch, setTlPoolSearch] = useState("");
  const [selectedTlIds, setSelectedTlIds] = useState<string[]>([]);
  const [departmentSearch, setDepartmentSearch] = useState("");
  const [departmentFilter, setDepartmentFilter] =
    useState<DepartmentFilter>("all");
  const [tlRosterPage, setTlRosterPage] = useState(1);
  const [tlRosterRowsPerPage, setTlRosterRowsPerPage] = useState(10);
  const [managerRosterPage, setManagerRosterPage] = useState(1);
  const [managerRosterRowsPerPage, setManagerRosterRowsPerPage] = useState(10);
  const [employeePoolPage, setEmployeePoolPage] = useState(1);
  const [employeePoolRowsPerPage, setEmployeePoolRowsPerPage] = useState(20);
  const [tlPoolPage, setTlPoolPage] = useState(1);
  const [tlPoolRowsPerPage, setTlPoolRowsPerPage] = useState(20);
  const [departmentTablePage, setDepartmentTablePage] = useState(1);
  const [departmentTableRowsPerPage, setDepartmentTableRowsPerPage] = useState(10);

  const tlUsers = users.filter((user) => user.roles.includes("TL"));
  const managerUsers = users.filter((user) => user.roles.includes("Manager"));
  const individualContributors = users.filter(
    (user) => !user.roles.some((role) => leadershipExclusions.has(role)),
  );

  const divisionsByDepartment = new Map<string, OwnershipDivision[]>();
  for (const division of divisions) {
    const current = divisionsByDepartment.get(division.departmentId) ?? [];
    current.push(division);
    divisionsByDepartment.set(division.departmentId, current);
  }

  const employeesByTl = new Map<string, OwnershipUser[]>();
  for (const tl of tlUsers) employeesByTl.set(tl.id, []);
  for (const employee of individualContributors) {
    if (!employee.tlId) continue;
    const current = employeesByTl.get(employee.tlId) ?? [];
    current.push(employee);
    employeesByTl.set(employee.tlId, current);
  }

  const tlsByManager = new Map<string, OwnershipUser[]>();
  for (const manager of managerUsers) tlsByManager.set(manager.id, []);
  for (const tl of tlUsers) {
    if (!tl.managerId) continue;
    const current = tlsByManager.get(tl.managerId) ?? [];
    current.push(tl);
    tlsByManager.set(tl.managerId, current);
  }

  const usersByDepartment = new Map<string, OwnershipUser[]>();
  const usersByDivision = new Map<string, OwnershipUser[]>();
  for (const user of users) {
    if (user.departmentId) {
      const current = usersByDepartment.get(user.departmentId) ?? [];
      current.push(user);
      usersByDepartment.set(user.departmentId, current);
    }
    if (user.divisionId) {
      const current = usersByDivision.get(user.divisionId) ?? [];
      current.push(user);
      usersByDivision.set(user.divisionId, current);
    }
  }

  const unassignedEmployees = individualContributors.filter(
    (user) => !user.tlId,
  );
  const unassignedTls = tlUsers.filter((user) => !user.managerId);
  const departmentsWithGaps = departments.filter((department) => {
    const departmentUsers = usersByDepartment.get(department.id) ?? [];
    const managerCount = departmentUsers.filter((user) =>
      user.roles.includes("Manager"),
    ).length;
    const tlCount = departmentUsers.filter((user) => user.roles.includes("TL"))
      .length;
    const divisionCount = (divisionsByDepartment.get(department.id) ?? []).length;

    return managerCount === 0 || tlCount === 0 || divisionCount === 0;
  });

  const tlCoveragePercent =
    individualContributors.length === 0
      ? 100
      : Math.round(
          ((individualContributors.length - unassignedEmployees.length) /
            individualContributors.length) *
            100,
        );
  const managerCoveragePercent =
    tlUsers.length === 0
      ? 100
      : Math.round(((tlUsers.length - unassignedTls.length) / tlUsers.length) * 100);
  const departmentCoveragePercent =
    departments.length === 0
      ? 100
      : Math.round(
          ((departments.length - departmentsWithGaps.length) / departments.length) *
            100,
        );

  const selectedTl = tlUsers.find((user) => user.id === selectedTlId) ?? null;
  const selectedManager =
    managerUsers.find((user) => user.id === selectedManagerId) ?? null;

  const tlSearchValue = tlSearch.trim().toLowerCase();
  const filteredTlUsers = tlUsers.filter((user) => {
    const ownedEmployees = employeesByTl.get(user.id) ?? [];
    const matchesSearch = matchesQuery(
      [
        user.name,
        user.employeeNumber,
        user.departmentName,
        user.divisionName,
        user.designation,
      ],
      tlSearchValue,
    );

    if (!matchesSearch) return false;
    if (tlRosterFilter === "active") return ownedEmployees.length > 0;
    if (tlRosterFilter === "unassigned") return ownedEmployees.length === 0;
    if (tlRosterFilter === "stretched") return ownedEmployees.length >= 8;
    return true;
  });
  const pagedTlUsers = paginate(filteredTlUsers, tlRosterPage, tlRosterRowsPerPage);

  const managerSearchValue = managerSearch.trim().toLowerCase();
  const filteredManagerUsers = managerUsers.filter((user) => {
    const ownedTls = tlsByManager.get(user.id) ?? [];
    const matchesSearch = matchesQuery(
      [
        user.name,
        user.employeeNumber,
        user.departmentName,
        user.divisionName,
        user.designation,
      ],
      managerSearchValue,
    );

    if (!matchesSearch) return false;
    if (managerRosterFilter === "active") return ownedTls.length > 0;
    if (managerRosterFilter === "unassigned") return ownedTls.length === 0;
    if (managerRosterFilter === "stretched") return ownedTls.length >= 4;
    return true;
  });
  const pagedManagerUsers = paginate(filteredManagerUsers, managerRosterPage, managerRosterRowsPerPage);

  const employeePool = individualContributors.filter((user) => {
    if (employeePoolMode === "unassigned" && user.tlId) return false;
    if (
      employeePoolMode === "department" &&
      selectedTl?.departmentId &&
      user.departmentId !== selectedTl.departmentId
    ) {
      return false;
    }

    return matchesQuery(
      [
        user.name,
        user.employeeNumber,
        user.departmentName,
        user.divisionName,
        user.designation,
      ],
      employeeSearch.trim().toLowerCase(),
    );
  });
  const pagedEmployeePool = paginate(employeePool, employeePoolPage, employeePoolRowsPerPage);

  const tlPool = tlUsers.filter((user) => {
    if (tlPoolMode === "unassigned" && user.managerId) return false;
    if (
      tlPoolMode === "department" &&
      selectedManager?.departmentId &&
      user.departmentId !== selectedManager.departmentId
    ) {
      return false;
    }

    return matchesQuery(
      [
        user.name,
        user.employeeNumber,
        user.departmentName,
        user.divisionName,
        user.designation,
      ],
      tlPoolSearch.trim().toLowerCase(),
    );
  });
  const pagedTlPool = paginate(tlPool, tlPoolPage, tlPoolRowsPerPage);

  const departmentSearchValue = departmentSearch.trim().toLowerCase();
  const filteredDepartments = departments.filter((department) => {
    const departmentDivisions = divisionsByDepartment.get(department.id) ?? [];
    const departmentUsers = usersByDepartment.get(department.id) ?? [];
    const managerCount = departmentUsers.filter((user) =>
      user.roles.includes("Manager"),
    ).length;
    const tlCount = departmentUsers.filter((user) => user.roles.includes("TL"))
      .length;
    const isHealthy =
      managerCount > 0 && tlCount > 0 && departmentDivisions.length > 0;

    if (
      !matchesQuery(
        [
          department.name,
          ...departmentDivisions.map((division) => division.name),
          ...departmentUsers.map((user) => user.name),
        ],
        departmentSearchValue,
      )
    ) {
      return false;
    }

    if (departmentFilter === "gaps") return !isHealthy;
    if (departmentFilter === "healthy") return isHealthy;
    return true;
  });
  const pagedDepartmentsTable = paginate(
    filteredDepartments,
    departmentTablePage,
    departmentTableRowsPerPage,
  );

  const selectedEmployeeCount = selectedEmployeeIds.length;
  const selectedTlCount = selectedTlIds.length;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        <MetricTile
          icon={<Users className="size-4" aria-hidden="true" />}
          label="Employees under TLs"
          value={`${tlCoveragePercent}%`}
          detail={`${individualContributors.length - unassignedEmployees.length} of ${individualContributors.length} contributors assigned`}
        />
        <MetricTile
          icon={<UserCheck className="size-4" aria-hidden="true" />}
          label="TLs under managers"
          value={`${managerCoveragePercent}%`}
          detail={`${tlUsers.length - unassignedTls.length} of ${tlUsers.length} TLs covered`}
        />
        <MetricTile
          icon={<Building2 className="size-4" aria-hidden="true" />}
          label="Department alignment"
          value={`${departmentCoveragePercent}%`}
          detail={`${departments.length - departmentsWithGaps.length} of ${departments.length} departments structured`}
        />
        <MetricTile
          icon={<AlertTriangle className="size-4" aria-hidden="true" />}
          label="Exceptions to resolve"
          value={
            unassignedEmployees.length +
            unassignedTls.length +
            departmentsWithGaps.length
          }
          detail="Unassigned employees, open TL spans, and department gaps"
        />
      </div>

      <Alert
        tone={
          unassignedEmployees.length > 0 ||
          unassignedTls.length > 0 ||
          departmentsWithGaps.length > 0
            ? "warning"
            : "success"
        }
      >
        {unassignedEmployees.length > 0 ||
        unassignedTls.length > 0 ||
        departmentsWithGaps.length > 0
          ? `Reporting coverage needs attention: ${unassignedEmployees.length} employees have no TL, ${unassignedTls.length} TLs have no manager, and ${departmentsWithGaps.length} departments still need ownership alignment.`
          : "Reporting ownership is fully aligned across team leads, managers, and departments."}
      </Alert>

      <Section>
        <SectionHeader
          eyebrow="Workspace"
          title="Ownership control centre"
          description="Monitor reporting coverage, assign spans of control, and keep department governance visible from one surface."
        />
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Ownership views">
          <ViewTab
            active={activeView === "overview"}
            label="Overview"
            onClick={() => setActiveView("overview")}
          />
          <ViewTab
            active={activeView === "tl"}
            label="TL ownership"
            onClick={() => setActiveView("tl")}
          />
          <ViewTab
            active={activeView === "manager"}
            label="Manager reporting"
            onClick={() => setActiveView("manager")}
          />
          <ViewTab
            active={activeView === "departments"}
            label="Department alignment"
            onClick={() => setActiveView("departments")}
          />
        </div>
      </Section>

      {activeView === "overview" ? (
        <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1.5fr)_minmax(280px,0.85fr)] gap-4">
          <div className="space-y-4">
            <Section>
              <SectionHeader
                eyebrow="Coverage"
                title="Reporting health overview"
                description="This consolidates the key ideas seen in current Zoho People structure guidance: entity-aware setup, filterable hierarchy views, and visible reporting chains."
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <OverviewCard
                  icon={<Users className="size-4" aria-hidden="true" />}
                  title="Individual contributors"
                  value={individualContributors.length}
                  detail={`${unassignedEmployees.length} still waiting for TL ownership`}
                  tone={unassignedEmployees.length === 0 ? "success" : "warning"}
                />
                <OverviewCard
                  icon={<UserCheck className="size-4" aria-hidden="true" />}
                  title="Team lead network"
                  value={tlUsers.length}
                  detail={`${unassignedTls.length} TLs still waiting for manager oversight`}
                  tone={unassignedTls.length === 0 ? "success" : "warning"}
                />
                <OverviewCard
                  icon={<UserCog className="size-4" aria-hidden="true" />}
                  title="Manager network"
                  value={managerUsers.length}
                  detail="Use manager spans to supervise TL coverage and employee reach"
                  tone="accent"
                />
                <OverviewCard
                  icon={<GitBranch className="size-4" aria-hidden="true" />}
                  title="Department layers"
                  value={divisions.length}
                  detail={`${departmentsWithGaps.length} departments need manager, TL, or division cleanup`}
                  tone={departmentsWithGaps.length === 0 ? "success" : "warning"}
                />
              </div>
            </Section>

            <Section>
              <SectionHeader
                eyebrow="Exceptions"
                title="Ownership exception desk"
                description="Prioritize these gaps first to close reporting blind spots."
              />

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
                <ExceptionCard
                  title="Employees without TL"
                  value={unassignedEmployees.length}
                  emptyMessage="Every contributor is assigned to a team lead."
                  items={unassignedEmployees.map((employee) => ({
                    key: employee.id,
                    label: formatPerson(employee),
                    meta: formatMeta(employee),
                  }))}
                />
                <ExceptionCard
                  title="TLs without manager"
                  value={unassignedTls.length}
                  emptyMessage="Every TL is linked to a manager."
                  items={unassignedTls.map((user) => ({
                    key: user.id,
                    label: formatPerson(user),
                    meta: formatMeta(user),
                  }))}
                />
                <ExceptionCard
                  title="Departments with gaps"
                  value={departmentsWithGaps.length}
                  emptyMessage="All departments have management coverage and structure layers."
                  items={departmentsWithGaps.map((department) => ({
                    key: department.id,
                    label: department.name,
                    meta: describeDepartmentGap(
                      department,
                      usersByDepartment,
                      divisionsByDepartment,
                    ),
                  }))}
                />
              </div>
            </Section>
          </div>

          <aside className="space-y-4">
            <GovernancePanel
              title="What this workspace now manages"
              items={[
                "TL span of control and employee assignment coverage.",
                "Manager oversight coverage for TL-led teams.",
                "Department and division alignment for reporting design.",
                "Exception-first cleanup for unassigned and structurally incomplete records.",
              ]}
            />
            <GovernancePanel
              title="Operational guidance"
              items={[
                "Start with unassigned employees, then finish TL-to-manager mapping.",
                "Use department-matched pools when you want cleaner reporting lines.",
                "Review stretched spans before payroll, appraisal, or attendance cycles.",
              ]}
            />
          </aside>
        </div>
      ) : null}

      {activeView === "tl" ? (
        <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1.5fr)_minmax(280px,0.85fr)] gap-4">
          <div className="space-y-4">
            <Section>
              <SectionHeader
                eyebrow="Team leads"
                title="TL ownership roster"
                description="Inspect span of control, manager coverage, and employee composition before you reassign work."
              />

              <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400" aria-hidden="true" />
                  <Input
                    aria-label="Search TL roster"
                    value={tlSearch}
                    onChange={(event) => {
                      setTlSearch(event.target.value);
                      setTlRosterPage(1);
                    }}
                    placeholder="Search TL, department, division, or employee number"
                    className="pl-9"
                  />
                </div>
                <FieldWrap label="Roster filter">
                  <select
                    value={tlRosterFilter}
                    onChange={(event) => {
                      setTlRosterFilter(event.target.value as TlRosterFilter);
                      setTlRosterPage(1);
                    }}
                    className={selectClass}
                  >
                    <option value="all">All TLs</option>
                    <option value="active">Only active teams</option>
                    <option value="unassigned">No employees yet</option>
                    <option value="stretched">Stretched spans</option>
                  </select>
                </FieldWrap>
              </div>

              <div className="space-y-3">
                {filteredTlUsers.length === 0 ? (
                  <EmptyCard
                    title="No TL records match this view"
                    description="Try a different search or roster filter."
                  />
                ) : (
                  pagedTlUsers.paginated.map((tl) => {
                    const team = employeesByTl.get(tl.id) ?? [];
                    const manager = managerUsers.find(
                      (managerUser) => managerUser.id === tl.managerId,
                    );

                    return (
                      <article key={tl.id} className="rounded-xl border border-slate-200/90 dark:border-slate-800 p-4">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <Person
                              name={toTitleCase(tl.name)}
                              secondary={formatMeta(tl)}
                            />
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                              {manager
                                ? `Reports to ${toTitleCase(manager.name)}`
                                : "No manager is mapped for this TL yet."}
                            </p>
                          </div>

                          <div className="flex gap-2">
                            <Badge tone={getTlBadgeVariant(team.length)}>
                              {team.length} employee{team.length === 1 ? "" : "s"}
                            </Badge>
                            <Badge tone={manager ? "success" : "warning"}>
                              {manager ? "Manager mapped" : "Manager pending"}
                            </Badge>
                          </div>
                        </div>

                        <div className="mt-3 space-y-2">
                          {team.length === 0 ? (
                            <InlineState
                              title="No employees assigned"
                              description="Use the workbench to assign contributors into this reporting line."
                            />
                          ) : (
                            team.map((employee) => (
                              <div
                                key={employee.id}
                                className="flex items-center justify-between gap-3 rounded-lg bg-slate-50/70 dark:bg-slate-800/40 px-3 py-2"
                              >
                                <Person
                                  name={toTitleCase(employee.name)}
                                  secondary={formatMeta(employee)}
                                />
                                <form action={unassignEmployeeFromTlAction}>
                                  <input
                                    type="hidden"
                                    name="employeeId"
                                    value={employee.id}
                                  />
                                  <Button type="submit" size="sm" variant="outline">
                                    Remove
                                  </Button>
                                </form>
                              </div>
                            ))
                          )}
                        </div>
                      </article>
                    );
                  })
                )}
              </div>
              <ListPagination
                page={pagedTlUsers.currentPage}
                totalPages={pagedTlUsers.totalPages}
                totalItems={filteredTlUsers.length}
                rowsPerPage={tlRosterRowsPerPage}
                onPageChange={setTlRosterPage}
                onRowsPerPageChange={(value) => {
                  setTlRosterRowsPerPage(value);
                  setTlRosterPage(1);
                }}
                itemLabel="team leads"
              />
            </Section>
          </div>

          <aside className="space-y-4">
            <Section>
              <SectionHeader
                eyebrow="Workbench"
                title="Assign employees to TL"
                description="Search the employee pool, apply scope filters, and assign one batch at a time."
              />

              <form action={assignEmployeesToTlAction} className="space-y-3">
                <FieldWrap label="Team lead">
                  <select
                    id="ownership-tl-select"
                    name="tlId"
                    value={selectedTlId}
                    onChange={(event) => {
                      setSelectedTlId(event.target.value);
                      setSelectedEmployeeIds([]);
                    }}
                    required
                    className={selectClass}
                  >
                    <option value="">Choose TL</option>
                    {tlUsers.map((tl) => (
                      <option key={tl.id} value={tl.id}>
                        {formatPerson(tl)}
                      </option>
                    ))}
                  </select>
                </FieldWrap>

                <div className="grid grid-cols-2 gap-3">
                  <FieldWrap label="Pool">
                    <select
                      value={employeePoolMode}
                      onChange={(event) => {
                        setEmployeePoolMode(event.target.value as PoolMode);
                        setEmployeePoolPage(1);
                      }}
                      className={selectClass}
                    >
                      <option value="unassigned">Only unassigned</option>
                      <option value="all">All contributors</option>
                      <option value="department">Same department</option>
                    </select>
                  </FieldWrap>

                  <FieldWrap label="Search">
                    <Input
                      value={employeeSearch}
                      onChange={(event) => {
                        setEmployeeSearch(event.target.value);
                        setEmployeePoolPage(1);
                      }}
                      placeholder="Search employees"
                    />
                  </FieldWrap>
                </div>

                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span>{selectedEmployeeCount} selected</span>
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        toggleVisibleSelection(
                          employeePool.map((user) => user.id),
                          selectedEmployeeIds,
                          setSelectedEmployeeIds,
                        )
                      }
                    >
                      Select visible
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setSelectedEmployeeIds([])}
                    >
                      Clear
                    </Button>
                  </div>
                </div>

                <div className="max-h-72 overflow-y-auto space-y-1">
                  {employeePool.length === 0 ? (
                    <InlineState
                      title="No employees in this pool"
                      description="Adjust the search or pool filter."
                    />
                  ) : (
                    pagedEmployeePool.paginated.map((employee) => {
                      const checked = selectedEmployeeIds.includes(employee.id);

                      return (
                        <label
                          key={employee.id}
                          className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 cursor-pointer transition-colors ${checked ? "bg-(--frappe-primary-soft)" : "hover:bg-slate-50 dark:hover:bg-slate-800/40"}`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setSelectedEmployeeIds((current) =>
                                current.includes(employee.id)
                                  ? current.filter((value) => value !== employee.id)
                                  : [...current, employee.id],
                              )
                            }
                            className="size-4 rounded border-slate-300 dark:border-slate-600 accent-(--frappe-primary)"
                          />
                          <span className="min-w-0">
                            <strong className="block text-sm font-medium text-slate-800 dark:text-slate-100">{formatPerson(employee)}</strong>
                            <small className="text-xs text-slate-500 dark:text-slate-400">
                              {formatMeta(employee)} ·{" "}
                              {employee.tlId ? "Already assigned" : "Unassigned"}
                            </small>
                          </span>
                        </label>
                      );
                    })
                  )}
                </div>
                <ListPagination
                  page={pagedEmployeePool.currentPage}
                  totalPages={pagedEmployeePool.totalPages}
                  totalItems={employeePool.length}
                  rowsPerPage={employeePoolRowsPerPage}
                  onPageChange={setEmployeePoolPage}
                  onRowsPerPageChange={(value) => {
                    setEmployeePoolRowsPerPage(value);
                    setEmployeePoolPage(1);
                  }}
                  itemLabel="employees in pool"
                  rowsPerPageOptions={[20, 50, 100]}
                />

                {selectedEmployeeIds.map((employeeId) => (
                  <input
                    key={employeeId}
                    type="hidden"
                    name="employeeId"
                    value={employeeId}
                  />
                ))}

                <Button
                  type="submit"
                  disabled={!selectedTlId || selectedEmployeeCount === 0}
                >
                  <ArrowRightLeft className="size-4" aria-hidden="true" />
                  Assign selected employees
                </Button>
              </form>
            </Section>

            <GovernancePanel
              title="Quick watchlist"
              items={[
                `${unassignedEmployees.length} contributors still need TL ownership.`,
                `${filteredTlUsers.filter((tl) => (employeesByTl.get(tl.id) ?? []).length >= 8).length} visible TLs are carrying stretched spans.`,
                "Use the same-department pool when you want cleaner operating alignment.",
              ]}
            />
          </aside>
        </div>
      ) : null}

      {activeView === "manager" ? (
        <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1.5fr)_minmax(280px,0.85fr)] gap-4">
          <div className="space-y-4">
            <Section>
              <SectionHeader
                eyebrow="Managers"
                title="Manager oversight roster"
                description="Track manager ownership across TLs and the employee population beneath each reporting line."
              />

              <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400" aria-hidden="true" />
                  <Input
                    aria-label="Search manager roster"
                    value={managerSearch}
                    onChange={(event) => {
                      setManagerSearch(event.target.value);
                      setManagerRosterPage(1);
                    }}
                    placeholder="Search manager, department, division, or employee number"
                    className="pl-9"
                  />
                </div>
                <FieldWrap label="Roster filter">
                  <select
                    value={managerRosterFilter}
                    onChange={(event) => {
                      setManagerRosterFilter(
                        event.target.value as ManagerRosterFilter,
                      );
                      setManagerRosterPage(1);
                    }}
                    className={selectClass}
                  >
                    <option value="all">All managers</option>
                    <option value="active">Only active oversight</option>
                    <option value="unassigned">No TLs yet</option>
                    <option value="stretched">Wide spans</option>
                  </select>
                </FieldWrap>
              </div>

              <div className="space-y-3">
                {filteredManagerUsers.length === 0 ? (
                  <EmptyCard
                    title="No manager records match this view"
                    description="Try a different search or roster filter."
                  />
                ) : (
                  pagedManagerUsers.paginated.map((manager) => {
                    const ownedTls = tlsByManager.get(manager.id) ?? [];
                    const managedEmployees = ownedTls.reduce(
                      (count, tl) => count + (employeesByTl.get(tl.id) ?? []).length,
                      0,
                    );

                    return (
                      <article key={manager.id} className="rounded-xl border border-slate-200/90 dark:border-slate-800 p-4">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <Person
                              name={toTitleCase(manager.name)}
                              secondary={formatMeta(manager)}
                            />
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                              {ownedTls.length === 0
                                ? "No TLs are reporting to this manager yet."
                                : `${managedEmployees} employees roll up through ${ownedTls.length} TLs.`}
                            </p>
                          </div>

                          <div className="flex gap-2">
                            <Badge tone={getManagerBadgeVariant(ownedTls.length)}>
                              {ownedTls.length} TL{ownedTls.length === 1 ? "" : "s"}
                            </Badge>
                            <Badge tone={managedEmployees > 0 ? "accent" : "warning"}>
                              {managedEmployees} employee
                              {managedEmployees === 1 ? "" : "s"}
                            </Badge>
                          </div>
                        </div>

                        <div className="mt-3 space-y-2">
                          {ownedTls.length === 0 ? (
                            <InlineState
                              title="No TLs assigned"
                              description="Use the workbench to attach TLs to this manager."
                            />
                          ) : (
                            ownedTls.map((tl) => (
                              <div key={tl.id} className="flex items-center justify-between gap-3 rounded-lg bg-slate-50/70 dark:bg-slate-800/40 px-3 py-2">
                                <Person
                                  name={toTitleCase(tl.name)}
                                  secondary={`${formatMeta(tl)} · ${(employeesByTl.get(tl.id) ?? []).length} employees`}
                                />
                                <form action={unassignTlFromManagerAction}>
                                  <input
                                    type="hidden"
                                    name="tlId"
                                    value={tl.id}
                                  />
                                  <Button type="submit" size="sm" variant="outline">
                                    Remove
                                  </Button>
                                </form>
                              </div>
                            ))
                          )}
                        </div>
                      </article>
                    );
                  })
                )}
              </div>
              <ListPagination
                page={pagedManagerUsers.currentPage}
                totalPages={pagedManagerUsers.totalPages}
                totalItems={filteredManagerUsers.length}
                rowsPerPage={managerRosterRowsPerPage}
                onPageChange={setManagerRosterPage}
                onRowsPerPageChange={(value) => {
                  setManagerRosterRowsPerPage(value);
                  setManagerRosterPage(1);
                }}
                itemLabel="managers"
              />
            </Section>
          </div>

          <aside className="space-y-4">
            <Section>
              <SectionHeader
                eyebrow="Workbench"
                title="Assign TLs to manager"
                description="Build manager oversight lanes with filtered TL pools."
              />

              <form action={assignTlsToManagerAction} className="space-y-3">
                <FieldWrap label="Manager">
                  <select
                    id="ownership-manager-select"
                    name="managerId"
                    value={selectedManagerId}
                    onChange={(event) => {
                      setSelectedManagerId(event.target.value);
                      setSelectedTlIds([]);
                    }}
                    required
                    className={selectClass}
                  >
                    <option value="">Choose manager</option>
                    {managerUsers.map((manager) => (
                      <option key={manager.id} value={manager.id}>
                        {formatPerson(manager)}
                      </option>
                    ))}
                  </select>
                </FieldWrap>

                <div className="grid grid-cols-2 gap-3">
                  <FieldWrap label="Pool">
                    <select
                      value={tlPoolMode}
                      onChange={(event) => {
                        setTlPoolMode(event.target.value as PoolMode);
                        setTlPoolPage(1);
                      }}
                      className={selectClass}
                    >
                      <option value="unassigned">Only unassigned</option>
                      <option value="all">All TLs</option>
                      <option value="department">Same department</option>
                    </select>
                  </FieldWrap>

                  <FieldWrap label="Search">
                    <Input
                      value={tlPoolSearch}
                      onChange={(event) => {
                        setTlPoolSearch(event.target.value);
                        setTlPoolPage(1);
                      }}
                      placeholder="Search TLs"
                    />
                  </FieldWrap>
                </div>

                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span>{selectedTlCount} selected</span>
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        toggleVisibleSelection(
                          tlPool.map((user) => user.id),
                          selectedTlIds,
                          setSelectedTlIds,
                        )
                      }
                    >
                      Select visible
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setSelectedTlIds([])}
                    >
                      Clear
                    </Button>
                  </div>
                </div>

                <div className="max-h-72 overflow-y-auto space-y-1">
                  {tlPool.length === 0 ? (
                    <InlineState
                      title="No TLs in this pool"
                      description="Adjust the search or pool filter."
                    />
                  ) : (
                    pagedTlPool.paginated.map((tl) => {
                      const checked = selectedTlIds.includes(tl.id);

                      return (
                        <label
                          key={tl.id}
                          className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 cursor-pointer transition-colors ${checked ? "bg-(--frappe-primary-soft)" : "hover:bg-slate-50 dark:hover:bg-slate-800/40"}`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setSelectedTlIds((current) =>
                                current.includes(tl.id)
                                  ? current.filter((value) => value !== tl.id)
                                  : [...current, tl.id],
                              )
                            }
                            className="size-4 rounded border-slate-300 dark:border-slate-600 accent-(--frappe-primary)"
                          />
                          <span className="min-w-0">
                            <strong className="block text-sm font-medium text-slate-800 dark:text-slate-100">{formatPerson(tl)}</strong>
                            <small className="text-xs text-slate-500 dark:text-slate-400">
                              {formatMeta(tl)} ·{" "}
                              {tl.managerId ? "Already supervised" : "Needs manager"}
                            </small>
                          </span>
                        </label>
                      );
                    })
                  )}
                </div>
                <ListPagination
                  page={pagedTlPool.currentPage}
                  totalPages={pagedTlPool.totalPages}
                  totalItems={tlPool.length}
                  rowsPerPage={tlPoolRowsPerPage}
                  onPageChange={setTlPoolPage}
                  onRowsPerPageChange={(value) => {
                    setTlPoolRowsPerPage(value);
                    setTlPoolPage(1);
                  }}
                  itemLabel="TLs in pool"
                  rowsPerPageOptions={[20, 50, 100]}
                />

                {selectedTlIds.map((tlId) => (
                  <input
                    key={tlId}
                    type="hidden"
                    name="tlId"
                    value={tlId}
                  />
                ))}

                <Button
                  type="submit"
                  disabled={!selectedManagerId || selectedTlCount === 0}
                >
                  <ArrowRightLeft className="size-4" aria-hidden="true" />
                  Assign selected TLs
                </Button>
              </form>
            </Section>

            <GovernancePanel
              title="Oversight watchlist"
              items={[
                `${unassignedTls.length} TLs still need a reporting manager.`,
                `${filteredManagerUsers.filter((manager) => (tlsByManager.get(manager.id) ?? []).length >= 4).length} visible managers are carrying broad oversight spans.`,
                "Use same-department filters when you want clearer functional supervision lines.",
              ]}
            />
          </aside>
        </div>
      ) : null}

      {activeView === "departments" ? (
        <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1.5fr)_minmax(280px,0.85fr)] gap-4">
          <div className="space-y-4">
            <Section>
              <SectionHeader
                eyebrow="Alignment"
                title="Department and division reporting map"
                description="Check whether every department has leadership coverage, employees, and division framing."
              />

              <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400" aria-hidden="true" />
                  <Input
                    aria-label="Search departments"
                    value={departmentSearch}
                    onChange={(event) => {
                      setDepartmentSearch(event.target.value);
                      setDepartmentTablePage(1);
                    }}
                    placeholder="Search departments, divisions, or people"
                    className="pl-9"
                  />
                </div>
                <FieldWrap label="Coverage">
                  <select
                    value={departmentFilter}
                    onChange={(event) => {
                      setDepartmentFilter(
                        event.target.value as DepartmentFilter,
                      );
                      setDepartmentTablePage(1);
                    }}
                    className={selectClass}
                  >
                    <option value="all">All departments</option>
                    <option value="gaps">Needs attention</option>
                    <option value="healthy">Healthy only</option>
                  </select>
                </FieldWrap>
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-200/90 dark:border-slate-800">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-200/90 dark:border-slate-800">
                      <th className="px-4 py-2.5">Department</th>
                      <th className="px-4 py-2.5">Managers</th>
                      <th className="px-4 py-2.5">Team leads</th>
                      <th className="px-4 py-2.5">Contributors</th>
                      <th className="px-4 py-2.5">Divisions</th>
                      <th className="px-4 py-2.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredDepartments.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-4 py-8 text-center text-xs italic text-slate-500 dark:text-slate-400">
                          No departments match this view.
                        </td>
                      </tr>
                    ) : (
                      pagedDepartmentsTable.paginated.map((department) => {
                        const departmentUsers =
                          usersByDepartment.get(department.id) ?? [];
                        const departmentDivisions =
                          divisionsByDepartment.get(department.id) ?? [];
                        const managers = departmentUsers.filter((user) =>
                          user.roles.includes("Manager"),
                        );
                        const tls = departmentUsers.filter((user) =>
                          user.roles.includes("TL"),
                        );
                        const contributors = departmentUsers.filter(
                          (user) =>
                            !user.roles.some((role) =>
                              leadershipExclusions.has(role),
                            ),
                        );
                        const isHealthy =
                          managers.length > 0 &&
                          tls.length > 0 &&
                          departmentDivisions.length > 0;

                        return (
                          <tr key={department.id}>
                            <td className="px-4 py-2.5">
                              <div className="space-y-0.5">
                                <strong className="text-slate-800 dark:text-slate-100">{department.name}</strong>
                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                  {departmentDivisions.length === 0
                                    ? "Division framing pending"
                                    : departmentDivisions
                                        .map((division) => division.name)
                                        .join(", ")}
                                </p>
                              </div>
                            </td>
                            <td className="px-4 py-2.5 text-slate-700 dark:text-slate-300">
                              {renderNames(managers, "No managers")}
                            </td>
                            <td className="px-4 py-2.5 text-slate-700 dark:text-slate-300">{renderNames(tls, "No TLs")}</td>
                            <td className="px-4 py-2.5 text-slate-700 dark:text-slate-300">
                              {contributors.length} employee
                              {contributors.length === 1 ? "" : "s"}
                            </td>
                            <td className="px-4 py-2.5 text-slate-700 dark:text-slate-300">
                              {departmentDivisions.length === 0
                                ? "No divisions"
                                : `${departmentDivisions.length} division${
                                    departmentDivisions.length === 1 ? "" : "s"
                                  }`}
                            </td>
                            <td className="px-4 py-2.5">
                              <Badge tone={isHealthy ? "success" : "warning"}>
                                {isHealthy ? "Aligned" : "Needs attention"}
                              </Badge>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
              <ListPagination
                page={pagedDepartmentsTable.currentPage}
                totalPages={pagedDepartmentsTable.totalPages}
                totalItems={filteredDepartments.length}
                rowsPerPage={departmentTableRowsPerPage}
                onPageChange={setDepartmentTablePage}
                onRowsPerPageChange={(value) => {
                  setDepartmentTableRowsPerPage(value);
                  setDepartmentTablePage(1);
                }}
                itemLabel="departments"
              />
            </Section>
          </div>

          <aside className="space-y-4">
            <GovernancePanel
              title="Department governance"
              items={[
                `${departmentsWithGaps.length} departments are missing either a manager, a TL, or a division layer.`,
                `${departments.filter((department) => (divisionsByDepartment.get(department.id) ?? []).length === 0).length} departments have no divisions yet.`,
                "Entity-aware filtering and visible reporting layers were taken from current Zoho People structure guidance published on Monday, August 24, 2026.",
              ]}
            />

            <Section>
              <SectionHeader
                eyebrow="Coverage"
                title="Department exception summary"
                description="Use this watchlist while finishing structural cleanup."
              />

              <div className="space-y-2">
                {departmentsWithGaps.length === 0 ? (
                  <InlineState
                    title="No department gaps"
                    description="Every department currently has leadership coverage and structure layers."
                  />
                ) : (
                  departmentsWithGaps.map((department) => (
                    <div
                      key={department.id}
                      className="flex items-center justify-between gap-3 rounded-lg bg-slate-50/70 dark:bg-slate-800/40 px-3 py-2"
                    >
                      <div>
                        <strong className="text-sm text-slate-800 dark:text-slate-100">{department.name}</strong>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {describeDepartmentGap(
                            department,
                            usersByDepartment,
                            divisionsByDepartment,
                          )}
                        </p>
                      </div>
                      <Badge tone="warning">Gap</Badge>
                    </div>
                  ))
                )}
              </div>
            </Section>
          </aside>
        </div>
      ) : null}
    </div>
  );
}

function ViewTab({
  active,
  label,
  onClick,
}: {
  active: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      className={`rounded-full border px-4 py-2 text-sm transition-colors ${
        active
          ? "border-(--frappe-primary-soft-border) bg-(--frappe-primary) text-white"
          : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-(--frappe-primary-soft-border)"
      }`}
      onClick={onClick}
    >
      {label}
    </button>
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

function Alert({ tone, children }: { tone: "success" | "warning"; children: React.ReactNode }) {
  const cls = tone === "success"
    ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400"
    : "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400";
  return <div className={`rounded-lg px-3 py-2 text-sm leading-relaxed ${cls}`}>{children}</div>;
}

function OverviewCard({
  detail,
  icon,
  title,
  tone,
  value,
}: {
  detail: string;
  icon: React.ReactNode;
  title: string;
  tone: "accent" | "success" | "warning";
  value: number;
}) {
  return (
    <article className="rounded-xl border border-slate-200/90 dark:border-slate-800 p-4">
      <div className="flex items-center justify-between mb-2">
        <span className="text-slate-400">{icon}</span>
        <Badge tone={tone}>{title}</Badge>
      </div>
      <strong className="text-2xl font-bold text-slate-800 dark:text-slate-100">{value}</strong>
      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{detail}</p>
    </article>
  );
}

function ExceptionCard({
  emptyMessage,
  items,
  title,
  value,
}: {
  emptyMessage: string;
  items: Array<{ key: string; label: string; meta: string }>;
  title: string;
  value: number;
}) {
  return (
    <article className="rounded-xl border border-slate-200/90 dark:border-slate-800 p-4">
      <div className="flex items-start justify-between gap-2 mb-3">
        <div>
          <strong className="text-sm text-slate-800 dark:text-slate-100">{title}</strong>
          <p className="text-xs text-slate-500 dark:text-slate-400">{value} open items</p>
        </div>
        <Badge tone={value === 0 ? "success" : "warning"}>
          {value === 0 ? "Clear" : "Open"}
        </Badge>
      </div>

      <div className="space-y-2 max-h-48 overflow-y-auto">
        {items.length === 0 ? (
          <InlineState title="Nothing pending" description={emptyMessage} />
        ) : (
          items.map((item) => (
            <div key={item.key} className="rounded-lg bg-slate-50/70 dark:bg-slate-800/40 px-3 py-2">
              <strong className="text-sm text-slate-800 dark:text-slate-100">{item.label}</strong>
              <p className="text-xs text-slate-500 dark:text-slate-400">{item.meta}</p>
            </div>
          ))
        )}
      </div>
    </article>
  );
}

function GovernancePanel({
  items,
  title,
}: {
  items: string[];
  title: string;
}) {
  return (
    <Section>
      <SectionHeader
        eyebrow="Governance"
        title={title}
        description="Keep structure, reporting, and operational ownership synchronized."
      />

      <div className="space-y-2">
        {items.map((item, index) => (
          <div key={item} className="flex gap-3 rounded-lg bg-slate-50/70 dark:bg-slate-800/40 px-3 py-2">
            <span className="text-xs font-semibold text-(--frappe-primary) shrink-0">{String(index + 1).padStart(2, "0")}</span>
            <p className="text-xs text-slate-600 dark:text-slate-300">{item}</p>
          </div>
        ))}
      </div>
    </Section>
  );
}

function InlineState({
  description,
  title,
}: {
  description: string;
  title: string;
}) {
  return (
    <div className="flex flex-col items-center gap-3 py-4 text-center">
      <ShieldCheck className="size-6 text-emerald-500" aria-hidden="true" />
      <div>
        <strong className="text-sm text-slate-800 dark:text-slate-100">{title}</strong>
        <p className="text-xs text-slate-500 dark:text-slate-400">{description}</p>
      </div>
    </div>
  );
}

function EmptyCard({
  description,
  title,
}: {
  description: string;
  title: string;
}) {
  return (
    <div className="flex flex-col items-center gap-2 py-10 text-center text-slate-500 dark:text-slate-400">
      <Network className="size-6" aria-hidden="true" />
      <div>
        <strong className="text-sm text-slate-800 dark:text-slate-100">{title}</strong>
        <p className="text-xs">{description}</p>
      </div>
    </div>
  );
}

function toTitleCase(value?: string | null) {
  if (!value) return "";
  return value.replace(
    /\w\S*/g,
    (segment) => segment.charAt(0).toUpperCase() + segment.slice(1).toLowerCase(),
  );
}

function formatPerson(user: OwnershipUser) {
  const prefix = user.employeeNumber ? `${user.employeeNumber} - ` : "";
  return `${prefix}${toTitleCase(user.name)}`;
}

function formatMeta(user: OwnershipUser) {
  return [user.departmentName, user.divisionName, user.designation]
    .filter(Boolean)
    .map((value) => toTitleCase(value))
    .join(" · ");
}

function matchesQuery(values: Array<string | null | undefined>, query: string) {
  if (!query) return true;
  return values.some((value) => (value ?? "").toLowerCase().includes(query));
}

function toggleVisibleSelection(
  visibleIds: string[],
  currentIds: string[],
  setValue: (value: string[]) => void,
) {
  const allVisibleSelected =
    visibleIds.length > 0 && visibleIds.every((id) => currentIds.includes(id));

  if (allVisibleSelected) {
    setValue(currentIds.filter((id) => !visibleIds.includes(id)));
    return;
  }

  const next = new Set(currentIds);
  for (const id of visibleIds) next.add(id);
  setValue(Array.from(next));
}

function getTlBadgeVariant(count: number): BadgeTone {
  if (count === 0) return "warning";
  if (count >= 8) return "accent";
  return "success";
}

function getManagerBadgeVariant(count: number): BadgeTone {
  if (count === 0) return "warning";
  if (count >= 4) return "accent";
  return "success";
}

function renderNames(users: OwnershipUser[], emptyMessage: string) {
  if (users.length === 0) return emptyMessage;
  return users.map((user) => toTitleCase(user.name)).join(", ");
}

function describeDepartmentGap(
  department: OwnershipDepartment,
  usersByDepartment: Map<string, OwnershipUser[]>,
  divisionsByDepartment: Map<string, OwnershipDivision[]>,
) {
  const departmentUsers = usersByDepartment.get(department.id) ?? [];
  const divisions = divisionsByDepartment.get(department.id) ?? [];
  const concerns: string[] = [];

  if (!departmentUsers.some((user) => user.roles.includes("Manager"))) {
    concerns.push("manager missing");
  }
  if (!departmentUsers.some((user) => user.roles.includes("TL"))) {
    concerns.push("TL missing");
  }
  if (divisions.length === 0) {
    concerns.push("division framing missing");
  }

  return concerns.length > 0 ? concerns.join(", ") : "No gaps";
}
