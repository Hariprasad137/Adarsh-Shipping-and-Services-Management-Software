"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bell,
  CheckCheck,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Download,
  ExternalLink,
  Eye,
  Info,
  SlidersHorizontal,
  Trash2,
  TriangleAlert,
  X,
} from "lucide-react";
import { useNotifications } from "@/modules/notifications/components/notification-provider";

type NotificationRow = {
  id: string;
  kind: string;
  title: string;
  body: string | null;
  link: string | null;
  source: string | null;
  requiresAck: boolean;
  createdAt: string;
  readAt: string | null;
  acknowledgedAt: string | null;
  dismissedAt: string | null;
  labels: {
    open: string;
    acknowledge: string;
  };
};

type StatusFilter = "ALL" | "UNREAD" | "READ" | "ACKNOWLEDGED" | "DISMISSED";
type AckFilter = "ALL" | "YES" | "NO";

const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: "ALL", label: "All" },
  { value: "UNREAD", label: "Unread" },
  { value: "READ", label: "Read" },
  { value: "ACKNOWLEDGED", label: "Acknowledged" },
  { value: "DISMISSED", label: "Dismissed" },
];

function matchesStatus(notification: NotificationRow, status: StatusFilter) {
  switch (status) {
    case "UNREAD":
      return !notification.readAt;
    case "READ":
      return !!notification.readAt && !notification.acknowledgedAt && !notification.dismissedAt;
    case "ACKNOWLEDGED":
      return !!notification.acknowledgedAt && !notification.dismissedAt;
    case "DISMISSED":
      return !!notification.dismissedAt;
    default:
      return true;
  }
}

function getNotificationIcon(notification: NotificationRow) {
  if (notification.dismissedAt) return Trash2;
  if (notification.acknowledgedAt) return CheckCircle2;
  if (notification.requiresAck) return TriangleAlert;
  if (!notification.readAt) return Bell;
  return Info;
}

function getNotificationStatus(notification: NotificationRow): {
  label: string;
  classes: string;
  dot: string;
} {
  if (notification.dismissedAt) {
    return {
      label: "Dismissed",
      classes:
        "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700",
      dot: "bg-slate-400",
    };
  }
  if (notification.acknowledgedAt) {
    return {
      label: "Acknowledged",
      classes:
        "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800",
      dot: "bg-emerald-500",
    };
  }
  if (notification.requiresAck && !notification.readAt) {
    return {
      label: "Action required",
      classes:
        "bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800",
      dot: "bg-amber-500",
    };
  }
  if (notification.readAt) {
    return {
      label: "Read",
      classes:
        "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700",
      dot: "bg-slate-400",
    };
  }
  return {
    label: "Unread",
    classes:
      "bg-(--frappe-primary-soft) text-(--frappe-primary-strong) border-(--frappe-primary-soft-border)",
    dot: "bg-(--frappe-primary)",
  };
}

function getIconTone(notification: NotificationRow) {
  if (notification.dismissedAt) {
    return "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700";
  }
  if (notification.acknowledgedAt) {
    return "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border-emerald-100 dark:border-emerald-900";
  }
  if (notification.requiresAck && !notification.readAt) {
    return "bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border-amber-100 dark:border-amber-900";
  }
  return "bg-(--frappe-primary-soft) text-(--frappe-primary) border-(--frappe-primary-soft-border)";
}

function csvCell(value: string) {
  return `"${value.replace(/"/g, '""')}"`;
}

