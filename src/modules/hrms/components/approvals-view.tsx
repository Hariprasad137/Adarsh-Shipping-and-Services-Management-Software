"use client";

import Image from "next/image";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  BriefcaseBusiness,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock3,
  Loader2,
  RefreshCw,
  Timer,
  XCircle,
} from "lucide-react";
import { toast } from "@/modules/notifications/client";
import { Input } from "@/components/ui/input";
import { ListPagination, paginate } from "@/components/data-display/list-pagination";

interface ApprovalsViewProps {
  isAdmin: boolean;
}

type ApprovalEmployee = {
  name: string;
  employeeNumber: number | null;
  photo: string | null;
};

type LeaveApproval = {
  id: string;
  fromDate: string;
  toDate: string;
  notes: string | null;
  user: ApprovalEmployee;
  leaveType: { name: string };
};

type RegularizationApproval = {
  id: string;
  date: string;
  reason: string;
  remarks?: string | null;
  user: ApprovalEmployee;
};

type OtApproval = {
  id: string;
  date: string;
  dayType: string;
  hoursWorked: number;
  otHours: number;
  calculationRemarks: string | null;
  rejectionRemarks: string | null;
  user: ApprovalEmployee;
};

type TravelApproval = {
  id: string;
  destination: string;
  purpose: string;
  fromDate?: string | null;
  toDate?: string | null;
  user: ApprovalEmployee;
};

type TimesheetApproval = {
  id: string;
  startDate: string;
  endDate: string;
  createdAt: string;
  user: ApprovalEmployee;
};

type WorkReportApproval = {
  id: string;
  level: number;
  report: {
    id: string;
    date: string;
    workedOn: string;
    description: string;
    items: unknown;
    user: ApprovalEmployee;
  };
};

type ApprovalInbox = {
  leaves: LeaveApproval[];
  regularizations: RegularizationApproval[];
  ots: OtApproval[];
  travels: TravelApproval[];
  timesheets: TimesheetApproval[];
  workreports: WorkReportApproval[];
};

type ApprovalType =
  | "LEAVE"
  | "REGULARIZATION"
  | "OT"
  | "TRAVEL"
  | "TIMESHEET"
  | "WORKREPORT";

function initialsFor(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return (
    parts
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "?"
  );
}

function formatDate(value: string | null | undefined) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleDateString("en-IN");
}

function formatDateRange(
  start: string | null | undefined,
  end: string | null | undefined,
) {
  const from = formatDate(start);
  const to = formatDate(end);
  return from === "—" && to === "—" ? "—" : `${from} - ${to}`;
}

function displayEmployeeNumber(value: number | null) {
  return value ? `Employee #${value}` : "Employee #—";
}

function renderAvatar(user: ApprovalEmployee) {
  return (
    <div className="relative flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-500 dark:text-slate-400">
      {user.photo ? (
        <Image
          alt=""
          className="object-cover"
          fill
          sizes="40px"
          src={user.photo}
          unoptimized
        />
      ) : (
        initialsFor(user.name)
      )}
    </div>
  );
}

function SummaryTile({
  label,
  value,
}: {
  label: string;
  value: number;
}) {
  return (
    <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs px-4 py-4">
      <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
        {label}
      </div>
      <div className="mt-2 text-2xl font-semibold text-slate-800 dark:text-slate-100">
        {value}
      </div>
    </div>
  );
}

function ApprovalSection<T>({
  title,
  itemLabel,
  items,
  renderRow,
}: {
  title: string;
  itemLabel: string;
  items: T[];
  renderRow: (item: T) => React.ReactNode;
}) {
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const { paginated, currentPage, totalPages } = paginate(items, page, rowsPerPage);

  return (
    <section className="space-y-3">
      <div className="px-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
        {title} ({items.length})
      </div>
      <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs overflow-hidden">
        {paginated.map((item) => renderRow(item))}
      </div>
      <ListPagination
        page={currentPage}
        totalPages={totalPages}
        totalItems={items.length}
        rowsPerPage={rowsPerPage}
        onPageChange={setPage}
        onRowsPerPageChange={(value) => {
          setRowsPerPage(value);
          setPage(1);
        }}
        itemLabel={itemLabel}
      />
    </section>
  );
}

