import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import { can } from "@/lib/rbac";
import { db } from "@/lib/db";
import { PoliciesClient } from "./policies-client";
import { ShieldAlert } from "lucide-react";

export default async function LeavePoliciesPage() {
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
            You need HR/admin leave-management permissions to configure leave policies. Contact your administrator if you believe this is a mistake.
          </p>
        </div>
      </div>
    );
  }

  const [leaveTypes, departments, branches, divisions, employees, roles] = await Promise.all([
    db.leaveType.findMany({
      where: { orgId: session.user.orgId! },
      include: { versions: { orderBy: { version: "desc" } } },
      orderBy: { name: "asc" },
    }),
    db.department.findMany({ where: { orgId: session.user.orgId! }, orderBy: { name: "asc" } }),
    db.branch.findMany({ where: { orgId: session.user.orgId! }, orderBy: { name: "asc" } }),
    db.division.findMany({ where: { orgId: session.user.orgId! }, orderBy: { name: "asc" } }),
    db.user.findMany({
      where: { orgId: session.user.orgId!, active: true },
      select: { id: true, name: true, designation: true, employmentType: true },
      orderBy: { name: "asc" },
    }),
    db.role.findMany({ where: { orgId: session.user.orgId! }, orderBy: { name: "asc" } }),
  ]);

  const designations = [...new Set(employees.map((e) => e.designation).filter((d): d is string => Boolean(d)))].sort();
  const employmentTypes = [...new Set(employees.map((e) => e.employmentType).filter((t): t is string => Boolean(t)))].sort();

  const rows = leaveTypes.map((lt) => ({
    id: lt.id,
    name: lt.name,
    code: lt.code,
    icon: lt.icon,
    color: lt.color,
    isCompOffType: lt.isCompOffType,
    activeVersionId: lt.activeVersionId,
    versions: lt.versions.map((v) => ({
      id: v.id,
      version: v.version,
      status: v.status,
      classification: v.classification,
      entitlementModel: v.entitlementModel,
      effectiveFrom: v.effectiveFrom.toISOString(),
    })),
  }));

  return (
    <PoliciesClient
      leaveTypes={rows}
      departments={departments.map((d) => ({ id: d.id, name: d.name }))}
      branches={branches.map((b) => ({ id: b.id, name: b.name }))}
      divisions={divisions.map((d) => ({ id: d.id, name: d.name }))}
      designations={designations}
      employmentTypes={employmentTypes}
      employees={employees.map((e) => ({ id: e.id, name: e.name }))}
      roles={roles.map((r) => ({ id: r.id, name: r.name }))}
    />
  );
}
