import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { requirePermission } from "@/lib/rbac";
import { getJustdialConfig, getImportLogs, setImportingLock } from "@/modules/crm/lead-source.service";
import { ImportButtons } from "./import-button";
import { JustdialToggle } from "./justdial-toggle";
import {
  AlertTriangle,
  Settings,
  History,
  CheckCircle,
  AlertCircle,
  HelpCircle,
  ArrowRight,
  TrendingUp,
} from "lucide-react";

export default async function CrmLeadSourcesPage() {
  const session = await getSession();
  if (!session?.user) redirect("/login");

  const orgId = session.user.orgId;
  if (!orgId) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-10 flex flex-col items-center text-center">
        <AlertTriangle size={22} className="text-rose-500 mb-2" />
        <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">Configuration required</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Missing organisation context.</p>
      </div>
    );
  }

  try {
    await requirePermission(session.user.id, "crm.leadSource.read");
  } catch {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-10 flex flex-col items-center text-center">
        <AlertTriangle size={22} className="text-amber-500 mb-2" />
        <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">Access restricted</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          You do not have permission to view CRM Lead Sources.
        </p>
      </div>
    );
  }

  let config = await getJustdialConfig(orgId);
  const logs = await getImportLogs(orgId, 5);

  if (config && config.isImporting) {
    const globalForScraper = globalThis as unknown as { justdialStatus?: Record<string, any> };
    const memStatus = globalForScraper.justdialStatus?.[orgId]?.status;
    if (memStatus !== "RUNNING") {
      console.log(`[Justdial Lock Recovery] Resetting stuck database lock for org ${orgId} on page load.`);
      await setImportingLock(orgId, false);
      config = await getJustdialConfig(orgId);
    }
  }

  // Scraper runs retry transient failures (blocked page, browser launch
  // hiccup, etc.) on their own — see runJustdialImport in
  // justdial-import.service.ts. Only a confirmed dead session, tagged with
  // COOKIE_EXPIRED_TAG there, should ask the user to act.
  const COOKIE_EXPIRED_TAG = "[COOKIE_EXPIRED]";
  const lastLog = logs[0];
  const isOffline =
    Boolean(config?.isActive) &&
    lastLog?.status === "FAILED" &&
    Boolean(lastLog.errorMessage?.startsWith(COOKIE_EXPIRED_TAG));
  const lastErrorMessage = lastLog?.errorMessage?.replace(`${COOKIE_EXPIRED_TAG} `, "") ?? null;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-5 space-y-4 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 flex items-center justify-center font-black text-xl">
                  JD
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">Justdial Importer</h3>
                  <span className="text-xs text-slate-500 dark:text-slate-400">RPA Persistent Browser Automation</span>
                </div>
              </div>

              {!config ? (
                <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Not Configured
                </span>
              ) : isOffline ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-200/80 dark:border-rose-800 uppercase tracking-wider animate-pulse">
                  <AlertCircle size={12} /> Offline (Update Needed)
                </span>
              ) : config.isActive ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 uppercase tracking-wider">
                  <CheckCircle size={12} /> Active
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 uppercase tracking-wider">
                  <AlertCircle size={12} /> Disabled
                </span>
              )}
            </div>
            {config ? (
              <div className="flex justify-end">
                <JustdialToggle initialActive={config.isActive} />
              </div>
            ) : null}

            <p className="text-slate-500 dark:text-slate-400 text-xs leading-relaxed">
              Connects to your Justdial business listing dashboard using Playwright browser context, loading
              injected active session cookies. Automatically expands inquiries detail cards to retrieve client
              contact information, location, query category, and rating status without mass scraping.
            </p>

            {isOffline ? (
              <div className="flex items-start gap-2.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-200/80 dark:border-rose-800 p-3 rounded-xl text-xs text-rose-600 dark:text-rose-400">
                <AlertCircle size={16} className="shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <span className="font-bold">Integration Offline</span>
                  <p className="text-slate-500 dark:text-slate-400 leading-relaxed">
                    The latest automation run failed:{" "}
                    <span className="text-rose-600 dark:text-rose-400">
                      &quot;{lastErrorMessage || "Unknown scraper error"}&quot;
                    </span>
                    . Justdial redirected the scraper to its login page, which means the saved session cookies
                    are no longer valid. Please export fresh cookies and update the importer configuration.
                  </p>
                </div>
              </div>
            ) : null}

            {config ? (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4 bg-slate-50 dark:bg-slate-800/60 p-4 rounded-xl border border-slate-200/70 dark:border-slate-700 text-xs">
                <div>
                  <span className="text-slate-500 dark:text-slate-400 block">Mode</span>
                  <span className="font-semibold text-slate-900 dark:text-slate-100 uppercase">
                    {config.importMode}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400 block">Interval</span>
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    {config.importMode === "SCHEDULED" ? config.scheduleInterval : "Manual Only"}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400 block">Max Leads / Run</span>
                  <span className="font-semibold text-(--frappe-primary)">{config.maxLeads} leads</span>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400 block">Duplicate Handling</span>
                  <span className="font-semibold text-slate-900 dark:text-slate-100 uppercase">
                    {config.duplicateHandling.replace("_", " ")}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400 block">Last Synced</span>
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    {config.lastSyncedAt ? new Date(config.lastSyncedAt).toLocaleString("en-IN") : "Never"}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 dark:text-slate-400 block">Default Owner</span>
                  <span className="font-semibold text-slate-900 dark:text-slate-100">{config.defaultOwner.name}</span>
                </div>
              </div>
            ) : (
              <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-dashed border-slate-200 dark:border-slate-700 text-center text-xs text-slate-500 dark:text-slate-400">
                Setup your Justdial parameters to authorize session cookie injection.
              </div>
            )}
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-slate-100 dark:border-slate-800 pt-4">
            <Link
              href="/crm/lead-sources/justdial"
              className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 text-xs font-semibold transition-colors"
            >
              <Settings size={14} />
              <span>Configure Importer</span>
            </Link>

            {config ? <ImportButtons isImporting={config.isImporting} orgId={config.orgId} /> : null}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-5 space-y-4 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
              <TrendingUp size={16} className="text-(--frappe-primary)" />
              <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider">
                Sync Quick Stats
              </h3>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs py-1.5 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500 dark:text-slate-400">Total JD Snapshots</span>
                <span className="font-bold text-slate-900 dark:text-slate-100">
                  {logs.length > 0 ? logs.reduce((acc, log) => acc + log.totalScanned, 0) : 0}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs py-1.5 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500 dark:text-slate-400">Success Ingestions</span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400">
                  {logs.length > 0 ? logs.reduce((acc, log) => acc + log.newLeads, 0) : 0}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs py-1.5 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500 dark:text-slate-400">Duplicates Handled</span>
                <span className="font-bold text-amber-600 dark:text-amber-400">
                  {logs.length > 0 ? logs.reduce((acc, log) => acc + log.updatedLeads, 0) : 0}
                </span>
              </div>
            </div>
          </div>

          <div className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200/70 dark:border-slate-700 space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-300">
              <HelpCircle size={14} className="text-(--frappe-primary)" />
              <span>Cookie Synchronization</span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
              Playwright uses the cookie JSON saved in your configuration parameters. If login expired warnings
              appear, export cookies from your authenticated Justdial desktop tab and paste the text block.
            </p>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <History size={16} className="text-(--frappe-primary)" />
            <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider">
              Recent Import Runs
            </h3>
          </div>
          {logs.length > 0 ? (
            <Link
              href="/crm/lead-sources/logs"
              className="flex items-center gap-1 text-(--frappe-primary) hover:underline text-xs font-semibold transition-all"
            >
              <span>See Full Logs</span>
              <ArrowRight size={14} />
            </Link>
          ) : null}
        </div>

        {logs.length === 0 ? (
          <div className="p-8 text-center text-slate-500 dark:text-slate-400 text-xs">
            No recent import activities found. Trigger a manual sync run above.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800">
                  <th className="text-left px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    Start Date/Time
                  </th>
                  <th className="text-left px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    Duration
                  </th>
                  <th className="text-left px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    Status
                  </th>
                  <th className="text-center px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    Total Scanned
                  </th>
                  <th className="text-center px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    New Leads
                  </th>
                  <th className="text-center px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    Updated
                  </th>
                  <th className="text-left px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    Message
                  </th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => {
                  const duration = log.completedAt
                    ? `${Math.round((new Date(log.completedAt).getTime() - new Date(log.startedAt).getTime()) / 1000)}s`
                    : "Running";
                  return (
                    <tr
                      key={log.id}
                      className="border-b border-slate-100 dark:border-slate-800 last:border-0 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
                    >
                      <td className="px-4 py-3 font-semibold text-slate-900 dark:text-slate-100">
                        {new Date(log.startedAt).toLocaleString("en-IN")}
                      </td>
                      <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{duration}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            log.status === "SUCCESS"
                              ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400"
                              : log.status === "RUNNING"
                                ? "bg-(--frappe-primary-soft) text-(--frappe-primary-strong)"
                                : "bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400"
                          }`}
                        >
                          {log.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center font-bold text-slate-900 dark:text-slate-100">
                        {log.totalScanned}
                      </td>
                      <td className="px-4 py-3 text-center font-bold text-(--frappe-primary)">{log.newLeads}</td>
                      <td className="px-4 py-3 text-center font-bold text-amber-600 dark:text-amber-400">
                        {log.updatedLeads}
                      </td>
                      <td
                        className="px-4 py-3 text-slate-500 dark:text-slate-400 truncate max-w-xs"
                        title={log.errorMessage || undefined}
                      >
                        {log.errorMessage?.replace(`${COOKIE_EXPIRED_TAG} `, "") || "-"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
