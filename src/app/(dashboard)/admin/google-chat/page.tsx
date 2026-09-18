"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle,
  Link2,
  MessageSquare,
  RefreshCw,
  Send,
  Users,
  Wifi,
  WifiOff,
} from "lucide-react";
import { AdminBadge, AdminButton, AdminEmptyTableRow, AdminErrorState, AdminLoadingState, AdminPanel, AdminPanelHeader, AdminTable } from "@/modules/admin/components/admin-workspace";

function AdminMetricTile({
  icon,
  label,
  value,
  detail,
}: {
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
  detail: string;
}) {
  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm">
      <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
        <span className="text-(--frappe-primary)">{icon}</span>
        {label}
      </div>
      <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-slate-100">{value}</p>
      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{detail}</p>
    </div>
  );
}

function AdminEmptyState({
  icon,
  eyebrow,
  title,
  description,
}: {
  icon: React.ReactNode;
  eyebrow: string;
  title: string;
  description: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center">
      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 [&_svg]:size-5">
        {icon}
      </span>
      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">{eyebrow}</span>
      <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">{title}</h3>
      <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm">{description}</p>
    </div>
  );
}

type LinkedUser = {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  designation?: string;
  googleEmail?: string;
  googleDisplayName?: string;
  linkedAt: string;
  lastUsedAt?: string;
  linkStatus: string;
};

type SpaceRecord = {
  id: string;
  spaceResourceName: string;
  displayName?: string;
  spaceType: string;
  linkedRecordLabel?: string;
  linkStatus: string;
  botMember: boolean;
};

type DeliveryStat = { status: string; count: number };

type Delivery = {
  id: string;
  status: string;
  eventKind?: string;
  createdAt: string;
};

type AdminData = {
  linkedUsers: LinkedUser[];
  spaces: SpaceRecord[];
  recentDeliveries: Delivery[];
  pendingDeliveries: number;
  deliveryStats: DeliveryStat[];
  totalLinkedUsers: number;
  totalSpaces: number;
};

type Tab = "users" | "spaces" | "deliveries";

function statusVariant(status: string) {
  if (["sent", "active", "connected"].includes(status)) {
    return "success" as const;
  }
  if (["queued", "processing", "failed_retryable"].includes(status)) {
    return "warning" as const;
  }
  if (["failed_permanent", "failed", "revoked"].includes(status)) {
    return "danger" as const;
  }
  return "neutral" as const;
}

