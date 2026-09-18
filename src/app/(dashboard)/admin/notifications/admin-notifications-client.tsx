"use client";

import { useRouter } from "next/navigation";
import { useNotifications } from "@/modules/notifications/components/notification-provider";

type AdminNotificationRow = {
  id: string;
  title: string;
  kind: string;
  source: string | null;
  user: { id: string; name: string; email: string };
  requiresAck: boolean;
  readAt: string | null;
  acknowledgedAt: string | null;
  dismissedAt: string | null;
  resentCount: number;
  createdAt: string;
  activities: Array<{
    id: string;
    event: string;
    createdAt: string;
    actor: { name: string; email: string } | null;
  }>;
};

const secondaryButtonClass =
  "inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800";

export function AdminNotificationsClient({
  notifications,
}: {
  notifications: AdminNotificationRow[];
}) {
  const router = useRouter();
  const { success, error } = useNotifications();

  return (
    <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
            {[
              "Notification",
              "Recipient",
              "State",
              "Created",
              "History",
              "Actions",
            ].map((header) => (
              <th key={header} className="px-4 py-3">{header}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
          {notifications.length === 0 ? (
            <tr>
              <td colSpan={6} className="px-4 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                No notifications matched the current filters.
              </td>
            </tr>
          ) : (
            notifications.map((notification) => (
              <tr key={notification.id}>
                <td className="px-4 py-3 align-top">
                  <strong className="block text-slate-900 dark:text-slate-100">{notification.title}</strong>
                  <small className="block text-xs text-slate-500 dark:text-slate-400">
                    {notification.kind} · {notification.source ?? "System"}
                  </small>
                </td>
                <td className="px-4 py-3 align-top">
                  <strong className="block text-slate-900 dark:text-slate-100">{notification.user.name}</strong>
                  <small className="block text-xs text-slate-500 dark:text-slate-400">{notification.user.email}</small>
                </td>
                <td className="px-4 py-3 align-top">
                  <small className="block text-xs text-slate-500 dark:text-slate-400">
                    Read: {notification.readAt ? "Yes" : "No"}
                    <br />
                    Acknowledged:{" "}
                    {notification.acknowledgedAt ? "Yes" : "No"}
                    <br />
                    Dismissed: {notification.dismissedAt ? "Yes" : "No"}
                    <br />
                    Resent: {notification.resentCount}
                  </small>
                </td>
                <td className="px-4 py-3 align-top text-slate-500 dark:text-slate-400">
                  {new Date(notification.createdAt).toLocaleString("en-IN")}
                </td>
                <td className="px-4 py-3 align-top">
                  <div className="flex flex-col gap-1">
                    {notification.activities.slice(0, 6).map((activity) => (
                      <small key={activity.id} className="text-xs text-slate-500 dark:text-slate-400">
                        {activity.event} · {activity.actor?.name ?? "System"} ·{" "}
                        {new Date(activity.createdAt).toLocaleString("en-IN")}
                      </small>
                    ))}
                  </div>
                </td>
                <td className="px-4 py-3 align-top">
                  <button
                    type="button"
                    className={secondaryButtonClass}
                    onClick={async () => {
                      const response = await fetch(
                        `/api/admin/notifications/${notification.id}/resend`,
                        { method: "POST" },
                      );
                      if (!response.ok) {
                        error("Unable to resend notification");
                        return;
                      }
                      success("Notification resent");
                      router.refresh();
                    }}
                  >
                    Resend
                  </button>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </section>
  );
}
