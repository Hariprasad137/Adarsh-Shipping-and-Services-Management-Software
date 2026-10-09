import { getSession } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { redirect } from "next/navigation";
import { Bug, CheckCircle2, ListChecks, Tags } from "lucide-react";
import { AdminPanel, AdminPanelHeader } from "@/modules/admin/components/admin-workspace";
import { getDashboardCounts } from "@/modules/alpha-testing/service";

function AdminMetricTile({
  icon,
  label,
  value,
  detail,
}: {
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
  detail: string;
}) {
  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm">
      <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
        <span className="text-(--frappe-primary)">{icon}</span>
        {label}
      </div>
      <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100">{value}</p>
      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{detail}</p>
    </div>
  );
}

export default async function AlphaTestingDashboardPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const allowed = await can(session.user.id, "alpha_testing.thread.manage");
  if (!allowed) redirect("/admin/alpha-testing");

  const counts = await getDashboardCounts(session.user.orgId!);
  const openCount = counts.byStatus.find((r) => r.status === "OPEN")?._count ?? 0;
  const resolvedCount =
    (counts.byStatus.find((r) => r.status === "CLOSED")?._count ?? 0) +
    (counts.byStatus.find((r) => r.status === "VERIFIED")?._count ?? 0);

  return (
    <div className="flex flex-col gap-6">
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" aria-label="Alpha Testing summary">
        <AdminMetricTile
          icon={<ListChecks aria-hidden="true" />}
          label="Total threads"
          value={counts.total}
          detail="Every AlphaTestThread row — no estimated coverage %"
        />
        <AdminMetricTile
          icon={<Bug aria-hidden="true" />}
          label="Open"
          value={openCount}
          detail="Awaiting triage or in progress"
        />
        <AdminMetricTile
          icon={<CheckCircle2 aria-hidden="true" />}
          label="Resolved"
          value={resolvedCount}
          detail="Verified or closed"
        />
        <AdminMetricTile
          icon={<Tags aria-hidden="true" />}
          label="Categories"
          value={counts.byCategory.length}
          detail="Distinct categories in use"
        />
      </section>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <AdminPanel>
          <AdminPanelHeader eyebrow="Breakdown" title="By status" />
          <ul className="flex flex-col gap-1 text-sm">
            {counts.byStatus.map((row) => (
              <li key={row.status} className="flex justify-between text-slate-700 dark:text-slate-300">
                <span>{row.status}</span>
                <span className="font-medium">{row._count}</span>
              </li>
            ))}
            {counts.byStatus.length === 0 && <li className="text-slate-500">No threads yet.</li>}
          </ul>
        </AdminPanel>
        <AdminPanel>
          <AdminPanelHeader eyebrow="Breakdown" title="By category" />
          <ul className="flex flex-col gap-1 text-sm">
            {counts.byCategory.map((row) => (
              <li key={row.category} className="flex justify-between text-slate-700 dark:text-slate-300">
                <span>{row.category}</span>
                <span className="font-medium">{row._count}</span>
              </li>
            ))}
            {counts.byCategory.length === 0 && <li className="text-slate-500">No threads yet.</li>}
          </ul>
        </AdminPanel>
      </div>
    </div>
  );
}