function ApprovalRow({
  user,
  title,
  description,
  meta,
  requestId,
  type,
  remarks,
  actingId,
  onRemarkChange,
  onDecision,
}: {
  user: ApprovalEmployee;
  title: React.ReactNode;
  description?: React.ReactNode;
  meta: React.ReactNode;
  requestId: string;
  type: ApprovalType;
  remarks: string;
  actingId: string | null;
  onRemarkChange: (id: string, text: string) => void;
  onDecision: (
    requestId: string,
    type: ApprovalType,
    decision: "APPROVED" | "REJECTED",
  ) => Promise<void>;
}) {
  const isBusy = actingId === requestId;

  return (
    <div className="border-b border-slate-100 dark:border-slate-800 px-4 py-4 last:border-b-0 transition-colors hover:bg-(--frappe-primary-soft)">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          {renderAvatar(user)}
          <div className="min-w-0 flex-1 space-y-2">
            <div>
              <div className="text-sm font-medium text-slate-800 dark:text-slate-100">
                {title}
              </div>
              <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {displayEmployeeNumber(user.employeeNumber)}
              </div>
            </div>
            <div className="text-sm text-slate-500 dark:text-slate-400">{meta}</div>
            {description ? (
              <div className="text-sm leading-normal text-slate-500 dark:text-slate-400">
                {description}
              </div>
            ) : null}
          </div>
        </div>

        <div className="flex w-full max-w-md flex-col gap-3 lg:w-[22rem]">
          <Input
            type="text"
            placeholder="Add review comments..."
            value={remarks}
            onChange={(event) =>
              onRemarkChange(requestId, event.target.value)
            }
          />
          <div className="flex flex-wrap justify-end gap-2">
            <button
              type="button"
              disabled={isBusy}
              onClick={() => void onDecision(requestId, type, "REJECTED")}
              className="inline-flex items-center gap-1.5 py-2.5 px-4 bg-rose-600 hover:bg-rose-700 text-white font-semibold text-sm rounded-xl shadow-lg shadow-rose-600/25 transition-all active:scale-[0.99] disabled:opacity-60"
            >
              <XCircle className="size-4" />
              Reject
            </button>
            <button
              type="button"
              disabled={isBusy}
              onClick={() => void onDecision(requestId, type, "APPROVED")}
              className="inline-flex items-center gap-1.5 py-2.5 px-4 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-sm rounded-xl shadow-lg shadow-primary/25 transition-all active:scale-[0.99] disabled:opacity-60"
            >
              <CheckCircle2 className="size-4" />
              {isBusy ? "Saving..." : "Approve"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ApprovalsView({ isAdmin }: ApprovalsViewProps) {
  const [data, setData] = useState<ApprovalInbox | null>(null);
  const [loading, setLoading] = useState(false);
  const [actingId, setActingId] = useState<string | null>(null);
  const [remarks, setRemarks] = useState<Record<string, string>>({});

  const fetchApprovals = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/hrms/approvals");
      const json = await res.json();
      if (json.ok) {
        setData(json.data as ApprovalInbox);
      } else {
        toast.error("Failed to load pending approvals");
      }
    } catch {
      toast.error("Failed to load pending approvals");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetchApprovals();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [fetchApprovals]);

  const handleDecision = useCallback(
    async (
      requestId: string,
      type: ApprovalType,
      decision: "APPROVED" | "REJECTED",
    ) => {
      setActingId(requestId);
      try {
        const res = await fetch("/api/hrms/approvals", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            requestId,
            type,
            decision,
            remarks: remarks[requestId] || "",
          }),
        });
        const json = await res.json();
        if (!json.ok) {
          throw new Error("Approval action failed");
        }

        toast.success(
          decision === "APPROVED"
            ? "Approval recorded."
            : "Request rejected.",
        );
        setRemarks((current) => ({ ...current, [requestId]: "" }));
        await fetchApprovals();
      } catch {
        toast.error("Error submitting approval decision");
      } finally {
        setActingId(null);
      }
    },
    [fetchApprovals, remarks],
  );

  const handleRemarkChange = useCallback((id: string, text: string) => {
    setRemarks((prev) => ({ ...prev, [id]: text }));
  }, []);

  const totals = useMemo(() => {
    return {
      leaves: data?.leaves.length ?? 0,
      regularizations: data?.regularizations.length ?? 0,
      ots: data?.ots.length ?? 0,
      travels: data?.travels.length ?? 0,
      timesheets: data?.timesheets.length ?? 0,
      workreports: data?.workreports.length ?? 0,
    };
  }, [data]);

  const totalPending =
    totals.leaves +
    totals.regularizations +
    totals.ots +
    totals.travels +
    totals.timesheets +
    totals.workreports;

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-20 text-slate-500 dark:text-slate-400">
        <Loader2 className="size-8 animate-spin text-(--frappe-primary-strong)" />
        <p className="text-xs font-semibold tracking-wider">
          Syncing pending approvals inbox...
        </p>
      </div>
    );
  }

  if (!data || totalPending === 0) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-10 flex flex-col items-center text-center gap-3">
        <span className="flex size-10 items-center justify-center rounded-full bg-(--frappe-primary-soft) text-(--frappe-primary)">
          <CheckCircle2 className="size-5" aria-hidden="true" />
        </span>
        <div>
          <p className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">Approvals inbox</p>
          <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100 mt-0.5">No pending approvals</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {isAdmin
              ? "There are no employee, attendance, travel, or work-report requests waiting for approval right now."
              : "Your team approval queue is clear. New requests will appear here when they are routed to you."}
          </p>
        </div>
        <button type="button" onClick={() => void fetchApprovals()} className="inline-flex items-center gap-1.5 py-2.5 px-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-sm rounded-xl transition-all">
          <RefreshCw className="size-4" />
          Refresh inbox
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200/90 dark:border-slate-800 pb-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex size-12 items-center justify-center rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-100 dark:bg-slate-800 text-(--frappe-primary-strong)">
              <CheckCircle2 className="size-5" />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-(--frappe-primary-strong)">
                Action queue
              </p>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                {isAdmin
                  ? "Review live approval queues, record decisions, and refresh organisation-wide requests."
                  : "Work through your routed approvals, record decisions, and refresh your team queue."}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void fetchApprovals()}
            className="inline-flex items-center gap-1.5 py-2.5 px-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-sm rounded-xl transition-all"
          >
            <RefreshCw className="size-4" />
            Refresh inbox
          </button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3 xl:grid-cols-6">
        <SummaryTile label="Total pending" value={totalPending} />
        <SummaryTile label="Leaves" value={totals.leaves} />
        <SummaryTile label="Regularizations" value={totals.regularizations} />
        <SummaryTile label="Overtime" value={totals.ots} />
        <SummaryTile label="Travel" value={totals.travels} />
        <SummaryTile label="Work reports" value={totals.workreports + totals.timesheets} />
      </div>

      <div className="space-y-6">
        {data.leaves.length > 0 ? (
          <ApprovalSection title="Pending Leaves" itemLabel="leave requests" items={data.leaves} renderRow={(request) => (
            <ApprovalRow
              key={request.id}
              user={request.user}
              requestId={request.id}
              type="LEAVE"
              remarks={remarks[request.id] || ""}
              actingId={actingId}
              onRemarkChange={handleRemarkChange}
              onDecision={handleDecision}
              title={
                <>
                  {request.user.name}
                  <span className="ml-2 text-xs font-medium uppercase text-slate-400">
                    {request.leaveType.name}
                  </span>
                </>
              }
              meta={
                <div className="flex flex-wrap items-center gap-4">
                  <span className="flex items-center gap-1">
                    <Calendar className="size-3.5 text-slate-400" />
                    {formatDateRange(request.fromDate, request.toDate)}
                  </span>
                </div>
              }
              description={request.notes ? <>Reason: {request.notes}</> : undefined}
            />
          )} />
        ) : null}

        {data.regularizations.length > 0 ? (
          <ApprovalSection title="Pending Regularizations" itemLabel="regularization requests" items={data.regularizations} renderRow={(request) => (
            <ApprovalRow
              key={request.id}
              user={request.user}
              requestId={request.id}
              type="REGULARIZATION"
              remarks={remarks[request.id] || ""}
              actingId={actingId}
              onRemarkChange={handleRemarkChange}
              onDecision={handleDecision}
              title={request.user.name}
              meta={
                <div className="flex flex-wrap items-center gap-4">
                  <span className="flex items-center gap-1">
                    <Calendar className="size-3.5 text-slate-400" />
                    Adjust date: {formatDate(request.date)}
                  </span>
                </div>
              }
              description={<>Reason: {request.reason}</>}
            />
          )} />
        ) : null}

        {data.ots.length > 0 ? (
          <ApprovalSection title="Pending Overtime" itemLabel="overtime requests" items={data.ots} renderRow={(request) => (
            <ApprovalRow
              key={request.id}
              user={request.user}
              requestId={request.id}
              type="OT"
              remarks={remarks[request.id] || ""}
              actingId={actingId}
              onRemarkChange={handleRemarkChange}
              onDecision={handleDecision}
              title={request.user.name}
              meta={
                <div className="flex flex-wrap items-center gap-4">
                  <span className="flex items-center gap-1">
                    <Timer className="size-3.5 text-slate-400" />
                    {request.otHours.toFixed(2)} OT hrs
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock3 className="size-3.5 text-slate-400" />
                    {request.hoursWorked.toFixed(2)} worked hrs
                  </span>
                  <span className="flex items-center gap-1">
                    <Calendar className="size-3.5 text-slate-400" />
                    {formatDate(request.date)}
                  </span>
                </div>
              }
              description={
                request.calculationRemarks ? (
                  <>Calculation note: {request.calculationRemarks}</>
                ) : (
                  <>Day type: {request.dayType.replace(/_/g, " ")}</>
                )
              }
            />
          )} />
        ) : null}

        {data.travels.length > 0 ? (
          <ApprovalSection title="Pending Trips" itemLabel="travel requests" items={data.travels} renderRow={(request) => (
            <ApprovalRow
              key={request.id}
              user={request.user}
              requestId={request.id}
              type="TRAVEL"
              remarks={remarks[request.id] || ""}
              actingId={actingId}
              onRemarkChange={handleRemarkChange}
              onDecision={handleDecision}
              title={request.user.name}
              meta={
                <div className="flex flex-wrap items-center gap-4">
                  <span className="flex items-center gap-1">
                    <BriefcaseBusiness className="size-3.5 text-slate-400" />
                    Destination: {request.destination}
                  </span>
                  <span className="flex items-center gap-1">
                    <Calendar className="size-3.5 text-slate-400" />
                    {formatDateRange(request.fromDate, request.toDate)}
                  </span>
                </div>
              }
              description={<>Purpose: {request.purpose}</>}
            />
          )} />
        ) : null}

        {data.timesheets.length > 0 ? (
          <ApprovalSection title="Pending Timesheets" itemLabel="timesheets" items={data.timesheets} renderRow={(request) => (
            <ApprovalRow
              key={request.id}
              user={request.user}
              requestId={request.id}
              type="TIMESHEET"
              remarks={remarks[request.id] || ""}
              actingId={actingId}
              onRemarkChange={handleRemarkChange}
              onDecision={handleDecision}
              title={request.user.name}
              meta={
                <div className="flex flex-wrap items-center gap-4">
                  <span className="flex items-center gap-1">
                    <Calendar className="size-3.5 text-slate-400" />
                    Week: {formatDateRange(request.startDate, request.endDate)}
                  </span>
                  <span className="flex items-center gap-1">
                    <ClipboardList className="size-3.5 text-slate-400" />
                    Submitted: {formatDate(request.createdAt)}
                  </span>
                </div>
              }
            />
          )} />
        ) : null}

        {data.workreports.length > 0 ? (
          <ApprovalSection title="Pending Work Reports" itemLabel="work reports" items={data.workreports} renderRow={(approval) => {
            const report = approval.report;
            const itemCount = Array.isArray(report.items)
              ? report.items.length
              : 1;
            const requestId = report.id;

            return (
              <ApprovalRow
                key={approval.id}
                user={report.user}
                requestId={requestId}
                type="WORKREPORT"
                remarks={remarks[requestId] || ""}
                actingId={actingId}
                onRemarkChange={handleRemarkChange}
                onDecision={handleDecision}
                title={
                  <>
                    {report.user.name}
                    <span className="ml-2 text-xs font-medium uppercase text-slate-400">
                      Level {approval.level}
                    </span>
                  </>
                }
                meta={
                  <div className="flex flex-wrap items-center gap-4">
                    <span className="flex items-center gap-1">
                      <Calendar className="size-3.5 text-slate-400" />
                      {formatDate(report.date)}
                    </span>
                    <span className="flex items-center gap-1">
                      <ClipboardList className="size-3.5 text-slate-400" />
                      {itemCount} work line{itemCount === 1 ? "" : "s"}
                    </span>
                  </div>
                }
                description={
                  <>
                    Worked on: {report.workedOn}
                    {report.description ? ` — ${report.description}` : ""}
                  </>
                }
              />
            );
          }} />
        ) : null}
      </div>
    </div>
  );
}
