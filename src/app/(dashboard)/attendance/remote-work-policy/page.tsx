import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import { can } from "@/lib/rbac";
import { listModuleItems } from "@/lib/module-list-settings";
import { REMOTE_WORK_POLICY_MODULE, RemoteWorkPolicyConfigSchema } from "@/modules/attendance/remote-work-policy-settings";
import { RemoteWorkPolicyClient } from "./remote-work-policy-client";
import { ShieldAlert } from "lucide-react";

export default async function RemoteWorkPolicyPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const authorized = await can(session.user.id, "attendance.punch.manage");
  if (!authorized) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center shadow-sm">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-rose-50 dark:bg-rose-950 border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400">
            <ShieldAlert size={22} aria-hidden="true" />
          </div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">
            Attendance
          </span>
          <h1 className="mt-1 text-xl font-bold text-slate-900 dark:text-slate-100">
            Access denied
          </h1>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            You need attendance-management permissions to configure remote work policies.
          </p>
        </div>
      </div>
    );
  }

  const items = await listModuleItems(session.user.orgId!, REMOTE_WORK_POLICY_MODULE, RemoteWorkPolicyConfigSchema);
  return <RemoteWorkPolicyClient initialItems={items} />;
}
