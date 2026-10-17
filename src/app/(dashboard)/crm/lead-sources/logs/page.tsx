import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { requirePermission } from "@/lib/rbac";
import { getImportLogs } from "@/modules/crm/lead-source.service";
import { ArrowLeft, History, AlertTriangle } from "lucide-react";
import { LogsTable } from "./logs-table";

function GuardState({ title, description }: { title: string; description: string }) {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-10 flex flex-col items-center text-center">
      <AlertTriangle size={22} className="text-rose-500 mb-2" />
      <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">{title}</h3>
      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{description}</p>
    </div>
  );
}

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

      <LogsTable logs={logs} />
    </div>
  );
}
