import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import { requirePermission, can } from "@/lib/rbac";
import { getLeaveRequests, getLeaveTypes, getLeaveBalances, getHolidays } from "@/modules/attendance/service";
import { getNow } from "@/lib/clock";
import { db } from "@/lib/db";
import { LeavesClient } from "./leaves-client";

type LeavesClientProps = React.ComponentProps<typeof LeavesClient>;

export default async function LeavesPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  await requirePermission(session.user.id, "attendance.leave.request");

  const now = await getNow();
  const canApprove = await can(session.user.id, "attendance.leave.approve");

  const year = now.getFullYear();
  const yearStart = new Date(year, 0, 1);
  const yearEnd = new Date(year, 11, 31);

  const [myRequests, leaveTypes, balances, pendingApprovals, holidays, absentPunches] = await Promise.all([
    getLeaveRequests(session.user.orgId!, { userId: session.user.id }),
    getLeaveTypes(session.user.orgId!),
    getLeaveBalances(session.user.id, year),
    canApprove
      ? getLeaveRequests(session.user.orgId!, { status: "pending" })
      : Promise.resolve([]),
    getHolidays(session.user.orgId!, year),
    db.attendancePunch.findMany({
      where: { userId: session.user.id, status: "ABSENT", date: { gte: yearStart, lte: yearEnd } },
      orderBy: { date: "desc" },
      select: { date: true },
    }),
  ]);
  // Pick only the fields LeavesClient's LeaveRequest type declares, rather
  // than spreading the full Prisma row — the row also carries several
  // Prisma.Decimal fields (computedDurationUnits, paidUnits, lopUnits,
  // partialPaidUnits) and a nested leaveType.defaultBalance Decimal, none
  // of which are serializable across the server/client boundary.
  const serializeLeaveRequest = (request: (typeof myRequests)[number]) => ({
    id: request.id,
    status: request.status,
    fromDate: request.fromDate.toISOString(),
    toDate: request.toDate.toISOString(),
    halfDay: request.halfDay,
    notes: request.notes,
    leaveType: {
      id: request.leaveType.id,
      name: request.leaveType.name,
      paid: request.leaveType.paid,
    },
    user: request.user,
    approver: request.approver,
  });
  const myRequestRows = myRequests.map(serializeLeaveRequest);
  const approvalRows = pendingApprovals.map(serializeLeaveRequest);

  // LeaveType.defaultBalance and LeaveBalance.balance are Prisma.Decimal
  // server-side (see the Float→Decimal migration) — Decimal instances
  // aren't serializable across the server/client boundary, so convert to
  // plain numbers here rather than relying on the `as` casts below to
  // paper over the shape mismatch.
  // Classification lives on the active LeavePolicyVersion, not LeaveType
  // itself — fetched separately here so the on-duty-only fields (spec §21)
  // can be shown/required in the UI without changing the shared
  // getCachedLeaveTypes() cache shape used by other callers.
  const activeVersionIds = leaveTypes.map((lt) => lt.activeVersionId).filter((id): id is string => Boolean(id));
  const activeVersions = activeVersionIds.length
    ? await db.leavePolicyVersion.findMany({
        where: { id: { in: activeVersionIds } },
        select: { id: true, classification: true, unit: true },
      })
    : [];
  const versionById = new Map(activeVersions.map((v) => [v.id, v]));

  const leaveTypeRows = leaveTypes.map((lt) => ({
    ...lt,
    defaultBalance: lt.defaultBalance.toNumber(),
    classification: lt.activeVersionId ? (versionById.get(lt.activeVersionId)?.classification ?? null) : null,
    unit: lt.activeVersionId ? (versionById.get(lt.activeVersionId)?.unit ?? null) : null,
  }));
  const balanceRows = balances.map((b) => ({
    ...b,
    balance: b.balance.toNumber(),
    leaveType: { ...b.leaveType, defaultBalance: b.leaveType.defaultBalance.toNumber() },
  }));

  // "Booked" per type, for the summary cards — units consumed this year
  // across approved requests, read off the already-computed
  // computedDurationUnits (falls back to a day-span count for older rows
  // written before that column existed).
  const bookedByType = new Map<string, number>();
  for (const r of myRequests) {
    if (r.status !== "approved") continue;
    if (r.fromDate.getFullYear() !== year && r.toDate.getFullYear() !== year) continue;
    const units =
      r.computedDurationUnits != null
        ? r.computedDurationUnits.toNumber()
        : r.halfDay
          ? 0.5
          : Math.floor((r.toDate.getTime() - r.fromDate.getTime()) / 86400000) + 1;
    bookedByType.set(r.leaveTypeId, (bookedByType.get(r.leaveTypeId) ?? 0) + units);
  }
  const bookedRows = Object.fromEntries(bookedByType);

  const holidayRows = holidays.map((h) => ({ id: h.id, date: h.date.toISOString(), name: h.name }));
  const absentDates = absentPunches.map((p) => p.date.toISOString());

  return (
    <div className="space-y-6">
      <LeavesClient
        myRequests={myRequestRows as LeavesClientProps["myRequests"]}
        leaveTypes={leaveTypeRows as LeavesClientProps["leaveTypes"]}
        balances={balanceRows as LeavesClientProps["balances"]}
        pendingApprovals={approvalRows as LeavesClientProps["pendingApprovals"]}
        canApprove={canApprove}
        bookedByType={bookedRows}
        holidays={holidayRows}
        absentDates={absentDates}
      />
    </div>
  );
}
