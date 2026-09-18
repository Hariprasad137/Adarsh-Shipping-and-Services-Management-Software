import { redirect } from "next/navigation";
import Link from "next/link";
import { AlertTriangle, Briefcase, Mail, Phone, Plus, Users } from "lucide-react";
import { getSession } from "@/lib/auth";
import { requirePermission } from "@/lib/rbac";
import { listLeads } from "@/modules/crm/service";
import { LeadRegisterToolbar } from "@/modules/crm/components/leads/lead-register-toolbar";

interface SearchParams {
  search?: string;
  status?: string;
  tab?: string;
}

type LeadTabKey = "unopened" | "not_interested" | "unreachable";

function statusTone(status: string): "success" | "danger" | "info" | "warning" {
  if (status === "QUALIFIED") return "success";
  if (status === "LOST" || status === "NOT_INTERESTED") return "danger";
  if (status === "NEW") return "info";
  return "warning";
}

const TONE_CLASSES: Record<string, string> = {
  success: "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border-emerald-200/80 dark:border-emerald-800",
  danger: "bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border-rose-200/80 dark:border-rose-800",
  info: "bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-400 border-sky-200/80 dark:border-sky-800",
  warning: "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border-amber-200/80 dark:border-amber-800",
};

const TONE_DOT: Record<string, string> = {
  success: "bg-emerald-500",
  danger: "bg-rose-500",
  info: "bg-sky-500",
  warning: "bg-amber-500",
};

