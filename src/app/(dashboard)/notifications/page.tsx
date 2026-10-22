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

  return <NotificationsClient notifications={rows} />;
}
