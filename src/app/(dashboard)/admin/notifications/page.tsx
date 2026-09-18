import { DropdownSelect } from "@/components/ui/dropdown-select";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { can } from "@/lib/rbac";
import { listAdminNotifications } from "@/modules/notifications/service";
import { redirect } from "next/navigation";
import { AdminNotificationsClient } from "./admin-notifications-client";

const inputClass =
  "w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-(--frappe-primary)/40";
const primaryButtonClass =
  "inline-flex items-center rounded-lg bg-(--frappe-primary) px-3.5 py-2 text-sm font-medium text-white shadow-sm hover:bg-(--frappe-primary-hover)";

export default async function AdminNotificationsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await getSession();
  if (!session) redirect("/login");
  const allowed = await can(session.user.id, "admin.org.manage");
  if (!allowed) redirect("/dashboard");

  const params = await searchParams;
  const [notifications, users] = await Promise.all([
    listAdminNotifications(session.user.orgId!, {
      userId: typeof params.userId === "string" ? params.userId : undefined,
      status: typeof params.status === "string" ? (params.status as "all" | "unread" | "read" | "acknowledged" | "dismissed") : "all",
      activity: typeof params.activity === "string" ? (params.activity as "all" | "active" | "expired" | "resent") : "all",
      link: typeof params.link === "string" ? (params.link as "all" | "yes" | "no") : "all",
      requiresAck: typeof params.requiresAck === "string" ? (params.requiresAck as "all" | "yes" | "no") : "all",
      kind: typeof params.kind === "string" ? params.kind : undefined,
      source: typeof params.source === "string" ? params.source : undefined,
      from: typeof params.from === "string" ? params.from : undefined,
      to: typeof params.to === "string" ? params.to : undefined,
    }),
    db.user.findMany({
      where: { orgId: session.user.orgId, active: true },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
  ]);

  const rows = notifications.map((notification) => ({
    id: notification.id,
    title: notification.title,
    kind: notification.kind,
    source: notification.source,
    user: notification.user,
    requiresAck: notification.requiresAck,
    readAt: notification.readAt?.toISOString() ?? null,
    acknowledgedAt: notification.acknowledgedAt?.toISOString() ?? null,
    dismissedAt: notification.dismissedAt?.toISOString() ?? null,
    resentCount: notification.resentCount,
    createdAt: notification.createdAt.toISOString(),
    activities: notification.activities.map((activity) => ({
      id: activity.id,
      event: activity.event,
      createdAt: activity.createdAt.toISOString(),
      actor: activity.actor ? { name: activity.actor.name, email: activity.actor.email } : null,
    })),
  }));

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <header>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Notification register</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Filter organisation notifications by recipient, lifecycle, source, acknowledgement, and date.
          </p>
        </header>
        <form className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <AdminNotificationFilters
            activity={typeof params.activity === "string" ? params.activity : "all"}
            link={typeof params.link === "string" ? params.link : "all"}
            requiresAck={typeof params.requiresAck === "string" ? params.requiresAck : "all"}
            source={typeof params.source === "string" ? params.source : ""}
            status={typeof params.status === "string" ? params.status : "all"}
            userId={typeof params.userId === "string" ? params.userId : ""}
            users={users}
          />
          <div className="flex gap-2">
            <input
              className={inputClass}
              name="kind"
              defaultValue={typeof params.kind === "string" ? params.kind : ""}
              placeholder="Notification kind"
            />
            <button type="submit" className={primaryButtonClass}>
              Filter
            </button>
          </div>
          <input
            className={inputClass}
            name="from"
            type="date"
            defaultValue={typeof params.from === "string" ? params.from : ""}
          />
          <input
            className={inputClass}
            name="to"
            type="date"
            defaultValue={typeof params.to === "string" ? params.to : ""}
          />
        </form>
      </section>

      <AdminNotificationsClient notifications={rows} />
    </div>
  );
}

function AdminNotificationFilters({
  activity,
  link,
  requiresAck,
  source,
  status,
  userId,
  users,
}: {
  activity: string;
  link: string;
  requiresAck: string;
  source: string;
  status: string;
  userId: string;
  users: { id: string; name: string }[];
}) {
  return (
    <>
      <DropdownSelect
        name="userId"
        defaultValue={userId}
        options={[
          { value: "", label: "All recipients" },
          ...users.map((user) => ({ value: user.id, label: user.name })),
        ]}
      />
      <DropdownSelect
        name="status"
        defaultValue={status}
        options={[
          { value: "all", label: "All statuses" },
          { value: "unread", label: "Unread" },
          { value: "read", label: "Read" },
          { value: "acknowledged", label: "Acknowledged" },
          { value: "dismissed", label: "Dismissed" },
        ]}
      />
      <DropdownSelect
        name="activity"
        defaultValue={activity}
        options={[
          { value: "all", label: "All activity states" },
          { value: "active", label: "Active" },
          { value: "expired", label: "Expired" },
          { value: "resent", label: "Resent" },
        ]}
      />
      <DropdownSelect
        name="requiresAck"
        defaultValue={requiresAck}
        options={[
          { value: "all", label: "Ack required or not" },
          { value: "yes", label: "Ack required" },
          { value: "no", label: "No ack required" },
        ]}
      />
      <DropdownSelect
        name="source"
        defaultValue={source}
        options={[
          { value: "", label: "All sources" },
          { value: "AMS", label: "AMS" },
          { value: "Attendance", label: "Attendance" },
          { value: "HRMS", label: "HRMS" },
          { value: "Admin", label: "Admin" },
          { value: "System", label: "System" },
        ]}
      />
      <DropdownSelect
        name="link"
        defaultValue={link}
        options={[
          { value: "all", label: "Link or no link" },
          { value: "yes", label: "Has link" },
          { value: "no", label: "No link" },
        ]}
      />
    </>
  );
}