function exportNotificationsAsCsv(rows: NotificationRow[]) {
  const header = [
    "Title",
    "Kind",
    "Source",
    "Status",
    "Requires ack",
    "Created at",
    "Read at",
    "Acknowledged at",
    "Dismissed at",
  ];
  const body = rows.map((row) => [
    row.title,
    row.kind,
    row.source ?? "",
    getNotificationStatus(row).label,
    row.requiresAck ? "Yes" : "No",
    row.createdAt,
    row.readAt ?? "",
    row.acknowledgedAt ?? "",
    row.dismissedAt ?? "",
  ]);
  const csv = [header, ...body]
    .map((row) => row.map((cell) => csvCell(String(cell))).join(","))
    .join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `notifications-export-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function NotificationsClient({
  notifications,
}: {
  notifications: NotificationRow[];
}) {
  const router = useRouter();
  const { success, error } = useNotifications();

  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [ackFilter, setAckFilter] = useState<AckFilter>("ALL");
  const [kind, setKind] = useState("");
  const [source, setSource] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const filtered = useMemo(() => {
    return notifications.filter((notification) => {
      if (!matchesStatus(notification, statusFilter)) return false;
      if (ackFilter === "YES" && !notification.requiresAck) return false;
      if (ackFilter === "NO" && notification.requiresAck) return false;
      if (kind.trim() && !notification.kind.toLowerCase().includes(kind.trim().toLowerCase())) {
        return false;
      }
      if (
        source.trim()
        && !(notification.source ?? "").toLowerCase().includes(source.trim().toLowerCase())
      ) {
        return false;
      }
      if (from && new Date(notification.createdAt).getTime() < new Date(from).getTime()) {
        return false;
      }
      if (to && new Date(notification.createdAt).getTime() > new Date(to).getTime() + 86_400_000) {
        return false;
      }
      if (searchQuery.trim()) {
        const query = searchQuery.trim().toLowerCase();
        const haystack = [notification.title, notification.body, notification.source, notification.kind]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });
  }, [notifications, statusFilter, ackFilter, kind, source, from, to, searchQuery]);

  useEffect(() => {
    setPage(1);
  }, [statusFilter, ackFilter, kind, source, from, to, searchQuery, rowsPerPage]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / rowsPerPage));
  const currentPage = Math.min(page, totalPages);
  const paginated = useMemo(
    () => filtered.slice((currentPage - 1) * rowsPerPage, currentPage * rowsPerPage),
    [filtered, currentPage, rowsPerPage],
  );

  const counts = useMemo(
    () => ({
      ALL: notifications.length,
      UNREAD: notifications.filter((n) => matchesStatus(n, "UNREAD")).length,
      READ: notifications.filter((n) => matchesStatus(n, "READ")).length,
      ACKNOWLEDGED: notifications.filter((n) => matchesStatus(n, "ACKNOWLEDGED")).length,
      DISMISSED: notifications.filter((n) => matchesStatus(n, "DISMISSED")).length,
    }),
    [notifications],
  );

  const hasAdvancedFiltersApplied = Boolean(
    ackFilter !== "ALL" || kind.trim() || source.trim() || from || to,
  );

  function clearFilters() {
    setStatusFilter("ALL");
    setAckFilter("ALL");
    setKind("");
    setSource("");
    setFrom("");
    setTo("");
    setSearchQuery("");
  }

  async function run(url: string, message: string) {
    const res = await fetch(url, { method: "POST" });
    if (!res.ok) {
      error("Action failed", "Please try again.");
      return;
    }
    success(message);
    router.refresh();
  }

  async function openNotification(notification: NotificationRow) {
    const res = await fetch(`/api/notifications/${notification.id}/open`, {
      method: "POST",
    });
    const data = (await res.json()) as { link?: string | null };
    if (!res.ok || !data.link) {
      error("Unable to open notification");
      return;
    }
    router.push(data.link);
    router.refresh();
  }

  return (
    <div className="space-y-6">
      {/* Filter panel */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Filter notification history
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Use quick views, search, or advanced fields to narrow your notification stream.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => exportNotificationsAsCsv(filtered)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 shadow-xs transition-all"
            >
              <Download size={14} className="text-slate-500" aria-hidden="true" />
              Export log
            </button>
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 shadow-xs transition-all"
            >
              <X size={14} className="text-slate-400" aria-hidden="true" />
              Clear filters
            </button>
          </div>
        </div>

        {/* Quick-view status chips */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] text-slate-400 dark:text-slate-500 font-medium mr-1">
            Quick views:
          </span>
          {STATUS_OPTIONS.map((option) => {
            const isActive = statusFilter === option.value;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => setStatusFilter(option.value)}
                className={`px-2.5 py-1 text-xs rounded-full font-medium border transition-colors ${
                  isActive
                    ? "bg-(--frappe-primary-soft) text-(--frappe-primary-strong) border-(--frappe-primary-soft-border)"
                    : "bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700"
                }`}
              >
                {option.label} ({counts[option.value]})
              </button>
            );
          })}
        </div>

        {/* Search */}
        <div className="relative">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-slate-400">
            <Bell size={14} aria-hidden="true" />
          </span>
          <input
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Search titles, notes, source, or kind..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 hover:bg-white dark:hover:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-(--frappe-primary-soft-border) focus:border-(--frappe-primary) transition-colors"
          />
        </div>

        {/* Advanced filters disclosure */}
        <div className="border-t border-slate-100 dark:border-slate-800 pt-3">
          <button
            type="button"
            onClick={() => setShowAdvanced((current) => !current)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-(--frappe-primary-strong) transition-colors"
          >
            <SlidersHorizontal size={13} aria-hidden="true" />
            Advanced filters
            {hasAdvancedFiltersApplied ? (
              <span className="w-1.5 h-1.5 rounded-full bg-(--frappe-primary)" />
            ) : null}
            <ChevronDown
              size={13}
              className={`transition-transform ${showAdvanced ? "rotate-180" : ""}`}
              aria-hidden="true"
            />
          </button>

          {showAdvanced ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mt-3">
              <div className="space-y-1.5">
                <label className="block text-[10px] font-bold tracking-wider uppercase text-slate-500 dark:text-slate-400">
                  Acknowledgement
                </label>
                <select
                  value={ackFilter}
                  onChange={(event) => setAckFilter(event.target.value as AckFilter)}
                  className="w-full text-xs bg-slate-50 dark:bg-slate-800 hover:bg-white dark:hover:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg py-2 px-3 text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-(--frappe-primary-soft-border) focus:border-(--frappe-primary) transition-colors"
                >
                  <option value="ALL">Required or not</option>
                  <option value="YES">Required</option>
                  <option value="NO">Not required</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="block text-[10px] font-bold tracking-wider uppercase text-slate-500 dark:text-slate-400">
                  Kind
                </label>
                <input
                  value={kind}
                  onChange={(event) => setKind(event.target.value)}
                  placeholder="e.g. TODO_REMINDER"
                  className="w-full py-2 px-3 text-xs bg-slate-50 dark:bg-slate-800 hover:bg-white dark:hover:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-(--frappe-primary-soft-border) focus:border-(--frappe-primary) transition-colors"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-[10px] font-bold tracking-wider uppercase text-slate-500 dark:text-slate-400">
                  Source
                </label>
                <input
                  value={source}
                  onChange={(event) => setSource(event.target.value)}
                  placeholder="e.g. HRMS"
                  className="w-full py-2 px-3 text-xs bg-slate-50 dark:bg-slate-800 hover:bg-white dark:hover:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-(--frappe-primary-soft-border) focus:border-(--frappe-primary) transition-colors"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-[10px] font-bold tracking-wider uppercase text-slate-500 dark:text-slate-400">
                  Date range
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="date"
                    value={from}
                    onChange={(event) => setFrom(event.target.value)}
                    className="w-full py-2 px-2 text-xs bg-slate-50 dark:bg-slate-800 hover:bg-white dark:hover:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-(--frappe-primary-soft-border) focus:border-(--frappe-primary) transition-colors"
                  />
                  <span className="text-slate-400 text-xs">–</span>
                  <input
                    type="date"
                    value={to}
                    onChange={(event) => setTo(event.target.value)}
                    className="w-full py-2 px-2 text-xs bg-slate-50 dark:bg-slate-800 hover:bg-white dark:hover:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-(--frappe-primary-soft-border) focus:border-(--frappe-primary) transition-colors"
                  />
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </section>

      {/* Stream */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div>
            <span className="text-xs uppercase tracking-wider font-semibold text-slate-400 dark:text-slate-500">
              Notification stream
            </span>
            <p className="text-base font-bold text-slate-900 dark:text-slate-100 leading-tight">
              {filtered.length} result{filtered.length === 1 ? "" : "s"}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Only notifications delivered to your account appear here.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => run("/api/notifications/read-all", "Marked all as read")}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors shadow-xs"
            >
              <CheckCheck size={14} aria-hidden="true" />
              Mark all read
            </button>
            <button
              type="button"
              onClick={() =>
                run("/api/notifications/dismiss-all", "Dismissed all notifications")}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-rose-600 dark:text-rose-400 bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-900 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors shadow-xs"
            >
              <Trash2 size={14} aria-hidden="true" />
              Dismiss all
            </button>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-center">
            <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-2">
              <CheckCircle2 size={20} className="text-emerald-500" />
            </div>
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              No notifications found
            </p>
            <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
              You’re all caught up for the selected filters.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {paginated.map((notification) => {
              const Icon = getNotificationIcon(notification);
              const status = getNotificationStatus(notification);

              return (
                <div
                  key={notification.id}
                  className="border border-slate-200/90 dark:border-slate-800 rounded-xl p-4 hover:bg-(--frappe-primary-soft) hover:border-(--frappe-primary-soft-border) hover:shadow-[inset_4px_0_0_var(--frappe-primary)] transition-all duration-200"
                >
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="flex items-start gap-3.5">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 border mt-0.5 ${getIconTone(notification)}`}
                      >
                        <Icon size={17} strokeWidth={1.8} aria-hidden="true" />
                      </div>
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold border ${status.classes}`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${status.dot}`} />
                            {status.label}
                          </span>
                          {notification.source ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
                              {notification.source}
                            </span>
                          ) : null}
                        </div>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 tracking-tight">
                          {notification.title}
                        </h3>
                        {notification.body ? (
                          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                            {notification.body}
                          </p>
                        ) : null}
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-400 dark:text-slate-500 pt-1 font-mono">
                          <span className="flex items-center gap-1">
                            <Clock3 size={12} aria-hidden="true" />
                            {new Date(notification.createdAt).toLocaleString("en-IN")}
                          </span>
                          <span>{notification.kind.replaceAll("_", " ")}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 self-end lg:self-center flex-shrink-0">
                      {!notification.readAt ? (
                        <button
                          type="button"
                          onClick={() =>
                            run(`/api/notifications/${notification.id}/read`, "Marked as read")}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors shadow-xs"
                        >
                          <Eye size={14} className="text-slate-500" aria-hidden="true" />
                          Read
                        </button>
                      ) : null}
                      {notification.requiresAck && !notification.acknowledgedAt ? (
                        <button
                          type="button"
                          onClick={() =>
                            run(
                              `/api/notifications/${notification.id}/ack`,
                              "Notification acknowledged",
                            )}
                          className="inline-flex items-center gap-1 px-3.5 py-1.5 text-xs font-semibold text-white bg-(--frappe-primary) rounded-lg hover:bg-(--frappe-primary-hover) transition-colors shadow-xs"
                        >
                          <CheckCheck size={14} aria-hidden="true" />
                          {notification.labels.acknowledge}
                        </button>
                      ) : null}
                      {notification.link ? (
                        <button
                          type="button"
                          onClick={() => openNotification(notification)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors shadow-xs"
                        >
                          <ExternalLink size={14} className="text-slate-500" aria-hidden="true" />
                          {notification.labels.open}
                        </button>
                      ) : null}
                      {!notification.dismissedAt ? (
                        <button
                          type="button"
                          aria-label="Dismiss notification"
                          onClick={() =>
                            run(
                              `/api/notifications/${notification.id}/dismiss`,
                              "Notification dismissed",
                            )}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-transparent hover:border-rose-200 dark:hover:border-rose-900 rounded-lg transition-colors"
                        >
                          <Trash2 size={16} aria-hidden="true" />
                        </button>
                      ) : null}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        {filtered.length > 0 ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400 font-medium">
              <span>
                Showing{" "}
                <strong className="text-slate-900 dark:text-slate-100 font-semibold">
                  {(currentPage - 1) * rowsPerPage + 1}
                  –{Math.min(currentPage * rowsPerPage, filtered.length)}
                </strong>{" "}
                of{" "}
                <strong className="text-slate-900 dark:text-slate-100 font-semibold">
                  {filtered.length}
                </strong>{" "}
                notifications
              </span>
              <span className="text-slate-300 dark:text-slate-700">|</span>
              <div className="flex items-center gap-2">
                <span>Rows per page:</span>
                <select
                  value={rowsPerPage}
                  onChange={(event) => setRowsPerPage(Number(event.target.value))}
                  className="text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded px-2 py-1 text-slate-700 dark:text-slate-300 font-medium"
                >
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                </select>
              </div>
            </div>
            <nav aria-label="Pagination" className="flex items-center gap-1">
              <button
                type="button"
                disabled={currentPage === 1}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 disabled:text-slate-300 dark:disabled:text-slate-600 disabled:cursor-not-allowed text-xs font-medium inline-flex items-center gap-1"
              >
                <ChevronLeft size={14} aria-hidden="true" />
                Previous
              </button>
              {Array.from({ length: totalPages }, (_, index) => index + 1)
                .filter(
                  (pageNumber) =>
                    pageNumber === 1
                    || pageNumber === totalPages
                    || Math.abs(pageNumber - currentPage) <= 1,
                )
                .reduce<number[]>((acc, pageNumber) => {
                  if (acc.length > 0 && pageNumber - acc[acc.length - 1] > 1) acc.push(-1);
                  acc.push(pageNumber);
                  return acc;
                }, [])
                .map((pageNumber, index) =>
                  pageNumber === -1 ? (
                    <span key={`gap-${index}`} className="px-1 text-slate-400 dark:text-slate-600 text-xs">
                      …
                    </span>
                  ) : (
                    <button
                      key={pageNumber}
                      type="button"
                      onClick={() => setPage(pageNumber)}
                      className={`w-8 h-8 rounded-lg text-xs font-medium flex items-center justify-center transition-colors ${
                        pageNumber === currentPage
                          ? "bg-(--frappe-primary) text-white font-semibold"
                          : "hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300"
                      }`}
                    >
                      {pageNumber}
                    </button>
                  ),
                )}
              <button
                type="button"
                disabled={currentPage === totalPages}
                onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 disabled:text-slate-300 dark:disabled:text-slate-600 disabled:cursor-not-allowed text-xs font-medium inline-flex items-center gap-1"
              >
                Next
                <ChevronRight size={14} aria-hidden="true" />
              </button>
            </nav>
          </div>
        ) : null}
      </section>
    </div>
  );
}
