import Link from "next/link";
import { ArrowRight, Bell, CheckSquare, Clock } from "lucide-react";
import {
  CustomerPortalPanel,
  CustomerPortalPage,
  CustomerPortalPageHeader,
  CustomerPortalSectionHeading,
} from "@/components/monolith";
import { WorkspaceEmptyState } from "@/components/feedback/workspace-states";
import { requirePortalSession } from "@/modules/customer-portal/auth";
import { getCustomerPortalApprovalQueue } from "@/modules/customer-portal/shipments";
import { listPortalNotifications } from "@/modules/customer-portal/service";
import { PortalMarkAllReadButton } from "@/modules/customer-portal/components/client-actions";

export default async function CustomerPortalNotificationsPage() {
  const session = await requirePortalSession();
  const [notifications, pendingApprovals] = await Promise.all([
    listPortalNotifications(session.portalUserId),
    getCustomerPortalApprovalQueue(session),
  ]);
  const unreadCount = notifications.filter(
    (notification) => !notification.readAt,
  ).length;
  const notificationRows = [
    ...pendingApprovals.map((approval) => ({
      id: `approval-${approval.id}`,
      kind: "CHECKLIST_APPROVAL_REQUIRED",
      title: `Checklist approval required for ${approval.jobNumber}`,
      body: `${approval.checklistLabel}${approval.fileName ? ` (${approval.fileName})` : ""} is waiting for your approval or rejection.`,
      link: approval.href,
      createdAt: new Date(approval.visibleAt),
      readAt: null,
      isActionable: true,
    })),
    ...notifications.map((notification) => ({
      id: notification.id,
      kind: notification.kind,
      title: notification.title,
      body: notification.body,
      link: notification.link,
      createdAt: notification.createdAt,
      readAt: notification.readAt,
      isActionable: false,
    })),
  ].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

  return (
    <CustomerPortalPage>
      <CustomerPortalPageHeader
        eyebrow="Customer portal"
        title="Notifications"
        description="Shipment updates, document requests, and checklist approvals that need your attention."
        icon={<Bell size={22} />}
        actions={unreadCount > 0 ? <PortalMarkAllReadButton /> : undefined}
      />

      <CustomerPortalSectionHeading
        index="01"
        title="Activity feed"
        description="Portal alerts, checklist approvals, and customer-facing workflow notices in one queue."
      />

      {notificationRows.length === 0 ? (
        <CustomerPortalPanel>
          <WorkspaceEmptyState
            title="No notifications"
            description="There are no customer portal notifications for this account right now."
          />
        </CustomerPortalPanel>
      ) : (
        <div className="space-y-3">
          {notificationRows.map((notification) => (
            <CustomerPortalPanel
              key={notification.id}
              className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between"
            >
              <div className="flex min-w-0 gap-3">
                <span className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 border border-indigo-100 dark:border-indigo-900 bg-indigo-50/60 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                  {notification.isActionable ? (
                    <CheckSquare size={18} />
                  ) : (
                    <Bell size={18} />
                  )}
                </span>
                <div className="min-w-0 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {notification.title}
                    </h3>
                    <span
                      className={
                        notification.isActionable
                          ? "inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold border bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-900"
                          : notification.readAt
                            ? "inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold border bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-transparent"
                            : "inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold border bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 border-indigo-200 dark:border-indigo-900"
                      }
                    >
                      {notification.isActionable
                        ? "Action Required"
                        : notification.readAt
                          ? "Read"
                          : "Unread"}
                    </span>
                  </div>
                  {notification.body ? (
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      {notification.body}
                    </p>
                  ) : null}
                  <p className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <Clock size={14} />
                    <span>{formatDateTime(notification.createdAt)}</span>
                  </p>
                </div>
              </div>
              {notification.link ? (
                <Link
                  href={notification.link}
                  className={
                    notification.isActionable
                      ? "shrink-0 inline-flex items-center gap-1.5 py-1.5 px-3 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-lg transition-all"
                      : "shrink-0 inline-flex items-center gap-1.5 py-1.5 px-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-xs rounded-lg transition-all"
                  }
                >
                  <span>{notification.isActionable ? "Review" : "Open"}</span>
                  <ArrowRight size={14} />
                </Link>
              ) : null}
            </CustomerPortalPanel>
          ))}
        </div>
      )}
    </CustomerPortalPage>
  );
}

function formatDateTime(value: Date) {
  return value.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
