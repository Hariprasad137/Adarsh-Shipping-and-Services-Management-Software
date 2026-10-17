"use client";

import Link from "next/link";
import { Fragment, useMemo, useState } from "react";
import {
  ArrowUpRight,
  ChevronDown,
  ChevronRight,
  FileText,
  IndianRupee,
  TrendingUp,
  Users,
} from "lucide-react";
import {
  OperationalDataTableWrap,
  OperationalTable,
  OperationalTableCell,
  OperationalTableEmpty,
  OperationalTableHead,
} from "@/components/data-display/operational-data-table";
import { Input } from "@/components/ui/input";
import { ListPagination, paginate } from "@/components/data-display/list-pagination";
import type {
  SalaryRevisionStats,
  SalaryRevisionSummary,
} from "@/modules/hrms/salary-revisions-shared";
import {
  formatINR,
  formatPercent,
} from "@/modules/hrms/salary-revisions-shared";
import { ProposeRevisionControl } from "@/modules/payroll/components/propose-revision-control";
import { useCan } from "@/lib/caps-context";

const reviseButtonClassName =
  "inline-flex items-center rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300 transition-colors hover:border-(--frappe-primary-soft-border) hover:text-(--frappe-primary)";

type StatusFilter = "ALL" | "APPROVED" | "PENDING" | "REJECTED";
type SortMode = "LATEST" | "EMPLOYEE";

const STATUS_BADGE_CLASS: Record<StatusFilter | "UNKNOWN", string> = {
  ALL: "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300",
  APPROVED: "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400",
  PENDING: "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400",
  REJECTED: "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400",
  UNKNOWN: "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300",
};

