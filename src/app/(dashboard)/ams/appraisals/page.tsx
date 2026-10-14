import { PerformanceTableRow } from "@/modules/performance/components/performance-workspace";
import {
  PerformanceSummary,
  PerformanceSummaryGrid,
  PerformanceSection,
  PerformanceSectionHeader,
} from "@/modules/performance/components/performance-workspace";
import Link from "next/link";
import {
  CalendarClock,
  ChevronRight,
  ClipboardCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { redirect } from "next/navigation";
import {
  OperationalDataTableWrap,
  OperationalTable,
  OperationalTableCell,
  OperationalTableEmpty,
  OperationalTableHead,
} from "@/components/data-display/operational-data-table";
import { getSession } from "@/lib/auth";
import { getNow } from "@/lib/clock";
import { can, requirePermission } from "@/lib/rbac";
import {
  listAppraisals,
  listAppraisalEligibleUsers,
  listCycles,
  listDueAppraisals,
} from "@/modules/ams/service";
import {
  EligibleAppraisalFilterMenu,
  InProgressFilterMenu,
} from "./appraisal-filters-menu";
import { DueThisMonthRow } from "./due-this-month-row";

type Appraisals = Awaited<ReturnType<typeof listAppraisals>>;
type Cycles = Awaited<ReturnType<typeof listCycles>>;

function StatusChip({
  className,
  children,
}: {
  className: string;
  children: import("react").ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold border border-transparent ${className}`}
    >
      {children}
    </span>
  );
}

const STAGE_COLOR: Record<string, string> = {
  DUE_NOTIFIED: "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300",
  REVIEWERS_ASSIGNED: "bg-(--frappe-primary-soft)/10 text-(--frappe-primary-strong)",
  SELF_ASSESSMENT_OPEN: "bg-(--frappe-primary-soft)/10 text-(--frappe-primary-strong)",
  REVIEWER_RATING: "bg-(--frappe-primary-soft)/10 text-(--frappe-primary-strong)",
  MANAGEMENT_REVIEW: "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300",
  MEETING_PENDING: "bg-(--frappe-primary-soft)/10 text-(--frappe-primary-strong)",
  MEETING_LIVE: "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300",
  HIKE_FINALISATION: "bg-(--frappe-primary-soft)/10 text-(--frappe-primary-strong)",
  CLOSED: "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400",
};

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const dueDateFormatter = new Intl.DateTimeFormat("en-IN", { timeZone: "UTC" });

function parseDueMonth(
  value: string | undefined,
  fallbackYear: number,
  fallbackMonth: number,
) {
  if (!value) return { year: fallbackYear, month: fallbackMonth };

  const match = value.match(/^(\d{4})-(\d{2})$/);
  if (!match) return { year: fallbackYear, month: fallbackMonth };

  const [, rawYear, rawMonth] = match;
  const year = Number(rawYear);
  const month = Number(rawMonth) - 1;

  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    month < 0 ||
    month > 11
  ) {
    return { year: fallbackYear, month: fallbackMonth };
  }

  return { year, month };
}

export default async function AppraisalsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const session = await getSession();
  if (!session) redirect("/login");

  // Reviewer-panel managers manage appraisals; Director / Management see all as observers.
  const [canManageAppraisals, canObserveAppraisals] = await Promise.all([
    can(session.user.id, "ams.appraisal.assign_reviewers"),
    can(session.user.id, "ams.appraisal.view_all"),
  ]);
  if (!canManageAppraisals && !canObserveAppraisals) {
    await requirePermission(session.user.id, "ams.appraisal.assign_reviewers");
  }

  const sp = await searchParams;
  const now = await getNow();
  const defaultYear = now.getFullYear();
  const defaultMonth = now.getMonth();
  const isDueFilterApplied = Boolean(sp.dueMonth);
  const { year, month } = parseDueMonth(sp.dueMonth, defaultYear, defaultMonth);

  const [appraisals, cycles, dueThisMonthRows, eligibleDueRows, allEmployees] =
    await Promise.all([
      listAppraisals(session.user.orgId!, {
        cycleId: sp.cycleId,
        stage: sp.stage,
      }),
      listCycles(session.user.orgId!),
      listDueAppraisals(session.user.orgId!, defaultYear, defaultMonth),
      isDueFilterApplied
        ? listDueAppraisals(session.user.orgId!, year, month)
        : Promise.resolve([]),
      listAppraisalEligibleUsers(session.user.orgId!),
    ]);

  const dueThisMonthRowsSafe = dueThisMonthRows.map((row) => ({
    ...row,
    dueDate: row.dueDate.toISOString(),
  }));
  const eligibleDueRowsSafe = eligibleDueRows.map((row) => ({
    ...row,
    dueDate: row.dueDate.toISOString(),
  }));
  const allEmployeesRows = allEmployees.map((user) => ({
    employeeId: user.id,
    employeeName: user.name,
    designation: user.designation,
    department: user.department?.name ?? null,
    dueDate: null,
    kind: null,
    appraisalId: null,
  }));
  const eligibleRowsToShow = isDueFilterApplied
    ? eligibleDueRowsSafe
    : allEmployeesRows;
  const activeCycles = (cycles as Cycles).filter((cycle) => cycle.status === "ACTIVE").length;

  return (
    <div className="space-y-8">
      <PerformanceSummaryGrid>
        <PerformanceSummary
          icon={<CalendarClock aria-hidden="true" />}
          label="Due this month"
          value={dueThisMonthRowsSafe.length}
          detail={`Items scheduled for ${MONTH_NAMES[defaultMonth]} ${defaultYear}`}
        />
        <PerformanceSummary
          icon={<ClipboardCheck aria-hidden="true" />}
          label="In progress"
          value={appraisals.length}
          detail="Appraisals currently moving through review stages"
        />
        <PerformanceSummary
          icon={<Users aria-hidden="true" />}
          label={isDueFilterApplied ? "Eligible employees" : "Visible employees"}
          value={eligibleRowsToShow.length}
          detail={
            isDueFilterApplied
              ? `Employees eligible in ${MONTH_NAMES[month]} ${year}`
              : "Employees available for appraisal readiness review"
          }
        />
        <PerformanceSummary
          icon={<Sparkles aria-hidden="true" />}
          label="Active cycles"
          value={activeCycles}
          detail="Cycle configurations currently driving appraisal flow"
        />
      </PerformanceSummaryGrid>

      <PerformanceSection>
        <PerformanceSectionHeader
          eyebrow="Urgent workload"
          title="Due this month"
          description={`Appraisal items due in ${MONTH_NAMES[defaultMonth]} ${defaultYear}.`}
          actions={
            dueThisMonthRowsSafe.length > 0 ? (
              <StatusChip className="bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300">
                {dueThisMonthRowsSafe.length} due
              </StatusChip>
            ) : undefined
          }
        />
        <OperationalDataTableWrap>
          <OperationalTable>
            <thead>
              <PerformanceTableRow>
                {[
                  "Employee",
                  "Designation",
                  "Department",
                  "Type",
                  "Due Date",
                  "",
                ].map((header) => (
                  <OperationalTableHead key={header}>{header}</OperationalTableHead>
                ))}
              </PerformanceTableRow>
            </thead>
            <tbody>
              {dueThisMonthRowsSafe.length === 0 ? (
                <OperationalTableEmpty colSpan={6} className="py-6 text-sm">
                  No appraisals due this month.
                </OperationalTableEmpty>
              ) : (
                dueThisMonthRowsSafe.map((row) => (
                  <DueThisMonthRow
                    key={`${row.employeeId}-${row.kind}-${row.dueDate}`}
                    row={row}
                  />
                ))
              )}
            </tbody>
          </OperationalTable>
        </OperationalDataTableWrap>
      </PerformanceSection>

      <PerformanceSection>
        <PerformanceSectionHeader
          eyebrow="Live workflow"
          title="In progress"
          description="Track open appraisals and move each record through its active stage."
          actions={
            <InProgressFilterMenu
              cycles={cycles as Cycles}
              stageOptions={Object.keys(STAGE_COLOR)}
            />
          }
        />

        {sp.cycleId || sp.stage ? (
          <div className="flex flex-wrap gap-2 px-4 sm:px-6">
            {sp.cycleId ? (
              <StatusChip className="bg-(--frappe-primary-soft)/10 text-(--frappe-primary-strong)">
                Cycle:{" "}
                {(cycles as Cycles).find((cycle) => cycle.id === sp.cycleId)
                  ?.name ?? "Selected"}
              </StatusChip>
            ) : null}
            {sp.stage ? (
              <StatusChip className="bg-(--frappe-primary-soft)/10 text-(--frappe-primary-strong)">
                Stage: {sp.stage.replace(/_/g, " ")}
              </StatusChip>
            ) : null}
          </div>
        ) : null}

        <OperationalDataTableWrap>
          <OperationalTable>
            <thead>
              <PerformanceTableRow>
                {["Employee", "Cycle", "Stage", "Due Date", ""].map((header) => (
                  <OperationalTableHead key={header}>{header}</OperationalTableHead>
                ))}
              </PerformanceTableRow>
            </thead>
            <tbody>
              {appraisals.length === 0 ? (
                <OperationalTableEmpty colSpan={5}>
                  No appraisals found.
                </OperationalTableEmpty>
              ) : (
                (appraisals as Appraisals).map((appraisal) => (
                  <tr key={appraisal.id}>
                    <OperationalTableCell className="px-0 py-0">
                      <Link
                        href={
                          appraisal.stage === "DUE_NOTIFIED"
                            ? `/ams/appraisals/assign/${appraisal.employee.id}`
                            : `/ams/appraisals/${appraisal.id}`
                        }
                        className="block px-5 py-3.5 font-medium text-slate-900 dark:text-slate-100"
                      >
                        <span>{appraisal.employee.name}</span>
                      </Link>
                    </OperationalTableCell>
                    <OperationalTableCell className="text-slate-500 dark:text-slate-400">
                      {appraisal.cycle.name}
                    </OperationalTableCell>
                    <OperationalTableCell>
                      <StatusChip
                        className={
                          STAGE_COLOR[appraisal.stage] ??
                          "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
                        }
                      >
                        {appraisal.stage.replace(/_/g, " ")}
                      </StatusChip>
                    </OperationalTableCell>
                    <OperationalTableCell className="text-slate-500 dark:text-slate-400">
                      {dueDateFormatter.format(new Date(appraisal.dueDate))}
                    </OperationalTableCell>
                    <OperationalTableCell className="text-right">
                      <Link
                        href={
                          appraisal.stage === "DUE_NOTIFIED"
                            ? `/ams/appraisals/assign/${appraisal.employee.id}`
                            : `/ams/appraisals/${appraisal.id}`
                        }
                        aria-label={`${appraisal.stage === "DUE_NOTIFIED" ? "Assign reviewers for" : "Manage"} ${appraisal.employee.name}`}
                        className="inline-flex text-slate-400 transition-colors hover:text-(--frappe-primary-strong)"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </Link>
                    </OperationalTableCell>
                  </tr>
                ))
              )}
            </tbody>
          </OperationalTable>
        </OperationalDataTableWrap>
      </PerformanceSection>

      <PerformanceSection>
        <PerformanceSectionHeader
          eyebrow="Appraisal readiness"
          title={isDueFilterApplied ? "Eligible for appraisal" : "All employees"}
          description={
            isDueFilterApplied
              ? `Eligibility view for ${MONTH_NAMES[month]} ${year}.`
              : "Company directory with appraisal-ready employees."
          }
          actions={<EligibleAppraisalFilterMenu />}
        />

        {eligibleRowsToShow.length > 0 ? (
          <div className="px-4 sm:px-6">
            <StatusChip className="bg-(--frappe-primary-soft)/10 text-(--frappe-primary-strong)">
              {eligibleRowsToShow.length} visible
            </StatusChip>
          </div>
        ) : null}

        <OperationalDataTableWrap>
          <OperationalTable>
            <thead>
              <PerformanceTableRow>
                {[
                  "Employee",
                  "Designation",
                  "Department",
                  "Type",
                  "Due Date",
                  "",
                ].map((header) => (
                  <OperationalTableHead key={header}>{header}</OperationalTableHead>
                ))}
              </PerformanceTableRow>
            </thead>
            <tbody>
              {eligibleRowsToShow.length === 0 ? (
                <OperationalTableEmpty colSpan={6} className="py-6 text-sm">
                  {isDueFilterApplied
                    ? `No employees are eligible for appraisal in ${MONTH_NAMES[month]} ${year}.`
                    : "No active employees found."}
                </OperationalTableEmpty>
              ) : (
                eligibleRowsToShow.map((row) => (
                  <DueThisMonthRow
                    key={`${row.employeeId}-${row.dueDate ?? "all"}`}
                    row={row}
                  />
                ))
              )}
            </tbody>
          </OperationalTable>
        </OperationalDataTableWrap>
      </PerformanceSection>
    </div>
  );
}
