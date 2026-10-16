import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import { can } from "@/lib/rbac";
import { db } from "@/lib/db";
import { TeamCalendarClient } from "./team-calendar-client";
import { ShieldAlert } from "lucide-react";

export default async function TeamCalendarPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/login");

  const authorized = await can(session.user.id, "attendance.leave.approve");
  if (!authorized) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center shadow-sm">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-rose-50 dark:bg-rose-950 border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400">
            <ShieldAlert size={22} aria-hidden="true" />
          </div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">
            Leave management
          </span>
          <h1 className="mt-1 text-xl font-bold text-slate-900 dark:text-slate-100">
            Access denied
          </h1>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            You need leave-approval permissions to view team leave calendars. Contact your administrator if you believe this is a mistake.
          </p>
        </div>
      </div>
    );
  }

  const { month } = await searchParams;
  const now = new Date();
  const [paramYear, paramMonth] = month?.match(/^\d{4}-\d{2}$/)
    ? month.split("-").map(Number)
    : [now.getUTCFullYear(), now.getUTCMonth() + 1];
  const monthStart = new Date(Date.UTC(paramYear, paramMonth - 1, 1));
  const monthEnd = new Date(Date.UTC(paramYear, paramMonth, 0));
  const prevMonth = new Date(Date.UTC(paramYear, paramMonth - 2, 1));
  const nextMonth = new Date(Date.UTC(paramYear, paramMonth, 1));
  const fmtMonthParam = (d: Date) =>
    `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;

  const reports = await db.user.findMany({
    where: { managerId: session.user.id, active: true },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });
  const reportIds = reports.map((r) => r.id);

  const requests =
    reportIds.length === 0
      ? []
      : await db.leaveRequest.findMany({
          where: {
            userId: { in: reportIds },
            status: { in: ["pending", "PENDING_APPROVAL", "approved", "APPROVED"] },
            fromDate: { lte: monthEnd },
            toDate: { gte: monthStart },
          },
          include: { leaveType: { select: { name: true } } },
          orderBy: { fromDate: "asc" },
        });

  // Privacy-safe: expose only "who is out" and the date span, not the
  // reason/notes field (spec §41 — coworkers see "Out of Office", not the
  // underlying medical/personal detail).
  const entries = requests.map((r) => {
    const report = reports.find((rep) => rep.id === r.userId);
    return {
      id: r.id,
      employeeName: report?.name ?? "Unknown",
      leaveTypeName: r.leaveType.name,
      fromDate: r.fromDate.toISOString(),
      toDate: r.toDate.toISOString(),
      status: r.status,
    };
  });

  return (
    <TeamCalendarClient
      monthLabel={monthStart.toLocaleDateString("en-IN", { month: "long", year: "numeric" })}
      monthStart={monthStart.toISOString()}
      monthEnd={monthEnd.toISOString()}
      prevMonthHref={`?month=${fmtMonthParam(prevMonth)}`}
      nextMonthHref={`?month=${fmtMonthParam(nextMonth)}`}
      reports={reports}
      entries={entries}
    />
  );
}