function StatusBadge({ status, children }: { status: StatusFilter | "UNKNOWN"; children: React.ReactNode }) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${STATUS_BADGE_CLASS[status]}`}>
      {children}
    </span>
  );
}

function StatsCard({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-5">
      <div className="flex items-start justify-between">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-(--frappe-primary-soft)">
          {icon}
        </div>
        <ArrowUpRight className="size-4 text-slate-400" />
      </div>
      <div className="mt-4">
        <p className="text-2xl font-bold text-slate-800 dark:text-slate-100">{value}</p>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{label}</p>
      </div>
    </div>
  );
}

export function SalaryRevisionsClient({
  initialEmployeeId,
  stats,
  summaries,
}: {
  initialEmployeeId?: string;
  stats: SalaryRevisionStats;
  summaries: SalaryRevisionSummary[];
}) {
  const canManageSalary = useCan("hrms.salary.manage");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [sortMode, setSortMode] = useState<SortMode>("LATEST");
  const [search, setSearch] = useState("");
  const [expandedEmployeeId, setExpandedEmployeeId] = useState(
    initialEmployeeId ?? "",
  );
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(25);
  const hasActiveCriteria =
    statusFilter !== "ALL" || sortMode !== "LATEST" || search.trim().length > 0;

  function clearCriteria() {
    setStatusFilter("ALL");
    setSortMode("LATEST");
    setSearch("");
    setExpandedEmployeeId("");
  }

  const filteredSummaries = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();
    const next = summaries.filter((summary) => {
      const matchesStatus =
        statusFilter === "ALL" ||
        summary.latestRevision?.status === statusFilter;
      if (!matchesStatus) return false;

      if (!normalizedSearch) return true;
      return (
        summary.employeeName.toLowerCase().includes(normalizedSearch) ||
        summary.employeeNumber.toLowerCase().includes(normalizedSearch) ||
        (summary.departmentName ?? "").toLowerCase().includes(normalizedSearch)
      );
    });

    if (sortMode === "EMPLOYEE") {
      return [...next].sort((left, right) => {
        const leftNum = Number(left.employeeNumber);
        const rightNum = Number(right.employeeNumber);
        if (
          Number.isFinite(leftNum) &&
          Number.isFinite(rightNum) &&
          leftNum !== rightNum
        ) {
          return leftNum - rightNum;
        }
        return left.employeeName.localeCompare(right.employeeName);
      });
    }

    return [...next].sort(
      (left, right) =>
        (right.latestRevision?.effectiveSort ?? 0) -
        (left.latestRevision?.effectiveSort ?? 0),
    );
  }, [search, sortMode, statusFilter, summaries]);

  const { totalPages, currentPage, paginated: paginatedSummaries } = paginate(
    filteredSummaries,
    page,
    rowsPerPage,
  );

  return (
    <div className="space-y-4">
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <StatsCard
          icon={<IndianRupee className="size-5 text-(--frappe-primary)" strokeWidth={1.9} />}
          label="Total revisions"
          value={String(stats.totalRevisions)}
        />
        <StatsCard
          icon={<Users className="size-5 text-(--frappe-primary)" strokeWidth={1.9} />}
          label="Employees"
          value={String(stats.employees)}
        />
        <StatsCard
          icon={<FileText className="size-5 text-(--frappe-primary)" strokeWidth={1.9} />}
          label="Approved"
          value={String(stats.approved)}
        />
        <StatsCard
          icon={<TrendingUp className="size-5 text-amber-500" strokeWidth={1.9} />}
          label="Pending"
          value={String(stats.pending)}
        />
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="flex flex-col gap-3 p-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            {(["ALL", "APPROVED", "PENDING", "REJECTED"] as const).map(
              (status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`rounded-full border px-4 py-2 text-sm transition-colors ${
                    statusFilter === status
                      ? "border-(--frappe-primary-soft-border) bg-(--frappe-primary) text-white"
                      : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-(--frappe-primary-soft-border)"
                  }`}
                >
                  {status === "ALL"
                    ? "All"
                    : `${status.charAt(0)}${status.slice(1).toLowerCase()}`}
                </button>
              ),
            )}
            <button
              type="button"
              onClick={() =>
                setSortMode((current) =>
                  current === "LATEST" ? "EMPLOYEE" : "LATEST",
                )
              }
              className="rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-sm text-slate-600 dark:text-slate-300 transition-colors hover:border-(--frappe-primary-soft-border)"
            >
              {sortMode === "LATEST" ? "Latest first" : "By Emp #"}
            </button>
            <button
              type="button"
              onClick={clearCriteria}
              disabled={!hasActiveCriteria}
              className="rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-sm text-slate-600 dark:text-slate-300 transition-colors hover:border-(--frappe-primary-soft-border) disabled:cursor-not-allowed disabled:opacity-50"
            >
              Clear criteria
            </button>
          </div>
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search employee, emp #, or department"
            className="w-full lg:max-w-sm"
          />
        </div>

        <OperationalDataTableWrap>
          <OperationalTable className="w-full border-0 border-t border-slate-200/90 dark:border-slate-800">
            <thead>
              <tr>
                <OperationalTableHead>EMP ID</OperationalTableHead>
                <OperationalTableHead>NAME</OperationalTableHead>
                <OperationalTableHead>DEPARTMENT</OperationalTableHead>
                <OperationalTableHead>EFFECTIVE</OperationalTableHead>
                <OperationalTableHead>REVISED CTC</OperationalTableHead>
                <OperationalTableHead>REV %</OperationalTableHead>
                <OperationalTableHead>STATUS</OperationalTableHead>
                <OperationalTableHead className="text-right">ACTION</OperationalTableHead>
              </tr>
            </thead>
            <tbody>
              {filteredSummaries.length === 0 ? (
                <OperationalTableEmpty colSpan={8}>
                  No salary revisions match the current filters.
                </OperationalTableEmpty>
              ) : (
                paginatedSummaries.map((summary) => {
                  const latest = summary.latestRevision;
                  const hasHistory = summary.revisions.length > 1;
                  const isExpanded = expandedEmployeeId === summary.userId;
                  const pastRevisions = summary.revisions.slice(1);
                  const status = (latest?.status ?? "UNKNOWN") as StatusFilter | "UNKNOWN";

                  return (
                    <Fragment key={summary.userId}>
                      <tr>
                        <OperationalTableCell className="font-medium text-slate-800 dark:text-slate-100">
                          {summary.employeeNumber}
                        </OperationalTableCell>
                        {hasHistory ? (
                          <OperationalTableCell>
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedEmployeeId((current) =>
                                  current === summary.userId
                                    ? ""
                                    : summary.userId,
                                )
                              }
                              className="block min-w-0 text-left"
                            >
                              <div className="min-w-0 space-y-0.5">
                                <p className="font-medium text-slate-800 dark:text-slate-100">
                                  {summary.employeeName}
                                </p>
                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                  {summary.designation ?? "-"}
                                </p>
                              </div>
                            </button>
                          </OperationalTableCell>
                        ) : (
                          <OperationalTableCell className="p-0">
                            <Link
                              href={`/hrms/employees/${summary.userId}`}
                              className="block min-w-0 px-4 py-3"
                            >
                              <div className="space-y-0.5">
                                <p className="font-medium text-slate-800 dark:text-slate-100">
                                  {summary.employeeName}
                                </p>
                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                  {summary.designation ?? "-"}
                                </p>
                              </div>
                            </Link>
                          </OperationalTableCell>
                        )}
                        <OperationalTableCell className="text-slate-500 dark:text-slate-400">
                          {summary.departmentName ?? "-"}
                        </OperationalTableCell>
                        <OperationalTableCell className="text-slate-500 dark:text-slate-400">
                          {latest?.effectiveLabel ?? "-"}
                        </OperationalTableCell>
                        <OperationalTableCell className="font-semibold text-slate-800 dark:text-slate-100">
                          {formatINR(latest?.revisedCtcAnnual ?? null)}
                        </OperationalTableCell>
                        <OperationalTableCell className="font-medium text-emerald-600 dark:text-emerald-400">
                          {formatPercent(latest?.revisionPercent ?? null)}
                        </OperationalTableCell>
                        <OperationalTableCell>
                          <StatusBadge status={status}>{latest?.statusLabel ?? "Unknown"}</StatusBadge>
                        </OperationalTableCell>
                        <OperationalTableCell className="text-right">
                          <div className="flex items-center justify-end gap-2">
                            {canManageSalary ? (
                              <ProposeRevisionControl
                                employeeId={summary.userId}
                                currentCtc={summary.currentCtcAnnual ?? 0}
                                currentComponents={summary.currentComponents}
                                triggerLabel="Revise"
                                triggerClassName={reviseButtonClassName}
                              />
                            ) : null}
                            {hasHistory ? (
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedEmployeeId((current) =>
                                    current === summary.userId
                                      ? ""
                                      : summary.userId,
                                  )
                                }
                                className="inline-flex text-slate-400 transition-colors hover:text-(--frappe-primary)"
                                aria-label={
                                  isExpanded
                                    ? `Collapse revisions for ${summary.employeeName}`
                                    : `Expand revisions for ${summary.employeeName}`
                                }
                              >
                                {isExpanded ? (
                                  <ChevronDown className="size-4" />
                                ) : (
                                  <ChevronRight className="size-4" />
                                )}
                              </button>
                            ) : (
                              <Link
                                href={`/hrms/employees/${summary.userId}`}
                                className="inline-flex text-slate-400 transition-colors hover:text-(--frappe-primary)"
                                aria-label={`View ${summary.employeeName}`}
                              >
                                <ChevronRight className="size-4" />
                              </Link>
                            )}
                          </div>
                        </OperationalTableCell>
                      </tr>
                      {isExpanded && hasHistory ? (
                        <tr className="bg-slate-50/60 dark:bg-slate-800/30">
                          <td colSpan={8} className="px-5 py-4">
                            <div className="space-y-4">
                              <div className="flex items-center justify-between gap-3">
                                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                  Revision History
                                </p>
                                <Link
                                  href={`/hrms/employees/${summary.userId}`}
                                  className="inline-flex text-sm font-medium text-(--frappe-primary) transition-colors hover:text-(--frappe-primary-hover)"
                                >
                                  View employee
                                </Link>
                              </div>
                              <div className="grid gap-3">
                                {pastRevisions.map((revision) => {
                                  const revisionStatus = (revision.status ?? "UNKNOWN") as StatusFilter | "UNKNOWN";
                                  return (
                                    <div
                                      key={revision.id}
                                      className="grid gap-3 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-4 md:grid-cols-4"
                                    >
                                      <div>
                                        <p className="text-xs text-slate-500 dark:text-slate-400">Effective</p>
                                        <p className="mt-1 font-medium text-slate-800 dark:text-slate-100">
                                          {revision.effectiveLabel}
                                        </p>
                                        <p className="text-xs text-slate-500 dark:text-slate-400">
                                          Payout {revision.payoutLabel}
                                        </p>
                                      </div>
                                      <div>
                                        <p className="text-xs text-slate-500 dark:text-slate-400">
                                          Gross / Revised Gross
                                        </p>
                                        <p className="mt-1 font-medium text-slate-800 dark:text-slate-100">
                                          {formatINR(revision.grossAnnual)} to{" "}
                                          {formatINR(revision.revisedGrossAnnual)}
                                        </p>
                                      </div>
                                      <div>
                                        <p className="text-xs text-slate-500 dark:text-slate-400">
                                          CTC / Revised CTC
                                        </p>
                                        <p className="mt-1 font-medium text-slate-800 dark:text-slate-100">
                                          {formatINR(revision.ctcAnnual)} to{" "}
                                          {formatINR(revision.revisedCtcAnnual)}
                                        </p>
                                      </div>
                                      <div>
                                        <p className="text-xs text-slate-500 dark:text-slate-400">
                                          Revision / Status
                                        </p>
                                        <p className="mt-1 text-sm font-medium text-emerald-600 dark:text-emerald-400">
                                          {formatPercent(revision.revisionPercent)}
                                        </p>
                                        <div className="mt-2">
                                          <StatusBadge status={revisionStatus}>
                                            {revision.statusLabel ?? "Unknown"}
                                          </StatusBadge>
                                        </div>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          </td>
                        </tr>
                      ) : null}
                    </Fragment>
                  );
                })
              )}
            </tbody>
          </OperationalTable>
        </OperationalDataTableWrap>
        <div className="px-5 py-4">
          <ListPagination
            page={currentPage}
            totalPages={totalPages}
            totalItems={filteredSummaries.length}
            rowsPerPage={rowsPerPage}
            onPageChange={setPage}
            onRowsPerPageChange={(value) => {
              setRowsPerPage(value);
              setPage(1);
            }}
            itemLabel="salary revisions"
          />
        </div>
      </div>
    </div>
  );
}
