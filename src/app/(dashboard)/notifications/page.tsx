import { Bell } from "lucide-react";
import { getSession } from "@/lib/auth";
import { getNotificationPolicy } from "@/modules/notifications/policy";
import { listUserNotifications } from "@/modules/notifications/service";
import { redirect } from "next/navigation";
import { NotificationsClient } from "./notifications-client";

export const metadata = {
  title: "Notifications | Adarsh Shipping",
};

export default async function NotificationsPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const notifications = await listUserNotifications(session.user.id, {});

  const rows = notifications.map((notification) => {
    const policy = getNotificationPolicy(notification.kind);
    return {
      id: notification.id,
      kind: notification.kind,
      title: notification.title,
      body: notification.body,
      link: notification.link,
      source: notification.source,
      requiresAck: notification.requiresAck,
      createdAt: notification.createdAt.toISOString(),
      readAt: notification.readAt?.toISOString() ?? null,
      acknowledgedAt: notification.acknowledgedAt?.toISOString() ?? null,
      dismissedAt: notification.dismissedAt?.toISOString() ?? null,
      labels: {
        open: policy.labels?.open ?? "Open",
        acknowledge: policy.labels?.acknowledge ?? "Acknowledge",
      },
    };
  });

  return (
    <div className="space-y-6">
      {/* Page header */}
      <section className="space-y-1">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-(--frappe-primary-soft) text-(--frappe-primary) flex items-center justify-center border border-(--frappe-primary-soft-border)">
            <Bell size={16} aria-hidden="true" />
          </div>
          <span className="text-[11px] font-bold tracking-wider uppercase text-(--frappe-primary-strong) font-mono">
            Personal inbox
          </span>
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Notifications
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xl">
          Review updates, reminders, and acknowledgements.
        </p>
      </section>

      <NotificationsClient notifications={rows} />
    </div>
  );
}
