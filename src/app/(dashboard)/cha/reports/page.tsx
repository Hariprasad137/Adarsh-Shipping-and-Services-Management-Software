import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { requirePermission } from "@/lib/rbac";
import { db } from "@/lib/db";
import { listCompletedChaJobsForReports } from "@/modules/cha/job-report";
import {
  TrendingUp,
  AlertTriangle,
  DollarSign,
  FileText,
  Search,
  Download,
  ExternalLink,
} from "lucide-react";

function formatInr(value: number) {
  const rounded = Math.round(value);
  const sign = rounded < 0 ? "-" : "";
  return `${sign}₹${Math.abs(rounded).toLocaleString("en-IN")}`;
}

const cardClass =
  "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs";

export default async function ChaReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[] }>;
}) {
  const session = await getSession();
  if (!session?.user) redirect("/login");

  const orgId = session.user.orgId;
  if (!orgId) redirect("/setup");

  // Require audit view permission
  await requirePermission(session.user.id, "cha.audit.view");
  const resolvedSearchParams = await searchParams;
  const jobReportQuery = Array.isArray(resolvedSearchParams.q)
    ? resolvedSearchParams.q[0] || ""
    : resolvedSearchParams.q || "";

  // Parallelize all independent queries
  const [stageCounts, advances, expenses, delayedFilings, auditLogsRaw, completedReportJobs] = await Promise.all([
    db.chaJob.groupBy({
      by: ["stage"],
      where: { orgId, deletedAt: null },
      _count: { id: true },
    }),
    db.chaCustomerAdvance.findMany({
      where: { job: { orgId, deletedAt: null } },
      include: { receipts: true },
    }),
    db.chaExpensePayment.findMany({
      where: { request: { orgId, job: { deletedAt: null } } },
    }),
    db.chaFiling.findMany({
      where: {
        job: { orgId, deletedAt: null },
        status: "FILED",
        delayReason: { not: null },
      },
      include: {
        job: { include: { customer: true } },
      },
      orderBy: { actualFilingDate: "desc" },
      take: 10,
    }),
    db.chaAuditLog.findMany({
      where: { orgId },
      orderBy: { timestamp: "desc" },
      include: {
        job: { select: { jobNumber: true } },
      },
      take: 15,
    }),
    listCompletedChaJobsForReports(orgId, jobReportQuery),
  ]);

  const stageMap: Record<string, number> = {
    DOCUMENT_COLLECTION: 0,
    CHECKLIST_PREPARATION: 0,
    CHECKLIST_APPROVAL: 0,
    FILING: 0,
    FILED: 0,
  };
  stageCounts.forEach((sc) => {
    stageMap[sc.stage] = sc._count.id;
  });

  const totalExpectedAdvance = advances.reduce(
    (sum, a) => sum + Number(a.expectedAmount || 0),
    0
  );
  const totalReceivedAdvance = advances.reduce(
    (sum, a) =>
      sum + a.receipts.reduce((tot, r) => tot + Number(r.amount), 0),
    0
  );

  const totalDisbursedExpense = expenses.reduce(
    (sum, e) => sum + Number(e.amountPaid || 0),
    0
  );

  const actorIds = Array.from(new Set(auditLogsRaw.map((l) => l.actorId)));
  const actors = await db.user.findMany({
    where: { id: { in: actorIds } },
    select: { id: true, name: true },
  });
  const actorMap = new Map(actors.map((a) => [a.id, { name: a.name }]));

  const auditLogs = auditLogsRaw.map((l) => ({
    ...l,
    actor: actorMap.get(l.actorId) || { name: "System" },
  }));

  return (
    <div className="space-y-4">
      {/* Grid: Financial & General Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {/* Card: Client Advances */}
        <div className={`${cardClass} p-5 space-y-3`}>
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-[11px] uppercase tracking-wider font-semibold">Client Advances</span>
            <DollarSign size={18} className="text-(--frappe-primary)" />
          </div>
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-slate-500 dark:text-slate-400 font-medium">Expected Billing:</span>
              <span className="text-slate-800 dark:text-slate-100">{formatInr(totalExpectedAdvance)}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-slate-500 dark:text-slate-400 font-medium">Collected:</span>
              <span className="text-emerald-600 dark:text-emerald-400">{formatInr(totalReceivedAdvance)}</span>
            </div>
            <div className="border-t border-slate-200/90 dark:border-slate-800 pt-1.5 flex justify-between text-xs">
              <span className="text-slate-500 dark:text-slate-400 font-semibold">Outstanding Balance:</span>
              <span className="text-amber-600 dark:text-amber-400">
                {formatInr(Math.max(0, totalExpectedAdvance - totalReceivedAdvance))}
              </span>
            </div>
          </div>
        </div>

        {/* Card: Operational Disbursements */}
        <div className={`${cardClass} p-5 space-y-3`}>
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-[11px] uppercase tracking-wider font-semibold">Operational Outlays</span>
            <DollarSign size={18} className="text-amber-500" />
          </div>
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-slate-500 dark:text-slate-400 font-medium">Total Paid Expenses:</span>
              <span className="text-slate-800 dark:text-slate-100">{formatInr(totalDisbursedExpense)}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-slate-500 dark:text-slate-400 font-medium">Net Financed Balance:</span>
              <span className="text-emerald-600 dark:text-emerald-400">
                {formatInr(totalReceivedAdvance - totalDisbursedExpense)}
              </span>
            </div>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 italic border-t border-slate-200/90 dark:border-slate-800 pt-1.5 leading-relaxed">
              Financial health metric mapping advanced client payments against cash outlays for clearance services.
            </p>
          </div>
        </div>

        {/* Card: Stage distributions */}
        <div className={`${cardClass} p-5 space-y-3`}>
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
            <span className="text-[11px] uppercase tracking-wider font-semibold">Workflow Pipelines</span>
            <TrendingUp size={18} className="text-(--frappe-primary)" />
          </div>
          <div className="space-y-1 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-500 dark:text-slate-400">Doc Collection:</span>
              <span className="text-slate-800 dark:text-slate-100">{stageMap.DOCUMENT_COLLECTION}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500 dark:text-slate-400">Checklist Prep:</span>
              <span className="text-slate-800 dark:text-slate-100">{stageMap.CHECKLIST_PREPARATION}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500 dark:text-slate-400">Checklist Approval:</span>
              <span className="text-slate-800 dark:text-slate-100">{stageMap.CHECKLIST_APPROVAL}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500 dark:text-slate-400">Filing Stage:</span>
              <span className="text-slate-800 dark:text-slate-100">{stageMap.FILING}</span>
            </div>
            <div className="flex justify-between border-t border-slate-200/90 dark:border-slate-800 pt-1">
              <span className="text-slate-500 dark:text-slate-400 font-semibold">Completed / Filed:</span>
              <span className="text-emerald-600 dark:text-emerald-400">{stageMap.FILED}</span>
            </div>
          </div>
        </div>
      </div>

      <div className={`${cardClass} p-6`}>
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <FileText size={18} className="text-(--frappe-primary)" />
              <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100">Completed Job MIS Reports</h2>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Search by job number. Reports are generated only after the job reaches FILED / COMPLETE.
            </p>
          </div>
          <form className="flex w-full gap-2 lg:max-w-xl">
            <div className="relative min-w-0 flex-1">
              <Search
                size={16}
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <Input
                name="q"
                defaultValue={jobReportQuery}
                placeholder="Search completed job number..."
                className="h-11 w-full pl-9 text-sm"
              />
            </div>
            <Button type="submit">Search</Button>
          </form>
        </div>

        <div className="mt-5 overflow-x-auto rounded-xl border border-slate-200/90 dark:border-slate-800">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-200/90 dark:border-slate-800">
                <th className="px-4 py-2.5">Job Number</th>
                <th className="px-4 py-2.5">Customer</th>
                <th className="px-4 py-2.5">Filed On</th>
                <th className="px-4 py-2.5">Expense MIS</th>
                <th className="px-4 py-2.5">Report Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {completedReportJobs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-xs italic text-slate-500 dark:text-slate-400">
                    No completed jobs found for this report search.
                  </td>
                </tr>
              ) : (
                completedReportJobs.map((job) => {
                  const requested = job.expenseRequests.reduce(
                    (total, request) => total + request.lines.reduce((sum, line) => sum + Number(line.amount), 0),
                    0,
                  );
                  const paid = job.expenseRequests.reduce(
                    (total, request) => total + request.payments.reduce((sum, payment) => sum + Number(payment.amountPaid), 0),
                    0,
                  );
                  return (
                    <tr key={job.id}>
                      <td className="px-4 py-2.5">
                        <div className="font-medium text-(--frappe-primary)">{job.jobNumber}</div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400">{job.title}</div>
                      </td>
                      <td className="px-4 py-2.5 text-slate-700 dark:text-slate-300">{job.customer.name}</td>
                      <td className="px-4 py-2.5 text-slate-600 dark:text-slate-300">
                        {job.filing?.actualFilingDate
                          ? new Date(job.filing.actualFilingDate).toLocaleDateString("en-IN")
                          : new Date(job.updatedAt).toLocaleDateString("en-IN")}
                      </td>
                      <td className="px-4 py-2.5 text-slate-600 dark:text-slate-300">
                        <span className="text-slate-500 dark:text-slate-400">Requested</span> {formatInr(requested)}
                        {" · "}
                        <span className="text-slate-500 dark:text-slate-400">Paid</span> {formatInr(paid)}
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="flex flex-wrap gap-2">
                          <Link
                            href={`/api/cha/reports/jobs/${job.id}`}
                            target="_blank"
                            className="inline-flex items-center gap-1 rounded-lg border border-(--frappe-primary-soft-border) bg-(--frappe-primary-soft) px-3 py-1.5 text-xs font-medium uppercase tracking-wide text-(--frappe-primary-strong)"
                          >
                            <ExternalLink size={13} /> View PDF
                          </Link>
                          <Link
                            href={`/api/cha/reports/jobs/${job.id}?download=true`}
                            className="inline-flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-slate-800 px-3 py-1.5 text-xs font-medium uppercase tracking-wide text-slate-600 dark:text-slate-300"
                          >
                            <Download size={13} /> Download
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Left: Delayed filings reports */}
        <div className={`${cardClass} lg:col-span-2 p-6 space-y-4`}>
          <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-2">
            <AlertTriangle size={18} className="text-amber-500" /> Delay-Justified Customs Filings
          </h2>

          {delayedFilings.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 italic p-4 border border-dashed border-slate-200/90 dark:border-slate-800 rounded-lg">
              No filing delays reported in this organization. Excellent compliance timeline!
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-200/90 dark:border-slate-800">
                    <th className="px-4 py-2.5">Job Number</th>
                    <th className="px-4 py-2.5">Customer Name</th>
                    <th className="px-4 py-2.5">Actual Date Filed</th>
                    <th className="px-4 py-2.5">BOE Ref Number</th>
                    <th className="px-4 py-2.5">Delay Reasons</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {delayedFilings.map((f) => (
                    <tr key={f.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="px-4 py-2.5 font-semibold text-(--frappe-primary)">
                        {f.job.jobNumber}
                      </td>
                      <td className="px-4 py-2.5 text-slate-800 dark:text-slate-100">{f.job.customer.name}</td>
                      <td className="px-4 py-2.5 text-slate-500 dark:text-slate-400">
                        {f.actualFilingDate ? new Date(f.actualFilingDate).toLocaleDateString("en-IN", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        }) : "—"}
                      </td>
                      <td className="px-4 py-2.5 text-slate-500 dark:text-slate-400">{f.filingRef}</td>
                      <td className="px-4 py-2.5 text-xs text-rose-600 dark:text-rose-400 leading-relaxed font-medium max-w-xs truncate">
                        {f.delayReason}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Right: Full organization Audit Logs feed */}
        <div className={`${cardClass} p-6 space-y-4`}>
          <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-2">
            <FileText size={18} className="text-(--frappe-primary)" /> Organization Audit Feed
          </h2>

          <div className="space-y-3 max-h-[450px] overflow-y-auto pr-1">
            {auditLogs.map((log) => (
              <div key={log.id} className="text-xs p-3 bg-slate-50 dark:bg-slate-800/40 border border-slate-200/90 dark:border-slate-800 rounded-xl space-y-1.5">
                <div className="flex items-center justify-between border-b border-slate-200/90 dark:border-slate-800 pb-1">
                  <span className="font-bold text-(--frappe-primary)">{log.job?.jobNumber || "System"}</span>
                  <span className="text-[9px] text-slate-500 dark:text-slate-400">
                    {new Date(log.timestamp).toLocaleDateString("en-IN", {
                      day: "2-digit",
                      month: "short",
                    })}
                  </span>
                </div>
                <p className="font-semibold text-[11px] uppercase tracking-wide text-slate-800 dark:text-slate-100 leading-tight">
                  {log.event.replace(/_/g, " ")}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                  &quot;{log.remarks}&quot;
                </p>
                <div className="flex justify-between items-center text-[9px] text-slate-500 dark:text-slate-400">
                  <span>Actor: {log.actor.name}</span>
                  {log.newState && (
                    <span>State: {log.newState}</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
