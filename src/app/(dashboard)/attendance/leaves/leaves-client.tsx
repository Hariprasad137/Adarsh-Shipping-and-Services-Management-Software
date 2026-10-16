"use client";

import {
  PeopleControlButton as MnxAction,
} from "@/modules/people/components/people-controls";

import { useRouter } from "next/navigation";
import { Fragment, useEffect, useState } from "react";
import { toast } from "@/modules/notifications/client";
import { DemoFillButton } from "@/components/forms/development/demo-fill-button";
import {
  OperationalDataTable,
  OperationalDataTableHeader,
  OperationalDataTableWrap,
  OperationalStatus,
  OperationalTable,
  OperationalTableCell,
  OperationalTableEmpty,
  OperationalTableHead,
} from "@/components/data-display/operational-data-table";
import { DropdownSelect } from "@/components/ui/dropdown-select";
import { Input } from "@/components/ui/input";
import { getLeaveDemoValues } from "@/lib/demo-fill";

type CalculationPreview = {
  requestedUnits: number;
  weekendUnits: number;
  holidayUnits: number;
  sandwichUnits: number;
  paidUnits: number;
  partialPaidUnits: number;
  lopUnits: number;
  balanceBefore: number;
  balanceAfter: number;
  warnings: { code: string; message: string }[];
  violations: { code: string; message: string }[];
  explanation: string[];
};

type LeaveType = {
  id: string;
  name: string;
  paid: boolean;
  classification?: string | null;
  unit?: string | null;
  icon?: string | null;
  color?: string | null;
};
type HolidayRow = { id: string; date: string; name: string };
type Balance = { leaveType: LeaveType; balance: number };
type LeaveRequest = {
  id: string;
  status: string;
  fromDate: string;
  toDate: string;
  halfDay: boolean;
  notes: string | null;
  leaveType: LeaveType;
  user: { id: string; name: string };
  approver: { name: string } | null;
};
type Attachment = { id: string; driveFileId: string; fileName: string; createdAt: string };

const STATUS_TONE: Record<
  string,
  "success" | "warning" | "danger" | "neutral"
> = {
  pending: "warning",
  approved: "success",
  rejected: "danger",
  cancelled: "neutral",
};

