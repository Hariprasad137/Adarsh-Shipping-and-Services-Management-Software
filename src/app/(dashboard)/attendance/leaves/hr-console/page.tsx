import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import { can } from "@/lib/rbac";
import { db } from "@/lib/db";
import { HrConsoleClient } from "./hr-console-client";
import { ShieldAlert } from "lucide-react";

export default async function LeaveHrConsolePage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const authorized = await can(session.user.id, "attendance.leave.manage");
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
            You need HR/admin leave-management permissions to view this console. Contact your administrator if you believe this is a mistake.
          </p>
        </div>
      </div>
    );
  }

  const orgId = session.user.orgId!;

  const [employees, leaveTypes, pendingCompOff, pendingGrants] = await Promise.all([
    db.user.findMany({
      where: { orgId, active: true },
      select: { id: true, name: true, employeeNumber: true },
      orderBy: { name: "asc" },
    }),
    db.leaveType.findMany({ where: { orgId }, orderBy: { name: "asc" } }),
    db.compOffCredit.findMany({
      where: { orgId, status: "PENDING_APPROVAL" },
      include: { user: { select: { name: true } } },
      orderBy: { earnedDate: "desc" },
    }),
    db.leaveGrant.findMany({
      where: { orgId, status: "PENDING" },
      include: { user: { select: { name: true } }, leaveType: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return (
    <HrConsoleClient
      employees={employees.map((e) => ({ id: e.id, name: e.name, employeeNumber: e.employeeNumber }))}
      leaveTypes={leaveTypes.map((lt) => ({ id: lt.id, name: lt.name }))}
      pendingCompOff={pendingCompOff.map((c) => ({
        id: c.id,
        userName: c.user.name,
        earnedDate: c.earnedDate.toISOString(),
        sourceType: c.sourceType,
        units: c.units.toNumber(),
      }))}
      pendingGrants={pendingGrants.map((g) => ({
        id: g.id,
        userName: g.user.name,
        leaveTypeName: g.leaveType.name,
        amount: g.amount.toNumber(),
        reason: g.reason,
      }))}
    />
  );
}
