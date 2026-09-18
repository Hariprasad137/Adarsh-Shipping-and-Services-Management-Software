import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { requirePermission } from "@/lib/rbac";
import { getImportLogs } from "@/modules/crm/lead-source.service";
import { ArrowLeft, History, AlertTriangle, CheckCircle, RefreshCw } from "lucide-react";

function GuardState({ title, description }: { title: string; description: string }) {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-10 flex flex-col items-center text-center">
      <AlertTriangle size={22} className="text-rose-500 mb-2" />
      <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">{title}</h3>
      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{description}</p>
    </div>
  );
}

const STATUS_STYLE: Record<string, string> = {
  SUCCESS: "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400",
  RUNNING: "bg-(--frappe-primary-soft) text-(--frappe-primary-strong)",
};

export default async function CrmLeadSourcesLogsPage() {
  const session = await getSession();
  if (!session?.user) redirect("/login");

  const orgId = session.user.orgId;
  if (!orgId) {
    return <GuardState title="Configuration required" description="Missing organisation context." />;
  }

  // Permission Guard
  try {
    await requirePermission(session.user.id, "crm.leadSource.read");
  } catch {
    return <GuardState title="Access restricted" description="You do not have permission to view CRM Lead Source logs." />;
  }

  const logs = await getImportLogs(orgId, 100);

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-5 space-y-4">
      <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 border-b border-slate-200/90 dark:border-slate-800 pb-3">
        <Link
          href="/crm/lead-sources"
          className="p-1.5 text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <ArrowLeft className="size-4" />
        </Link>
        <History className="size-4.5 text-(--frappe-primary)" />
        <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">Ingestion Run Audit Log</h3>
      </div>

      {logs.length === 0 ? (
        <div className="p-12 text-center text-slate-500 dark:text-slate-400 text-xs">
          No sync execution entries found. Trigger an import run to capture metrics.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse text-slate-600 dark:text-slate-300">
            <thead>
              <tr className="border-b border-slate-200/90 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <th className="px-4 py-3">Start Date/Time</th>
                <th className="px-4 py-3">Duration</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-center">Scanned</th>
                <th className="px-4 py-3 text-center">New Leads</th>
                <th className="px-4 py-3 text-center">Updated Duplicates</th>
                <th className="px-4 py-3 text-center">Failed</th>
                <th className="px-4 py-3">Errors / Messages</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {logs.map((log) => {
                const duration = log.completedAt
                  ? `${Math.round((new Date(log.completedAt).getTime() - new Date(log.startedAt).getTime()) / 1000)}s`
                  : "Running";
                return (
                  <tr key={log.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="px-4 py-3 font-semibold text-slate-800 dark:text-slate-100">
                      {new Date(log.startedAt).toLocaleString("en-IN")}
                    </td>
                    <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{duration}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider flex items-center gap-1 w-max ${
                        STATUS_STYLE[log.status] ?? "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400"
                      }`}>
                        {log.status === "SUCCESS" ? (
                          <CheckCircle className="size-2.5" />
                        ) : log.status === "RUNNING" ? (
                          <RefreshCw className="size-2.5 animate-spin" />
                        ) : (
                          <AlertTriangle className="size-2.5" />
                        )}
                        <span>{log.status}</span>
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center font-bold text-slate-800 dark:text-slate-100">{log.totalScanned}</td>
                    <td className="px-4 py-3 text-center font-bold text-(--frappe-primary-strong)">{log.newLeads}</td>
                    <td className="px-4 py-3 text-center font-bold text-amber-600 dark:text-amber-400">{log.updatedLeads}</td>
                    <td className="px-4 py-3 text-center font-bold text-rose-600 dark:text-rose-400">{log.failedLeads}</td>
                    <td className="px-4 py-3 text-slate-500 dark:text-slate-400 max-w-sm wrap-break-word leading-relaxed">
                      {log.errorMessage || "-"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