export function LeavesClient({
  myRequests,
  leaveTypes,
  balances,
  pendingApprovals,
  canApprove,
  bookedByType = {},
  holidays = [],
  absentDates = [],
}: {
  myRequests: LeaveRequest[];
  leaveTypes: LeaveType[];
  balances: Balance[];
  pendingApprovals: LeaveRequest[];
  canApprove: boolean;
  bookedByType?: Record<string, number>;
  holidays?: HolidayRow[];
  absentDates?: string[];
}) {
  const router = useRouter();
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [leaveTypeId, setLeaveTypeId] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [dayPart, setDayPart] = useState<"FULL" | "HALF" | "QUARTER">("FULL");
  const [fromTime, setFromTime] = useState("");
  const [toTime, setToTime] = useState("");
  const [notes, setNotes] = useState("");
  const [preview, setPreview] = useState<CalculationPreview | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [extendingId, setExtendingId] = useState<string | null>(null);
  const [extendToDate, setExtendToDate] = useState("");
  const [extending, setExtending] = useState(false);
  const [onDutyLocation, setOnDutyLocation] = useState("");
  const [onDutyReference, setOnDutyReference] = useState("");
  const [attachOpenId, setAttachOpenId] = useState<string | null>(null);
  const [attachmentsByRequest, setAttachmentsByRequest] = useState<Record<string, Attachment[]>>({});
  const [attachLoading, setAttachLoading] = useState(false);
  const [attachUploading, setAttachUploading] = useState(false);

  const selectedLeaveType = leaveTypes.find((lt) => lt.id === leaveTypeId);
  const isOnDuty = selectedLeaveType?.classification === "ON_DUTY";
  const isHourUnit = selectedLeaveType?.unit === "HOUR";

  // Server-side calculation preview (spec §18) — recomputed whenever the
  // key inputs change. Submission always recalculates again server-side;
  // this is display-only.
  const hasCompleteInputs = isHourUnit
    ? Boolean(leaveTypeId && fromDate && fromTime && toTime)
    : Boolean(leaveTypeId && fromDate && toDate);

  useEffect(() => {
    if (!hasCompleteInputs) return;
    let cancelled = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- standard loading-flag-before-fetch pattern
    setPreviewLoading(true);
    fetch("/api/leave/calculate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(
        isHourUnit
          ? { leaveTypeId, fromDate, toDate: fromDate, fromTime, toTime }
          : { leaveTypeId, fromDate, toDate, dayPart },
      ),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled) setPreview(data);
      })
      .catch(() => {
        if (!cancelled) setPreview(null);
      })
      .finally(() => {
        if (!cancelled) setPreviewLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [hasCompleteInputs, leaveTypeId, fromDate, toDate, dayPart, fromTime, toTime, isHourUnit]);

  // Derived, not stateful: when inputs are incomplete there is nothing to
  // preview, regardless of what the last fetch returned.
  const visiblePreview = hasCompleteInputs ? preview : null;

  async function submitLeave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (isOnDuty && !onDutyLocation.trim()) {
      toast.error("On-duty leave requires a location.");
      return;
    }
    if (isHourUnit && (!fromTime || !toTime)) {
      toast.error("This leave type requires a start and end time.");
      return;
    }
    setLoading(true);
    const fd = new FormData(e.currentTarget);
    try {
      const res = await fetch("/api/attendance/leaves", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          leaveTypeId: fd.get("leaveTypeId"),
          fromDate: fd.get("fromDate"),
          toDate: isHourUnit ? fd.get("fromDate") : fd.get("toDate"),
          dayPart: isHourUnit ? undefined : dayPart,
          fromTime: isHourUnit ? fromTime : undefined,
          toTime: isHourUnit ? toTime : undefined,
          notes: fd.get("notes") || undefined,
          onDutyLocation: isOnDuty ? onDutyLocation.trim() : undefined,
          onDutyReference: isOnDuty && onDutyReference.trim() ? onDutyReference.trim() : undefined,
        }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error?.message ?? body.error ?? "Failed to submit leave request");
      }
      toast.success("Leave request submitted");
      setShowForm(false);
      setLeaveTypeId("");
      setFromDate("");
      setToDate("");
      setDayPart("FULL");
      setFromTime("");
      setToTime("");
      setNotes("");
      setOnDutyLocation("");
      setOnDutyReference("");
      setPreview(null);
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to submit leave request");
    } finally {
      setLoading(false);
    }
  }

  async function decide(id: string, decision: "approved" | "rejected") {
    try {
      const res = await fetch(`/api/attendance/leaves/${id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision }),
      });
      if (!res.ok) throw new Error("Failed to record decision");
      toast.success(decision === "approved" ? "Leave approved" : "Leave rejected");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to record decision");
    }
  }

  async function cancelRequest(id: string) {
    const reason = window.prompt("Reason for cancellation:");
    if (!reason) return;
    try {
      const res = await fetch(`/api/leave/requests/${id}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? "Failed to cancel leave request");
      }
      toast.success("Leave request cancelled");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to cancel leave request");
    }
  }

  async function extendRequest(id: string) {
    if (!extendToDate) return;
    setExtending(true);
    try {
      const res = await fetch(`/api/leave/requests/${id}/extend`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ newToDate: extendToDate }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error?.message ?? body.error ?? "Failed to extend leave request");
      }
      toast.success("Leave request extended");
      setExtendingId(null);
      setExtendToDate("");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to extend leave request");
    } finally {
      setExtending(false);
    }
  }

  async function loadAttachments(requestId: string) {
    setAttachLoading(true);
    try {
      const res = await fetch(`/api/leave/requests/${requestId}/attachments`);
      if (!res.ok) throw new Error("Failed to load attachments");
      const list: Attachment[] = await res.json();
      setAttachmentsByRequest((prev) => ({ ...prev, [requestId]: list }));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to load attachments");
    } finally {
      setAttachLoading(false);
    }
  }

  function toggleAttachments(requestId: string) {
    const next = attachOpenId === requestId ? null : requestId;
    setAttachOpenId(next);
    if (next) loadAttachments(next);
  }

  async function uploadAttachment(requestId: string, file: File) {
    setAttachUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch(`/api/leave/requests/${requestId}/attachments`, { method: "POST", body: fd });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error?.message ?? body.error ?? "Failed to upload attachment");
      }
      toast.success("Attachment uploaded");
      loadAttachments(requestId);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to upload attachment");
    } finally {
      setAttachUploading(false);
    }
  }

  const fmtDate = (s: string) => new Date(s).toLocaleDateString("en-IN");

  function openApplyFormForDate(dateIso: string) {
    const d = dateIso.slice(0, 10);
    setShowForm(true);
    setFromDate(d);
    setToDate(d);
  }

  const todayIso = new Date().toISOString().slice(0, 10);
  const timeline = [
    ...holidays.map((h) => ({
      key: `holiday-${h.id}`,
      date: h.date.slice(0, 10),
      label: h.name,
      kind: "holiday" as const,
    })),
    ...myRequests
      .filter((r) => r.status.toLowerCase() === "approved")
      .map((r) => ({
        key: `leave-${r.id}`,
        date: r.fromDate.slice(0, 10),
        label: `${r.leaveType.name}${r.fromDate.slice(0, 10) !== r.toDate.slice(0, 10) ? ` (${fmtDate(r.fromDate)} – ${fmtDate(r.toDate)})` : ""}`,
        kind: "leave" as const,
      })),
  ].sort((a, b) => a.date.localeCompare(b.date));
  const upcomingTimeline = timeline.filter((t) => t.date >= todayIso);
  const pastTimeline = [...timeline.filter((t) => t.date < todayIso)].reverse();

  function fillDemoData() {
    const demo = getLeaveDemoValues(leaveTypes[0]?.id);
    setShowForm(true);
    setLeaveTypeId(demo.leaveTypeId);
    setFromDate(demo.fromDate);
    setToDate(demo.toDate);
    setDayPart(demo.halfDay ? "HALF" : "FULL");
    setNotes(demo.notes);
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {balances.map((b) => (
          <div
            key={b.leaveType.id}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4"
          >
            <div className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className={
                  b.leaveType.color
                    ? "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-base"
                    : "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800 text-base"
                }
                style={b.leaveType.color ? { backgroundColor: `${b.leaveType.color}22` } : undefined}
              >
                {b.leaveType.icon ?? "📅"}
              </span>
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                {b.leaveType.name}
              </p>
            </div>
            <div className="mt-3 flex items-center justify-between text-xs">
              <div>
                <p className="text-slate-500 dark:text-slate-400">Available</p>
                <p className="text-lg font-bold text-slate-900 dark:text-slate-100">{b.balance}</p>
              </div>
              <div className="text-right">
                <p className="text-slate-500 dark:text-slate-400">Booked</p>
                <p className="text-lg font-bold text-slate-900 dark:text-slate-100">
                  {bookedByType[b.leaveType.id] ?? 0}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {absentDates.length > 0 && (
        <OperationalDataTable>
          <OperationalDataTableHeader eyebrow="Attendance" title={`Absent · ${absentDates.length} day(s)`} />
          <OperationalDataTableWrap>
            <OperationalTable>
              <thead>
                <tr>
                  {["Date", "Days", ""].map((h) => (
                    <OperationalTableHead key={h}>{h}</OperationalTableHead>
                  ))}
                </tr>
              </thead>
              <tbody>
                {absentDates.map((d) => (
                  <tr key={d}>
                    <OperationalTableCell>{fmtDate(d)}</OperationalTableCell>
                    <OperationalTableCell>1 day</OperationalTableCell>
                    <OperationalTableCell>
                      <MnxAction
                        onClick={() => openApplyFormForDate(d)}
                        className="rounded border px-2 py-1 text-xs text-slate-900 dark:text-slate-100"
                      >
                        Apply Leave
                      </MnxAction>
                    </OperationalTableCell>
                  </tr>
                ))}
              </tbody>
            </OperationalTable>
          </OperationalDataTableWrap>
        </OperationalDataTable>
      )}

      <OperationalDataTable>
        <OperationalDataTableHeader
          eyebrow="Leave requests"
          title="My Requests"
          actions={
            <div className="flex gap-2">
              <DemoFillButton
                disabled={loading || leaveTypes.length === 0}
                onClick={fillDemoData}
              />
              <MnxAction
                onClick={() => setShowForm(!showForm)}
                className="rounded-lg bg-blue-500 px-3 py-1.5 text-sm text-slate-900 dark:text-slate-100 hover:bg-blue-500"
              >
                + Request Leave
              </MnxAction>
            </div>
          }
        />

        {showForm && (
          <form
            onSubmit={submitLeave}
            className="space-y-3 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-5 py-4"
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="space-y-1">
                <label htmlFor="leave-request-type" className="text-xs font-medium text-slate-900 dark:text-slate-100">
                  Leave Type
                </label>
                <DropdownSelect
                  id="leave-request-type"
                  name="leaveTypeId"
                  onValueChange={setLeaveTypeId}
                  options={leaveTypes.map((leaveType) => ({
                    value: leaveType.id,
                    label: leaveType.name,
                  }))}
                  required
                  value={leaveTypeId}
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="leave-request-from" className="text-xs font-medium text-slate-900 dark:text-slate-100">
                  From
                </label>
                <Input
                  id="leave-request-from"
                  type="date"
                  name="fromDate"
                  onChange={(e) => setFromDate(e.target.value)}
                  required
                  value={fromDate}
                  className="w-full"
                />
              </div>
              {!isHourUnit && (
                <div className="space-y-1">
                  <label htmlFor="leave-request-to" className="text-xs font-medium text-slate-900 dark:text-slate-100">
                    To
                  </label>
                  <Input
                    id="leave-request-to"
                    type="date"
                    name="toDate"
                    onChange={(e) => setToDate(e.target.value)}
                    required
                    value={toDate}
                    className="w-full"
                  />
                </div>
              )}
            </div>

            {isHourUnit ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <label htmlFor="leave-request-from-time" className="text-xs font-medium text-slate-900 dark:text-slate-100">
                    From time
                  </label>
                  <Input
                    id="leave-request-from-time"
                    type="time"
                    value={fromTime}
                    onChange={(e) => setFromTime(e.target.value)}
                    required
                    className="w-full"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="leave-request-to-time" className="text-xs font-medium text-slate-900 dark:text-slate-100">
                    To time
                  </label>
                  <Input
                    id="leave-request-to-time"
                    type="time"
                    value={toTime}
                    onChange={(e) => setToTime(e.target.value)}
                    required
                    className="w-full"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-1 sm:w-64">
                <label htmlFor="leave-request-daypart" className="text-xs font-medium text-slate-900 dark:text-slate-100">
                  Duration
                </label>
                <DropdownSelect
                  id="leave-request-daypart"
                  value={dayPart}
                  onValueChange={(v) => setDayPart(v as "FULL" | "HALF" | "QUARTER")}
                  options={[
                    { value: "FULL", label: "Full day(s)" },
                    { value: "HALF", label: "Half day" },
                    { value: "QUARTER", label: "Quarter day" },
                  ]}
                />
              </div>
            )}

            <div className="flex items-center gap-4">
              <label htmlFor="leave-request-notes" className="sr-only">
                Notes (optional)
              </label>
              <Input
                id="leave-request-notes"
                type="text"
                name="notes"
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Notes (optional)"
                value={notes}
                className="flex-1"
              />
            </div>

            {isOnDuty && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <label htmlFor="leave-request-onduty-location" className="text-xs font-medium text-slate-900 dark:text-slate-100">
                    Location (required for on-duty)
                  </label>
                  <Input
                    id="leave-request-onduty-location"
                    type="text"
                    value={onDutyLocation}
                    onChange={(e) => setOnDutyLocation(e.target.value)}
                    placeholder="Client site, field visit, etc."
                    required
                    className="w-full"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="leave-request-onduty-reference" className="text-xs font-medium text-slate-900 dark:text-slate-100">
                    Reference (optional)
                  </label>
                  <Input
                    id="leave-request-onduty-reference"
                    type="text"
                    value={onDutyReference}
                    onChange={(e) => setOnDutyReference(e.target.value)}
                    placeholder="Client/job/ticket reference"
                    className="w-full"
                  />
                </div>
              </div>
            )}

            {previewLoading && (
              <p className="text-xs text-slate-500 dark:text-slate-400" role="status">Calculating…</p>
            )}
            {visiblePreview && !previewLoading && (
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 text-xs text-slate-900 dark:text-slate-100" aria-live="polite">
                <p className="mb-1 font-medium">Calculation Summary</p>
                <div className="grid grid-cols-2 gap-x-4 gap-y-1 sm:grid-cols-4">
                  <span>Requested: {visiblePreview.requestedUnits}</span>
                  <span>Weekends: {visiblePreview.weekendUnits}</span>
                  <span>Holidays: {visiblePreview.holidayUnits}</span>
                  {visiblePreview.sandwichUnits > 0 && <span>Sandwiched: {visiblePreview.sandwichUnits}</span>}
                  <span>Paid: {visiblePreview.paidUnits}</span>
                  {visiblePreview.partialPaidUnits > 0 && <span>Partial pay: {visiblePreview.partialPaidUnits}</span>}
                  {visiblePreview.lopUnits > 0 && (
                    <span className="text-rose-600 dark:text-rose-400">LOP: {visiblePreview.lopUnits}</span>
                  )}
                  <span>Balance after: {visiblePreview.balanceAfter}</span>
                </div>
                {visiblePreview.warnings.map((w) => (
                  <p key={w.code} role="alert" className="mt-1 text-amber-600 dark:text-amber-400">⚠ {w.message}</p>
                ))}
                {visiblePreview.violations.map((v) => (
                  <p key={v.code} role="alert" className="mt-1 text-rose-600 dark:text-rose-400">✕ {v.message}</p>
                ))}
              </div>
            )}

            <div className="flex gap-2">
              <MnxAction
                type="submit"
                disabled={loading}
                className="rounded-lg bg-blue-500 px-4 py-1.5 text-sm text-slate-900 dark:text-slate-100 disabled:opacity-50"
              >
                Submit
              </MnxAction>
              <MnxAction
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-lg border px-4 py-1.5 text-sm"
              >
                Cancel
              </MnxAction>
            </div>
          </form>
        )}

        <OperationalDataTableWrap>
          <OperationalTable>
            <thead>
              <tr>
                {["Type", "From", "To", "Half Day", "Status", "Note", ""].map((h) => (
                  <OperationalTableHead key={h}>{h}</OperationalTableHead>
                ))}
              </tr>
            </thead>
            <tbody>
              {myRequests.length === 0 ? (
                <OperationalTableEmpty colSpan={7}>
                  No requests.
                </OperationalTableEmpty>
              ) : (
                myRequests.map((r) => {
                  const normalizedStatus = r.status.toLowerCase();
                  const cancellable =
                    normalizedStatus === "pending" || normalizedStatus === "approved";
                  const extendable = normalizedStatus === "approved";
                  const isExtending = extendingId === r.id;
                  return (
                    <Fragment key={r.id}>
                      <tr>
                        <OperationalTableCell>{r.leaveType.name}</OperationalTableCell>
                        <OperationalTableCell>{fmtDate(r.fromDate)}</OperationalTableCell>
                        <OperationalTableCell>{fmtDate(r.toDate)}</OperationalTableCell>
                        <OperationalTableCell>{r.halfDay ? "Yes" : "No"}</OperationalTableCell>
                        <OperationalTableCell>
                          <OperationalStatus tone={STATUS_TONE[normalizedStatus] ?? "neutral"}>
                            {r.status}
                          </OperationalStatus>
                        </OperationalTableCell>
                        <OperationalTableCell className="text-slate-500 dark:text-slate-400">
                          {r.notes ?? "-"}
                        </OperationalTableCell>
                        <OperationalTableCell>
                          <div className="flex gap-2">
                            {extendable && (
                              <MnxAction
                                onClick={() => {
                                  setExtendingId(isExtending ? null : r.id);
                                  setExtendToDate("");
                                }}
                                className="rounded border px-2 py-1 text-xs text-slate-900 dark:text-slate-100"
                              >
                                {isExtending ? "Close" : "Extend"}
                              </MnxAction>
                            )}
                            {cancellable && (
                              <MnxAction
                                onClick={() => cancelRequest(r.id)}
                                className="rounded border px-2 py-1 text-xs text-slate-900 dark:text-slate-100"
                              >
                                Cancel
                              </MnxAction>
                            )}
                            <MnxAction
                              onClick={() => toggleAttachments(r.id)}
                              className="rounded border px-2 py-1 text-xs text-slate-900 dark:text-slate-100"
                            >
                              {attachOpenId === r.id ? "Close" : `Attachments${attachmentsByRequest[r.id]?.length ? ` (${attachmentsByRequest[r.id].length})` : ""}`}
                            </MnxAction>
                          </div>
                        </OperationalTableCell>
                      </tr>
                      {attachOpenId === r.id && (
                        <tr>
                          <OperationalTableCell colSpan={7}>
                            <div className="space-y-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3">
                              {attachLoading && !attachmentsByRequest[r.id] ? (
                                <p className="text-xs text-slate-500 dark:text-slate-400">Loading…</p>
                              ) : (attachmentsByRequest[r.id]?.length ?? 0) === 0 ? (
                                <p className="text-xs text-slate-500 dark:text-slate-400">No attachments yet.</p>
                              ) : (
                                <ul className="space-y-1 text-xs">
                                  {attachmentsByRequest[r.id].map((a) => (
                                    <li key={a.id}>
                                      <a
                                        href={`https://drive.google.com/file/d/${a.driveFileId}/view`}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="text-blue-600 dark:text-blue-400 hover:underline"
                                      >
                                        {a.fileName}
                                      </a>
                                    </li>
                                  ))}
                                </ul>
                              )}
                              <label className="block text-xs font-medium text-slate-900 dark:text-slate-100">
                                Upload a supporting document (e.g. medical certificate)
                                <Input
                                  type="file"
                                  disabled={attachUploading}
                                  onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    if (file) uploadAttachment(r.id, file);
                                    e.target.value = "";
                                  }}
                                  className="mt-1 block"
                                />
                              </label>
                            </div>
                          </OperationalTableCell>
                        </tr>
                      )}
                      {isExtending && (
                        <tr>
                          <OperationalTableCell colSpan={7}>
                            <div className="flex flex-wrap items-end gap-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3">
                              <div className="space-y-1">
                                <label htmlFor={`extend-to-${r.id}`} className="text-xs font-medium text-slate-900 dark:text-slate-100">
                                  New end date (current: {fmtDate(r.toDate)})
                                </label>
                                <Input
                                  id={`extend-to-${r.id}`}
                                  type="date"
                                  min={new Date(new Date(r.toDate).getTime() + 86400000).toISOString().slice(0, 10)}
                                  value={extendToDate}
                                  onChange={(e) => setExtendToDate(e.target.value)}
                                  className="w-full"
                                />
                              </div>
                              <MnxAction
                                onClick={() => extendRequest(r.id)}
                                disabled={extending || !extendToDate}
                                className="rounded-lg bg-blue-500 px-4 py-1.5 text-sm text-slate-900 dark:text-slate-100 disabled:opacity-50"
                              >
                                Confirm extension
                              </MnxAction>
                            </div>
                          </OperationalTableCell>
                        </tr>
                      )}
                    </Fragment>
                  );
                })
              )}
            </tbody>
          </OperationalTable>
        </OperationalDataTableWrap>
      </OperationalDataTable>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <OperationalDataTable>
          <OperationalDataTableHeader eyebrow="Calendar" title="Upcoming Leaves & Holidays" />
          <OperationalDataTableWrap>
            <OperationalTable>
              <thead>
                <tr>
                  {["Date", "What"].map((h) => (
                    <OperationalTableHead key={h}>{h}</OperationalTableHead>
                  ))}
                </tr>
              </thead>
              <tbody>
                {upcomingTimeline.length === 0 ? (
                  <OperationalTableEmpty colSpan={2}>Nothing upcoming.</OperationalTableEmpty>
                ) : (
                  upcomingTimeline.map((t) => (
                    <tr key={t.key}>
                      <OperationalTableCell>{fmtDate(t.date)}</OperationalTableCell>
                      <OperationalTableCell>
                        {t.kind === "holiday" ? (
                          <OperationalStatus tone="neutral">{t.label}</OperationalStatus>
                        ) : (
                          t.label
                        )}
                      </OperationalTableCell>
                    </tr>
                  ))
                )}
              </tbody>
            </OperationalTable>
          </OperationalDataTableWrap>
        </OperationalDataTable>

        <OperationalDataTable>
          <OperationalDataTableHeader eyebrow="Calendar" title="Past Leaves & Holidays" />
          <OperationalDataTableWrap>
            <OperationalTable>
              <thead>
                <tr>
                  {["Date", "What"].map((h) => (
                    <OperationalTableHead key={h}>{h}</OperationalTableHead>
                  ))}
                </tr>
              </thead>
              <tbody>
                {pastTimeline.length === 0 ? (
                  <OperationalTableEmpty colSpan={2}>Nothing yet.</OperationalTableEmpty>
                ) : (
                  pastTimeline.map((t) => (
                    <tr key={t.key}>
                      <OperationalTableCell>{fmtDate(t.date)}</OperationalTableCell>
                      <OperationalTableCell>
                        {t.kind === "holiday" ? (
                          <OperationalStatus tone="neutral">{t.label}</OperationalStatus>
                        ) : (
                          t.label
                        )}
                      </OperationalTableCell>
                    </tr>
                  ))
                )}
              </tbody>
            </OperationalTable>
          </OperationalDataTableWrap>
        </OperationalDataTable>
      </div>

      {canApprove && pendingApprovals.length > 0 && (
        <OperationalDataTable>
          <OperationalDataTableHeader
            eyebrow="Manager review"
            title="Pending Approvals"
          />
          <OperationalDataTableWrap>
            <OperationalTable>
              <thead>
                <tr>
                  {["Employee", "Type", "From", "To", "Days", ""].map((h) => (
                    <OperationalTableHead key={h}>{h}</OperationalTableHead>
                  ))}
                </tr>
              </thead>
              <tbody>
                {pendingApprovals.map((r) => {
                  const days =
                    Math.ceil(
                      (new Date(r.toDate).getTime() -
                        new Date(r.fromDate).getTime()) /
                        86400000,
                    ) + 1;
                  const attachmentsOpen = attachOpenId === r.id;

                  return (
                    <Fragment key={r.id}>
                      <tr>
                        <OperationalTableCell className="font-medium text-slate-900 dark:text-slate-100">
                          {r.user.name}
                        </OperationalTableCell>
                        <OperationalTableCell>{r.leaveType.name}</OperationalTableCell>
                        <OperationalTableCell>{fmtDate(r.fromDate)}</OperationalTableCell>
                        <OperationalTableCell>{fmtDate(r.toDate)}</OperationalTableCell>
                        <OperationalTableCell>{r.halfDay ? "0.5" : days}</OperationalTableCell>
                        <OperationalTableCell>
                          <div className="flex gap-2">
                            <MnxAction
                              onClick={() => decide(r.id, "approved")}
                              className="rounded bg-emerald-500 px-2 py-1 text-xs text-slate-900 dark:text-slate-100 hover:bg-emerald-500"
                            >
                              Approve
                            </MnxAction>
                            <MnxAction
                              onClick={() => decide(r.id, "rejected")}
                              className="rounded bg-rose-500 px-2 py-1 text-xs text-slate-900 dark:text-slate-100 hover:bg-rose-500"
                            >
                              Reject
                            </MnxAction>
                            <MnxAction
                              onClick={() => toggleAttachments(r.id)}
                              className="rounded border px-2 py-1 text-xs text-slate-900 dark:text-slate-100"
                            >
                              {attachmentsOpen ? "Close" : "Attachments"}
                            </MnxAction>
                          </div>
                        </OperationalTableCell>
                      </tr>
                      {attachmentsOpen && (
                        <tr>
                          <OperationalTableCell colSpan={6}>
                            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3">
                              {attachLoading && !attachmentsByRequest[r.id] ? (
                                <p className="text-xs text-slate-500 dark:text-slate-400">Loading…</p>
                              ) : (attachmentsByRequest[r.id]?.length ?? 0) === 0 ? (
                                <p className="text-xs text-slate-500 dark:text-slate-400">No supporting documents attached.</p>
                              ) : (
                                <ul className="space-y-1 text-xs">
                                  {attachmentsByRequest[r.id].map((a) => (
                                    <li key={a.id}>
                                      <a
                                        href={`https://drive.google.com/file/d/${a.driveFileId}/view`}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="text-blue-600 dark:text-blue-400 hover:underline"
                                      >
                                        {a.fileName}
                                      </a>
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </div>
                          </OperationalTableCell>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </OperationalTable>
          </OperationalDataTableWrap>
        </OperationalDataTable>
      )}
    </div>
  );
}
