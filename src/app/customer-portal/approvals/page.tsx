import Link from "next/link";
import { requirePortalSession } from "@/modules/customer-portal/auth";
import { getCustomerPortalApprovalQueue } from "@/modules/customer-portal/shipments";
import {
  CustomerPortalPanel,
  CustomerPortalPage,
  CustomerPortalPageHeader,
  CustomerPortalSectionHeading,
} from "@/components/monolith";
import { WorkspaceEmptyState } from "@/components/feedback/workspace-states";
import { CheckSquare, ArrowRight } from "lucide-react";

export default async function CustomerPortalApprovalsPage() {
  const session = await requirePortalSession();
  const pendingApprovals = await getCustomerPortalApprovalQueue(session);

  return (
    <CustomerPortalPage>
      <CustomerPortalPageHeader
        eyebrow="Customer decisions"
        title="Actionable Approvals"
        description="Review and approve draft customs checklists before filing submissions are sent to customs house agents."
        icon={<CheckSquare size={22} />}
      />

      <CustomerPortalSectionHeading
        index="01"
        title="Approval queue"
        description="Checklist confirmations assigned to this customer contact."
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {pendingApprovals.length === 0 ? (
          <CustomerPortalPanel className="md:col-span-2">
            <WorkspaceEmptyState
              title="No pending approvals"
              description="You are all caught up. Draft checklists awaiting your confirmation will appear here."
            />
          </CustomerPortalPanel>
        ) : (
          pendingApprovals.map((approval) => (
            <CustomerPortalPanel
              key={approval.id}
              className="flex flex-col justify-between border-amber-200/80 dark:border-amber-900 border-l-[3.5px] border-l-amber-500 bg-amber-50/40 dark:bg-amber-500/10"
            >
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-[11px] font-bold tracking-widest text-slate-500 dark:text-slate-400 uppercase">
                    {approval.jobNumber}
                  </span>
                  <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold border bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-900">
                    Checklist Pending
                  </span>
                </div>

                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {approval.customerRef ||
                    approval.jobTitle ||
                    approval.checklistLabel}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                  Stage: {approval.stageLabel} · Updated:{" "}
                  {formatDate(approval.updatedAt)}
                </p>
                {approval.fileName ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {approval.fileName}
                  </p>
                ) : null}
              </div>

              <div className="border-t border-slate-100 dark:border-slate-800 mt-4 pt-4 flex justify-end">
                <Link
                  href={approval.href}
                  className="inline-flex items-center gap-2 text-[11px] font-semibold px-3 py-1.5 rounded-full border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-indigo-300 dark:hover:border-indigo-600 hover:text-indigo-700 dark:hover:text-indigo-400 transition-colors"
                >
                  <span>Review And Approve</span>
                  <ArrowRight size={14} />
                </Link>
              </div>
            </CustomerPortalPanel>
          ))
        )}
      </div>
    </CustomerPortalPage>
  );
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}
