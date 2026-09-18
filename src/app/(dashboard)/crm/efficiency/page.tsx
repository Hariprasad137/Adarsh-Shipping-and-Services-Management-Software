import { redirect } from "next/navigation";
import Link from "next/link";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";
import { AlertTriangle, Clock, TrendingUp, UserCheck } from "lucide-react";

export default async function CrmEfficiencyPage() {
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
    await requirePermission(session.user.id, "crm.access");
  } catch {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-10 flex flex-col items-center text-center">
        <AlertTriangle size={22} className="text-amber-500 mb-2" />
        <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">Access restricted</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          You do not have the required permissions to view this page.
        </p>
      </div>
    );
  }

  const [leads, timelineEvents, deals, workTimeLogs, users] = await Promise.all([
    db.crmLead.findMany({
      where: { orgId },
      select: {
        id: true,
        createdAt: true,
        isConverted: true,
        convertedAt: true,
        ownerId: true,
        firstName: true,
        lastName: true,
        company: true,
      },
    }),
    db.crmTimelineEvent.findMany({
      where: { orgId, relatedToType: "LEAD" },
      orderBy: { createdAt: "asc" },
    }),
    db.crmDeal.findMany({
      where: { orgId },
      select: { id: true, ownerId: true, stage: true, amount: true },
    }),
    db.crmWorkTimeLog.findMany({
      where: { orgId },
      include: {
        user: { select: { name: true } },
        lead: { select: { id: true, firstName: true, lastName: true, company: true } },
      },
      orderBy: { loggedAt: "desc" },
    }),
    db.user.findMany({
      where: { orgId, active: true },
      select: { id: true, name: true, email: true },
    }),
  ]);

  const responseTimesByLead: Record<string, number> = {};
  leads.forEach((lead) => {
    const leadEvents = timelineEvents.filter((e) => e.relatedToId === lead.id);
    const firstResponse = leadEvents.find((e) => e.eventType !== "LEAD_CREATED" && e.eventType !== "LEAD_IMPORT");
    if (firstResponse) {
      const diffMs = new Date(firstResponse.createdAt).getTime() - new Date(lead.createdAt).getTime();
      responseTimesByLead[lead.id] = diffMs / 3600000;
    }
  });

  const conversionTimesByLead: Record<string, number> = {};
  leads.forEach((lead) => {
    if (lead.isConverted && lead.convertedAt) {
      const diffMs = new Date(lead.convertedAt).getTime() - new Date(lead.createdAt).getTime();
      conversionTimesByLead[lead.id] = diffMs / 86400000;
    }
  });

  const userMetrics: Record<
    string,
    {
      name: string;
      leadsCount: number;
      responseTimes: number[];
      conversionTimes: number[];
      totalHoursLogged: number;
      wonDealsValue: number;
    }
  > = {};

  users.forEach((u) => {
    userMetrics[u.id] = {
      name: u.name,
      leadsCount: 0,
      responseTimes: [],
      conversionTimes: [],
      totalHoursLogged: 0,
      wonDealsValue: 0,
    };
  });

  leads.forEach((lead) => {
    const metrics = userMetrics[lead.ownerId];
    if (metrics) {
      metrics.leadsCount += 1;
      if (responseTimesByLead[lead.id] !== undefined) {
        metrics.responseTimes.push(responseTimesByLead[lead.id]);
      }
      if (conversionTimesByLead[lead.id] !== undefined) {
        metrics.conversionTimes.push(conversionTimesByLead[lead.id]);
      }
    }
  });

  workTimeLogs.forEach((log) => {
    const metrics = userMetrics[log.userId];
    if (metrics) {
      metrics.totalHoursLogged += log.durationHours;
    }
  });

  deals.forEach((deal) => {
    if (deal.stage === "WON") {
      const metrics = userMetrics[deal.ownerId];
      if (metrics) {
        metrics.wonDealsValue += deal.amount;
      }
    }
  });

  const allResponseTimes = Object.values(responseTimesByLead);
  const avgResponseTime =
    allResponseTimes.length > 0 ? allResponseTimes.reduce((s, x) => s + x, 0) / allResponseTimes.length : 0;

  const allConversionTimes = Object.values(conversionTimesByLead);
  const avgConversionTime =
    allConversionTimes.length > 0 ? allConversionTimes.reduce((s, x) => s + x, 0) / allConversionTimes.length : 0;

  const totalLoggedHours = workTimeLogs.reduce((sum, log) => sum + log.durationHours, 0);
  const totalWonDealsVal = deals.filter((d) => d.stage === "WON").reduce((sum, d) => sum + d.amount, 0);
  void totalWonDealsVal;
  const totalLeadsCount = leads.length;
  const convertedLeadsCount = leads.filter((l) => l.isConverted).length;
  const orgConversionRate = totalLeadsCount > 0 ? (convertedLeadsCount / totalLeadsCount) * 100 : 0;

  const activityLabels: Record<string, string> = {
    LEAD_PROCESSING: "Lead Processing",
    IN_CALL_ENQUIRY: "In-Call Enquiry",
    RATES_PREPARATION: "Rates Prep",
    QUOTE_DRAFTING: "Quote Drafting",
    SUBMITTED_FOR_APPROVAL: "Approval Prep",
    CLIENT_MEETING: "Client Meeting",
    FOLLOW_UP: "Follow-up",
    OTHER: "Other",
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-5 flex items-start justify-between">
          <div className="space-y-1.5">
            <span className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
              Avg. Response Time
            </span>
            <div className="text-2xl font-bold text-slate-900 dark:text-slate-100">
              {avgResponseTime === 0
                ? "N/A"
                : avgResponseTime < 1
                  ? `${Math.round(avgResponseTime * 60)}m`
                  : `${avgResponseTime.toFixed(1)}h`}
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Lead capture to initial salesperson activity</p>
          </div>
          <div className="p-2.5 bg-(--frappe-primary-soft) text-(--frappe-primary-strong) rounded-xl">
            <Clock size={18} />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-5 flex items-start justify-between">
          <div className="space-y-1.5">
            <span className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
              Avg. Conversion Time
            </span>
            <div className="text-2xl font-bold text-slate-900 dark:text-slate-100">
              {avgConversionTime === 0 ? "N/A" : `${avgConversionTime.toFixed(1)} days`}
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Lead capture to account qualification</p>
          </div>
          <div className="p-2.5 bg-(--frappe-primary-soft) text-(--frappe-primary-strong) rounded-xl">
            <TrendingUp size={18} />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-5 flex items-start justify-between">
          <div className="space-y-1.5">
            <span className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
              Team Logged Hours
            </span>
            <div className="text-2xl font-bold text-(--frappe-primary)">{totalLoggedHours.toFixed(1)} hrs</div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">Total work hours spent on client interactions</p>
          </div>
          <div className="p-2.5 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 rounded-xl">
            <Clock size={18} />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-5 flex items-start justify-between">
          <div className="space-y-1.5">
            <span className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
              Conversion Rate
            </span>
            <div className="text-2xl font-bold text-slate-900 dark:text-slate-100">{orgConversionRate.toFixed(1)}%</div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {convertedLeadsCount} converted / {totalLeadsCount} total leads
            </p>
          </div>
          <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 rounded-xl">
            <UserCheck size={18} />
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider">
            Sales Team Leaderboard & Performance
          </h3>
          <span className="text-xs text-slate-500 dark:text-slate-400">Individual efficiency metrics</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800">
                <th className="text-left px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Salesperson
                </th>
                <th className="text-center px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Leads Assigned
                </th>
                <th className="text-center px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Avg. Response Time
                </th>
                <th className="text-center px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Avg. Conversion Time
                </th>
                <th className="text-center px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Total Logged Time
                </th>
                <th className="text-right px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Won Value (INR)
                </th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(userMetrics)
                .filter(([, data]) => data.leadsCount > 0 || data.totalHoursLogged > 0)
                .map(([userId, data]) => {
                  const avgResp =
                    data.responseTimes.length > 0
                      ? data.responseTimes.reduce((s, x) => s + x, 0) / data.responseTimes.length
                      : 0;
                  const avgConv =
                    data.conversionTimes.length > 0
                      ? data.conversionTimes.reduce((s, x) => s + x, 0) / data.conversionTimes.length
                      : 0;

                  return (
                    <tr
                      key={userId}
                      className="border-b border-slate-100 dark:border-slate-800 last:border-0 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
                    >
                      <td className="px-4 py-3 font-semibold text-slate-900 dark:text-slate-100">{data.name}</td>
                      <td className="px-4 py-3 text-center text-slate-600 dark:text-slate-400">{data.leadsCount}</td>
                      <td className="px-4 py-3 text-center text-slate-600 dark:text-slate-400">
                        {avgResp === 0 ? "N/A" : avgResp < 1 ? `${Math.round(avgResp * 60)} mins` : `${avgResp.toFixed(1)} hrs`}
                      </td>
                      <td className="px-4 py-3 text-center text-slate-600 dark:text-slate-400">
                        {avgConv === 0 ? "N/A" : `${avgConv.toFixed(1)} days`}
                      </td>
                      <td className="px-4 py-3 text-center text-(--frappe-primary) font-bold">
                        {data.totalHoursLogged.toFixed(1)} hrs
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-slate-900 dark:text-slate-100">
                        {data.wonDealsValue === 0 ? "-" : `₹${data.wonDealsValue.toLocaleString("en-IN")}`}
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider">
              Recent Work Log Entries
            </h3>
            <span className="text-xs text-(--frappe-primary) font-semibold">{workTimeLogs.length} total entries</span>
          </div>

          {workTimeLogs.length === 0 ? (
            <div className="py-8 text-center text-slate-500 dark:text-slate-400 text-sm">No work hours logged yet.</div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-125 overflow-y-auto pr-1">
              {workTimeLogs.slice(0, 15).map((log) => (
                <div key={log.id} className="py-3.5 flex items-start justify-between gap-4">
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-slate-900 dark:text-slate-100 text-xs">{log.user.name}</span>
                      <span className="text-slate-300 dark:text-slate-600">•</span>
                      <span className="text-[10px] font-bold text-(--frappe-primary-strong) uppercase bg-(--frappe-primary-soft) px-2 py-0.5 rounded-full">
                        {activityLabels[log.activityType] || log.activityType}
                      </span>
                      <span className="text-slate-300 dark:text-slate-600">•</span>
                      <span className="text-slate-600 dark:text-slate-400 font-bold">
                        {log.durationHours} hr{log.durationHours === 1 ? "" : "s"}
                      </span>
                    </div>
                    {log.description ? (
                      <p className="text-slate-500 dark:text-slate-400 text-xs leading-normal">{log.description}</p>
                    ) : null}
                    {log.lead ? (
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        Linked Client:{" "}
                        <Link href={`/crm/leads/${log.lead.id}`} className="text-(--frappe-primary) hover:underline font-semibold">
                          {`${log.lead.firstName || ""} ${log.lead.lastName}`.trim()} ({log.lead.company})
                        </Link>
                      </div>
                    ) : null}
                  </div>
                  <span className="text-[11px] text-slate-400 dark:text-slate-500 shrink-0">
                    {new Date(log.loggedAt).toLocaleDateString("en-IN")}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider">
              Activity Distribution
            </h3>
            <span className="text-xs text-slate-500 dark:text-slate-400">Logged Hours</span>
          </div>

          <div className="space-y-3">
            {Object.entries(activityLabels).map(([key, label]) => {
              const hours = workTimeLogs.filter((l) => l.activityType === key).reduce((sum, l) => sum + l.durationHours, 0);
              const pct = totalLoggedHours > 0 ? (hours / totalLoggedHours) * 100 : 0;

              return (
                <div key={key} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-500 dark:text-slate-400 uppercase tracking-wide text-[10px] font-semibold">
                      {label}
                    </span>
                    <span className="text-slate-500 dark:text-slate-400">
                      {hours.toFixed(1)} hrs ({pct.toFixed(0)}%)
                    </span>
                  </div>
                  <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div style={{ width: `${pct}%` }} className="h-full rounded-full bg-(--frappe-primary) transition-all duration-300" />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
