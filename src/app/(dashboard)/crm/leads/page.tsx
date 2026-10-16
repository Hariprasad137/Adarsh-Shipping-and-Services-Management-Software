import { redirect } from "next/navigation";
import { AlertTriangle } from "lucide-react";
import { getSession } from "@/lib/auth";
import { requirePermission } from "@/lib/rbac";
import { listLeads } from "@/modules/crm/service";
import { LeadRegisterToolbar } from "@/modules/crm/components/leads/lead-register-toolbar";
import { LeadsTable } from "./leads-table";

interface SearchParams {
  search?: string;
  status?: string;
  tab?: string;
}

type LeadTabKey = "unopened" | "not_interested" | "unreachable";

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

      <LeadsTable leads={displayedLeads} tab={tab} emptyCopy={emptyCopy} />
    </div>
  );
}
