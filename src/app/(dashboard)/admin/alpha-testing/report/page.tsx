import { getSession } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { redirect } from "next/navigation";
import { AdminPanel, AdminPanelHeader } from "@/modules/admin/components/admin-workspace";
import { getFinalReport } from "@/modules/alpha-testing/report-service";

export default async function AlphaTestingReportPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const allowed = await can(session.user.id, "alpha_testing.thread.manage");
  if (!allowed) redirect("/admin/alpha-testing");

  const report = await getFinalReport(session.user.orgId!);

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      <AdminPanel>
        <AdminPanelHeader
          eyebrow="Evidence-based summary"
          title="Alpha Test Report"
          description={`Generated ${new Date(report.generatedAt).toLocaleString("en-IN")}. Every number below is a direct count of real database rows — no estimated or simulated coverage percentage.`}
        />

        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Virtual workforce</h3>
        <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">
          {report.agentsUsed.total} agents seeded ({report.agentsUsed.active} active), across{" "}
          {report.agentsUsed.departmentsCovered.length} departments: {report.agentsUsed.departmentsCovered.join(", ")}.
        </p>
        <ul className="mt-2 flex flex-col gap-1 text-sm">
          {Object.entries(report.agentsUsed.byTier).map(([tier, count]) => (
            <li key={tier} className="flex justify-between text-slate-700 dark:text-slate-300">
              <span>{tier}</span>
              <span className="font-medium">{count}</span>
            </li>
          ))}
        </ul>
      </AdminPanel>

      <AdminPanel>
        <AdminPanelHeader eyebrow="Audit trail" title={`Agent actions (${report.agentActions.total} total)`} />
        <ul className="flex flex-col gap-1 text-sm">
          {report.agentActions.byResult.map((r) => (
            <li key={r.result} className="flex justify-between text-slate-700 dark:text-slate-300">
              <span>{r.result}</span>
              <span className="font-medium">{r.count}</span>
            </li>
          ))}
          {report.agentActions.byResult.length === 0 && <li className="text-slate-500">No actions recorded yet.</li>}
        </ul>
      </AdminPanel>

      <AdminPanel>
        <AdminPanelHeader eyebrow="Coverage" title="Real workflows executed" />
        <ul className="flex flex-col gap-1 text-sm">
          {report.workflowsExecuted.map((w) => (
            <li key={w.workflow} className="flex justify-between text-slate-700 dark:text-slate-300">
              <span>{w.workflow}</span>
              <span className="font-medium">{w.count}</span>
            </li>
          ))}
          {report.workflowsExecuted.length === 0 && <li className="text-slate-500">None yet.</li>}
        </ul>
      </AdminPanel>

      <AdminPanel>
        <AdminPanelHeader eyebrow="Findings" title={`Alpha Testing threads (${report.alphaTestThreads.total} total)`} />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <h3 className="text-xs font-semibold uppercase text-slate-500">By status</h3>
            <ul className="mt-1 flex flex-col gap-1 text-sm">
              {report.alphaTestThreads.byStatus.map((t) => (
                <li key={t.status} className="flex justify-between text-slate-700 dark:text-slate-300">
                  <span>{t.status}</span>
                  <span className="font-medium">{t.count}</span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="text-xs font-semibold uppercase text-slate-500">By category</h3>
            <ul className="mt-1 flex flex-col gap-1 text-sm">
              {report.alphaTestThreads.byCategory.map((t) => (
                <li key={t.category} className="flex justify-between text-slate-700 dark:text-slate-300">
                  <span>{t.category}</span>
                  <span className="font-medium">{t.count}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </AdminPanel>

      <AdminPanel>
        <AdminPanelHeader eyebrow="Spend" title="Token usage / cost" />
        <p className="text-sm text-slate-700 dark:text-slate-300">
          Input tokens: {report.tokenUsage.totalInputTokens.toLocaleString()} · Output tokens:{" "}
          {report.tokenUsage.totalOutputTokens.toLocaleString()}
        </p>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{report.tokenUsage.costNote}</p>
      </AdminPanel>
    </div>
  );
}
