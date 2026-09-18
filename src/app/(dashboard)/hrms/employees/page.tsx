import { IdCard } from "lucide-react";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import { can, requirePermission } from "@/lib/rbac";
import { listUsers } from "@/modules/core/user/service";
import { getOrg, getRoles } from "@/modules/core/organisation/service";
import { EmployeeDirectoryActions } from "./employee-directory-actions";
import { EmployeeList } from "./employee-list";
import { ROLE_GROUPS, primaryRoleFor } from "./employee-role-groups";

type EmployeeListProps = React.ComponentProps<typeof EmployeeList>;
type EmployeeDirectoryActionsProps = React.ComponentProps<
  typeof EmployeeDirectoryActions
>;

export default async function EmployeesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const session = await getSession();

  if (!session) redirect("/login");

  await requirePermission(session.user.id, "hrms.employee.read");

  const sp = await searchParams;
  const accountStatus =
    sp.active === undefined || sp.active === "all"
      ? undefined
      : sp.active === "true";
  const invitationStatus = sp.active === "invited" ? "INVITED" : undefined;
  const employeeStatus =
    sp.employeeStatus === "ACTIVE" || sp.employeeStatus === "EXITED"
      ? sp.employeeStatus
      : undefined;

  const [users, org, roles, canCreateEmployee] = await Promise.all([
    listUsers(session.user.orgId!, {
      branchId: sp.branchId,
      departmentId: sp.departmentId,
      roleId: sp.roleId,
      search: sp.search,
      active: accountStatus,
      invitationStatus,
      employeeStatus,
      onboardingStatus: sp.onboardingStatus,
      take: 10_000,
    }),
    getOrg(session.user.orgId!),
    getRoles(session.user.orgId!),
    can(session.user.id, "hrms.employee.create"),
  ]);

  const safeUsers = users.map((user) => {
    const { passwordHash, ...safeUser } = user;
    void passwordHash;
    return safeUser;
  });

  const groupCounts = ROLE_GROUPS.map((group) => ({
    label: group.label,
    count: safeUsers.filter((user) => primaryRoleFor(user) === group.key).length,
  })).filter((group) => group.count > 0);

  return (
    <div className="space-y-6">
      {/* Page header */}
      <section className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-xl bg-(--frappe-primary-soft) border border-(--frappe-primary-soft-border) flex items-center justify-center text-(--frappe-primary) shrink-0">
            <IdCard size={22} aria-hidden="true" />
          </div>
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-(--frappe-primary-strong) bg-(--frappe-primary-soft) px-2 py-0.5 rounded-md border border-(--frappe-primary-soft-border)">
              People Directory
            </span>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight mt-1">
              Employees
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 max-w-3xl">
              Manage employee records, reporting lines, access permissions, and departmental
              assignments across enterprise hubs.
            </p>
          </div>
        </div>

        {/* Metric counter bar — real counts from the same role-tier grouping used below */}
        <div className="flex items-center gap-2 self-start md:self-auto bg-white dark:bg-slate-900 p-1.5 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-xs flex-wrap">
          <div className="px-3 py-1 text-center border-r border-slate-100 dark:border-slate-800">
            <div className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 tracking-wider">
              Total Active
            </div>
            <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {safeUsers.length}
            </div>
          </div>
          {groupCounts.map((group, index) => (
            <div
              key={group.label}
              className={`px-3 py-1 text-center ${index < groupCounts.length - 1 ? "border-r border-slate-100 dark:border-slate-800" : ""}`}
            >
              <div className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 tracking-wider">
                {group.label}
              </div>
              <div className="text-sm font-bold text-slate-800 dark:text-slate-200">
                {group.count}
              </div>
            </div>
          ))}
        </div>
      </section>

      <EmployeeDirectoryActions
        canCreateEmployee={canCreateEmployee}
        org={org as EmployeeDirectoryActionsProps["org"]}
        roles={roles as EmployeeDirectoryActionsProps["roles"]}
        totalCount={safeUsers.length}
      />

      <EmployeeList
        currentUserId={session.user.id}
        users={safeUsers as EmployeeListProps["users"]}
      />
    </div>
  );
}