export default async function CrmLeadsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const session = await getSession();
  if (!session?.user) redirect("/login");

  const orgId = session.user.orgId;
  if (!orgId) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-10 flex flex-col items-center text-center">
        <AlertTriangle size={22} className="text-rose-500 mb-2" />
        <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">Configuration required</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Missing organisation context.
        </p>
      </div>
    );
  }

  try {
    await requirePermission(session.user.id, "crm.lead.read");
  } catch {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-10 flex flex-col items-center text-center">
        <AlertTriangle size={22} className="text-amber-500 mb-2" />
        <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">Access restricted</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          You do not have permission to view CRM leads.
        </p>
      </div>
    );
  }

  const awaitedParams = await searchParams;
  const search = awaitedParams.search || "";
  const status = awaitedParams.status || "";
  const tab = (awaitedParams.tab || "unopened") as LeadTabKey;

  const leads = await listLeads(orgId, { search, status });

  const now = new Date();
  const twoHoursAgo = new Date(now.getTime() - 2 * 60 * 60 * 1000);

  const unopenedLeads = leads.filter((lead) => {
    if (lead.status === "NOT_INTERESTED") return false;
    if (lead.status === "NOT_PICKED" || lead.status === "NOT_REACHABLE") {
      return new Date(lead.updatedAt) <= twoHoursAgo;
    }
    return true;
  });

  const notInterestedLeads = leads.filter((lead) => lead.status === "NOT_INTERESTED");

  const unreachableLeads = leads.filter((lead) => {
    if (lead.status === "NOT_PICKED" || lead.status === "NOT_REACHABLE") {
      return new Date(lead.updatedAt) > twoHoursAgo;
    }
    return false;
  });

  let displayedLeads = unopenedLeads;
  if (tab === "not_interested") {
    displayedLeads = notInterestedLeads;
  } else if (tab === "unreachable") {
    displayedLeads = unreachableLeads;
  }

  function formatTimer(updatedAt: Date): string {
    const diffMs = new Date(updatedAt).getTime() + 2 * 60 * 60 * 1000 - now.getTime();
    if (diffMs <= 0) return "Ready";
    const mins = Math.ceil(diffMs / (60 * 1000));
    if (mins >= 60) {
      const hrs = Math.floor(mins / 60);
      const remMins = mins % 60;
      return `${hrs}h ${remMins}m left`;
    }
    return `${mins}m left`;
  }

  const leadStatuses = [
    "NEW",
    "CONTACTED",
    "QUALIFIED",
    "LOST",
    "ATTEMPTED_TO_CONTACT",
    "NOT_INTERESTED",
    "NOT_PICKED",
    "NOT_REACHABLE",
  ];

  const emptyCopy =
    tab === "unopened"
      ? {
          title: "No active leads found",
          description:
            "Either refine your filters or create a fresh lead record to get started with validation.",
        }
      : tab === "not_interested"
        ? {
            title: "No uninterested leads found",
            description: "Leads marked as Not Interested will show up here.",
          }
        : {
            title: "No unreachable leads found",
            description:
              "Leads marked as Not Picked or Unreachable will appear here during their 2-hour cooldown window.",
          };

  return (
    <div className="space-y-4">
      <LeadRegisterToolbar
        displayedCount={displayedLeads.length}
        leadStatuses={leadStatuses}
        search={search}
        status={status}
        tab={tab}
        tabCounts={{
          unopened: unopenedLeads.length,
          not_interested: notInterestedLeads.length,
          unreachable: unreachableLeads.length,
        }}
        totalCount={leads.length}
      />

      {displayedLeads.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-10 flex flex-col items-center text-center">
          <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-2">
            <Users size={20} className="text-slate-400" />
          </div>
          <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">{emptyCopy.title}</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm">{emptyCopy.description}</p>
          {tab === "unopened" ? (
            <Link
              href="/crm/leads/new"
              className="mt-4 inline-flex items-center gap-1.5 py-2 px-3.5 bg-(--frappe-primary) hover:bg-(--frappe-primary-hover) text-white font-semibold text-sm rounded-xl shadow-sm transition-colors active:scale-[0.99]"
            >
              <Plus size={14} />
              <span>Create Lead</span>
            </Link>
          ) : null}
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800">
                <th className="text-left px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Lead Name
                </th>
                <th className="text-left px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Company
                </th>
                <th className="text-left px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Contact Info
                </th>
                <th className="text-left px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Source
                </th>
                <th className="text-left px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  {tab === "unreachable" ? "Timer Window" : "Lead Status"}
                </th>
                <th className="text-left px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Owner
                </th>
              </tr>
            </thead>
            <tbody>
              {displayedLeads.map((lead) => {
                const tone = statusTone(lead.status);
                return (
                  <tr
                    key={lead.id}
                    className="border-b border-slate-100 dark:border-slate-800 last:border-0 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
                  >
                    <td className="px-4 py-3">
                      <Link href={`/crm/leads/${lead.id}`} className="block">
                        <div className="font-semibold text-slate-900 dark:text-slate-100">
                          {lead.firstName ? `${lead.firstName} ` : ""}
                          {lead.lastName}
                        </div>
                        {lead.designation ? (
                          <div className="text-xs text-slate-500 dark:text-slate-400">{lead.designation}</div>
                        ) : null}
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
                        <Briefcase size={14} className="text-slate-400 shrink-0" />
                        <span>{lead.company}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="space-y-1">
                        {lead.email ? (
                          <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400">
                            <Mail size={13} className="text-slate-400 shrink-0" />
                            <span>{lead.email}</span>
                          </div>
                        ) : null}
                        {lead.phone ? (
                          <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400">
                            <Phone size={13} className="text-slate-400 shrink-0" />
                            <span>{lead.phone}</span>
                          </div>
                        ) : null}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                      {lead.source || "Cold Call"}
                    </td>
                    <td className="px-4 py-3">
                      {tab === "unreachable" ? (
                        <div className="flex flex-col gap-1">
                          <span
                            className={`inline-flex items-center gap-1.5 w-fit px-2.5 py-1 rounded-full text-[11px] font-semibold border ${TONE_CLASSES[tone]}`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full ${TONE_DOT[tone]}`} />
                            {lead.status.replace("_", " ")}
                          </span>
                          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                            {formatTimer(lead.updatedAt)}
                          </span>
                        </div>
                      ) : (
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${TONE_CLASSES[tone]}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${TONE_DOT[tone]}`} />
                          {lead.status.replace("_", " ")}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400">{lead.owner.name}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div className="px-4 py-3 border-t border-slate-100 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
            Showing {displayedLeads.length === 0 ? "0" : `1-${displayedLeads.length}`} of {displayedLeads.length} leads
          </div>
        </div>
      )}
    </div>
  );
}