export default function GoogleChatAdminPage() {
  const [data, setData] = useState<AdminData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>("users");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/google-chat/admin");
      if (!response.ok) throw new Error(await response.text());
      setData(await response.json());
    } catch (loadError) {
      setError(
        loadError instanceof Error ? loadError.message : "Failed to load",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const isConnected = (data?.totalLinkedUsers ?? 0) > 0;
  const tabs: Array<{ key: Tab; label: string; count: number }> = [
    {
      key: "users",
      label: "Linked users",
      count: data?.totalLinkedUsers ?? 0,
    },
    { key: "spaces", label: "Spaces", count: data?.totalSpaces ?? 0 },
    {
      key: "deliveries",
      label: "Deliveries",
      count: data?.pendingDeliveries ?? 0,
    },
  ];

  return (
    <>
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" aria-label="Google Chat summary">
        <AdminMetricTile
          icon={isConnected ? <Wifi aria-hidden="true" /> : <WifiOff aria-hidden="true" />}
          label="Connection"
          value={isConnected ? "Active" : "Not linked"}
          detail="Google Chat app state"
        />
        <AdminMetricTile
          icon={<Users aria-hidden="true" />}
          label="Linked users"
          value={data?.totalLinkedUsers ?? 0}
          detail="Connected employee accounts"
        />
        <AdminMetricTile
          icon={<MessageSquare aria-hidden="true" />}
          label="Spaces"
          value={data?.totalSpaces ?? 0}
          detail="Linked Google Chat spaces"
        />
        <AdminMetricTile
          icon={<Send aria-hidden="true" />}
          label="Pending"
          value={data?.pendingDeliveries ?? 0}
          detail="Queued deliveries"
        />
      </section>

      {!loading && data?.totalLinkedUsers === 0 ? (
        <div role="alert" className="flex items-start gap-2.5 rounded-lg border border-blue-200 dark:border-blue-900 bg-blue-50 dark:bg-blue-950 px-4 py-3 text-sm text-blue-700 dark:text-blue-400">
          <AlertCircle aria-hidden="true" className="size-4 shrink-0 mt-0.5" />
          <div>
            <strong>Connect the first user from Google Chat.</strong>
            <p>
              Open Monolith AI Assistant, send a direct message, and follow the
              account-link prompt. The configured webhook endpoint is{" "}
              <code>
                {process.env.NEXT_PUBLIC_WEBHOOK_URL ??
                  "/api/google-chat/webhook"}
              </code>
              .
            </p>
          </div>
        </div>
      ) : null}

      <header className="flex items-start gap-3">
        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-(--frappe-primary-soft) text-[11px] font-bold text-(--frappe-primary-strong)">
          01
        </span>
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            Integration register
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Inspect linked identities, spaces, and recent delivery outcomes without changing Google Chat workflow state.
          </p>
        </div>
      </header>

      <AdminPanel>
        <AdminPanelHeader
          eyebrow="Integration data"
          title={tabs.find((tab) => tab.key === activeTab)?.label ?? "Register"}
          actions={
            <AdminButton onClick={load} disabled={loading} size="compact">
              <RefreshCw
                className={loading ? "mnx-state-spinner" : undefined}
                aria-hidden="true"
              />
              Refresh
            </AdminButton>
          }
        />
        <div className="mnx-admin-tabs" role="tablist" aria-label="Google Chat data">
          {tabs.map((tab) => (
            <AdminButton
              key={tab.key}
              role="tab"
              aria-selected={activeTab === tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={activeTab === tab.key ? "is-selected" : undefined}
            >
              {tab.label}
              <AdminBadge>{tab.count}</AdminBadge>
            </AdminButton>
          ))}
        </div>

        {error ? (
          <AdminErrorState description={error} onRetry={load} />
        ) : loading ? (
          <AdminLoadingState description="Loading Google Chat integration data." />
        ) : activeTab === "users" ? (
          <UsersTable users={data?.linkedUsers ?? []} />
        ) : activeTab === "spaces" ? (
          <SpacesTable spaces={data?.spaces ?? []} />
        ) : (
          <DeliveriesTable
            deliveries={data?.recentDeliveries ?? []}
            stats={data?.deliveryStats ?? []}
          />
        )}
      </AdminPanel>
    </>
  );
}

function UsersTable({ users }: { users: LinkedUser[] }) {
  if (users.length === 0) {
    return (
      <AdminEmptyState
        eyebrow="Google Chat"
        title="No linked users"
        description="Connect a Monolith account from Google Chat to populate this register."
        icon={<Users aria-hidden="true" />}
      />
    );
  }

  return (
    <AdminTable>
      <thead>
        <tr>
          <th>Employee</th>
          <th>Google account</th>
          <th>Linked</th>
          <th>Last active</th>
          <th>Status</th>
        </tr>
      </thead>
      <tbody>
        {users.map((user) => (
          <tr key={user.id}>
            <td>
              <strong>{user.userName}</strong>
              <small>{user.designation ?? user.userEmail}</small>
            </td>
            <td>
              <strong>{user.googleDisplayName ?? "—"}</strong>
              <small>{user.googleEmail ?? "—"}</small>
            </td>
            <td>{new Date(user.linkedAt).toLocaleDateString("en-IN")}</td>
            <td>
              {user.lastUsedAt
                ? new Date(user.lastUsedAt).toLocaleDateString("en-IN")
                : "Never"}
            </td>
            <td>
              <AdminBadge variant={statusVariant(user.linkStatus)}>
                {user.linkStatus}
              </AdminBadge>
            </td>
          </tr>
        ))}
      </tbody>
    </AdminTable>
  );
}

function SpacesTable({ spaces }: { spaces: SpaceRecord[] }) {
  if (spaces.length === 0) {
    return (
      <AdminEmptyState
        eyebrow="Google Chat"
        title="No linked spaces"
        description="Add the bot to a Google Chat space to populate this register."
        icon={<MessageSquare aria-hidden="true" />}
      />
    );
  }

  return (
    <AdminTable>
      <thead>
        <tr>
          <th>Space</th>
          <th>Type</th>
          <th>Linked record</th>
          <th>Bot member</th>
          <th>Status</th>
        </tr>
      </thead>
      <tbody>
        {spaces.map((space) => (
          <tr key={space.id}>
            <td>
              <strong>{space.displayName ?? "Unnamed space"}</strong>
              <small>{space.spaceResourceName}</small>
            </td>
            <td>{space.spaceType}</td>
            <td>
              {space.linkedRecordLabel ? (
                <span>
                  <Link2 aria-hidden="true" /> {space.linkedRecordLabel}
                </span>
              ) : (
                "—"
              )}
            </td>
            <td>
              {space.botMember ? (
                <CheckCircle aria-label="Bot is a member" />
              ) : (
                <AlertCircle aria-label="Bot is not a member" />
              )}
            </td>
            <td>
              <AdminBadge variant={statusVariant(space.linkStatus)}>
                {space.linkStatus}
              </AdminBadge>
            </td>
          </tr>
        ))}
      </tbody>
    </AdminTable>
  );
}

function DeliveriesTable({
  deliveries,
  stats,
}: {
  deliveries: Delivery[];
  stats: DeliveryStat[];
}) {
  return (
    <>
      {stats.length > 0 ? (
        <div className="mnx-admin-delivery-stats">
          {stats.map((stat) => (
            <div key={stat.status}>
              <small>{stat.status.replaceAll("_", " ")}</small>
              <strong>{stat.count}</strong>
            </div>
          ))}
        </div>
      ) : null}
      <AdminTable>
        <thead>
          <tr>
            <th>Event kind</th>
            <th>Status</th>
            <th>Created</th>
          </tr>
        </thead>
        <tbody>
          {deliveries.length === 0 ? (
            <AdminEmptyTableRow colSpan={3}>
              No deliveries yet
            </AdminEmptyTableRow>
          ) : (
            deliveries.map((delivery) => (
              <tr key={delivery.id}>
                <td>{delivery.eventKind ?? "—"}</td>
                <td>
                  <AdminBadge variant={statusVariant(delivery.status)}>
                    {delivery.status}
                  </AdminBadge>
                </td>
                <td>
                  {new Date(delivery.createdAt).toLocaleString("en-IN")}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </AdminTable>
    </>
  );
}
