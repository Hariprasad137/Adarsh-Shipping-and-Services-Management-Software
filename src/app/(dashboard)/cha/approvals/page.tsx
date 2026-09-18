import { getSession } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  CheckSquare,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import {
  listManagerChecklistApprovals,
  listManagerJobDeletionRequests,
} from "@/modules/cha/service";

function QueueBadge({
  count,
  emptyLabel,
  activeLabel,
}: {
  count: number;
  emptyLabel: string;
  activeLabel: string;
}) {
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${
        count > 0
          ? "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400"
          : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
      }`}
    >
      {count > 0 ? `${count} ${activeLabel}` : emptyLabel}
    </span>
  );
}

const cardClass =
  "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs";

export default async function ChaApprovalsPage() {
  const session = await getSession();
  if (!session?.user) redirect("/login");

  const orgId = session.user.orgId;
  if (!orgId) redirect("/setup");

  const [approvals, canDeleteApprove] = await Promise.all([
    listManagerChecklistApprovals(session.user.id, orgId),
    can(session.user.id, "cha.job.delete.approve"),
  ]);

  if (approvals.length === 0 && !canDeleteApprove) {
    redirect("/cha");
  }

  const deletionRequests = canDeleteApprove
    ? await listManagerJobDeletionRequests(session.user.id, orgId)
    : [];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className={`${cardClass} p-4`}>
          <div className="flex items-center gap-2 mb-1 text-(--frappe-primary-strong)">
            <CheckSquare size={16} />
            <span className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">Checklist audits</span>
          </div>
          <p className="text-2xl font-bold text-slate-800 dark:text-slate-100">{approvals.length}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Assigned checklist submissions awaiting your review.</p>
        </div>
        <div className={`${cardClass} p-4`}>
          <div className="flex items-center gap-2 mb-1 text-(--frappe-primary-strong)">
            <Trash2 size={16} />
            <span className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">Deletion requests</span>
          </div>
          <p className="text-2xl font-bold text-slate-800 dark:text-slate-100">{deletionRequests.length}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Destructive job removal requests requiring direct manager approval.</p>
        </div>
        <div className={`${cardClass} p-4`}>
          <div className="flex items-center gap-2 mb-1 text-(--frappe-primary-strong)">
            <ShieldCheck size={16} />
            <span className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">Approval scope</span>
          </div>
          <p className="text-2xl font-bold text-slate-800 dark:text-slate-100">{canDeleteApprove ? "Full" : "Checklist"}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {canDeleteApprove
              ? "You can approve checklist audits and CHA job deletion reviews."
              : "Your queue is limited to checklist audit sign-off."}
          </p>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <div className={`${cardClass} overflow-hidden`}>
          <div className="border-b border-slate-200/90 dark:border-slate-800 px-5 py-4 flex items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">Pending Approvals</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Checklist audits routed to you for review, verification, and approval.</p>
            </div>
            <QueueBadge count={approvals.length} emptyLabel="Queue clear" activeLabel="awaiting review" />
          </div>

          {approvals.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">No checklist approvals are waiting</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">When a job checklist audit is submitted to your approval queue, it will appear here with the linked job and reviewer context.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-200/90 dark:border-slate-800">
                    <th className="px-5 py-3">Job Number</th>
                    <th className="px-5 py-3">Job Scope / Title</th>
                    <th className="px-5 py-3">Customer Account</th>
                    <th className="px-5 py-3">Uploaded By</th>
                    <th className="px-5 py-3">Date Submitted</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {approvals.map((app) => {
                    const job = app.checklistImport.job;
                    return (
                      <tr key={app.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="px-5 py-3 font-semibold text-(--frappe-primary)">
                          {job.jobNumber}
                        </td>
                        <td className="px-5 py-3 max-w-xs truncate font-medium text-slate-800 dark:text-slate-100">
                          {job.title}
                        </td>
                        <td className="px-5 py-3 text-slate-500 dark:text-slate-400">{job.customer.name}</td>
                        <td className="px-5 py-3 text-slate-500 dark:text-slate-400">
                          {app.checklistImport.uploadedBy?.name || "System"}
                        </td>
                        <td className="px-5 py-3 text-slate-500 dark:text-slate-400">
                          {new Date(app.checklistImport.uploadedAt).toLocaleDateString(
                            "en-IN",
                            {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                            },
                          )}
                        </td>
                        <td className="px-5 py-3 text-right">
                          <ButtonLink
                            href={`/cha/jobs/${job.id}`}
                            size="sm"
                            className="inline-flex items-center gap-1"
                          >
                            Audit & Review <ArrowRight size={12} />
                          </ButtonLink>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className={`${cardClass} overflow-hidden`}>
          <div className="border-b border-slate-200/90 dark:border-slate-800 px-5 py-4 flex items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">Job Deletion Requests</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">High-risk CHA deletion approvals assigned to you as the controlling manager.</p>
            </div>
            <QueueBadge count={deletionRequests.length} emptyLabel="No requests" activeLabel="pending deletion reviews" />
          </div>

          {deletionRequests.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">No job deletion requests are waiting</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">If a destructive CHA job deletion request is routed to you, it will appear here with the requester, customer, and job reference.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-200/90 dark:border-slate-800">
                    <th className="px-5 py-3">Job Number</th>
                    <th className="px-5 py-3">Customer</th>
                    <th className="px-5 py-3">Requested By</th>
                    <th className="px-5 py-3">Requested At</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {deletionRequests.map((request) => (
                    <tr key={request.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="px-5 py-3 font-semibold text-rose-600 dark:text-rose-400">
                        {request.jobNumberSnapshot}
                      </td>
                      <td className="px-5 py-3 text-slate-500 dark:text-slate-400">{request.job.customer.name}</td>
                      <td className="px-5 py-3 text-slate-500 dark:text-slate-400">{request.requestedBy.name}</td>
                      <td className="px-5 py-3 text-slate-500 dark:text-slate-400">
                        {new Date(request.requestedAt).toLocaleString("en-IN")}
                      </td>
                      <td className="px-5 py-3">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400">
                          {request.status.replaceAll("_", " ")}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-right">
                        <ButtonLink
                          href={`/cha/jobs/${request.jobId}`}
                          size="sm"
                          variant="outline"
                          className="inline-flex items-center gap-1"
                        >
                          Review Request <ArrowRight size={12} />
                        </ButtonLink>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
