"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle, RefreshCw } from "lucide-react";
import { ListPagination, paginate } from "@/components/data-display/list-pagination";
import type { getImportLogs } from "@/modules/crm/lead-source.service";

type ImportLog = Awaited<ReturnType<typeof getImportLogs>>[number];

const STATUS_STYLE: Record<string, string> = {
  SUCCESS: "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400",
  RUNNING: "bg-(--frappe-primary-soft) text-(--frappe-primary-strong)",
};

export function LogsTable({ logs }: { logs: ImportLog[] }) {
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(25);

  const { totalPages, currentPage, paginated } = paginate(logs, page, rowsPerPage);

  if (logs.length === 0) {
    return (
      <div className="p-12 text-center text-slate-500 dark:text-slate-400 text-xs">
        No sync execution entries found. Trigger an import run to capture metrics.
      </div>
    );
  }

  return (
    <>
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
            {paginated.map((log) => {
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
      <ListPagination
        page={currentPage}
        totalPages={totalPages}
        totalItems={logs.length}
        rowsPerPage={rowsPerPage}
        onPageChange={setPage}
        onRowsPerPageChange={(value) => {
          setRowsPerPage(value);
          setPage(1);
        }}
        itemLabel="log entries"
      />
    </>
  );
}
