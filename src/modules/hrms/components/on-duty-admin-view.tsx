"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock3,
  Coins,
  FileSearch,
  MapPinned,
  Plus,
  RefreshCw,
  Route,
  ShieldAlert,
  Wallet,
  Waypoints,
  X,
} from "lucide-react";
import Link from "next/link";
import { toast } from "@/modules/notifications/client";
import { WorkspaceDialogLayer } from "@/components/layout/workspace-dialog";

type PersonSummary = {
  id: string;
  name: string;
  email: string;
  designation?: string | null;
};

type TrackingPoint = {
  latitude: number;
  longitude: number;
  timestamp: string;
};

type TrackingSession = {
  id: string;
  locationPoints: TrackingPoint[];
};

type OnDutyRequestRow = {
  id: string;
  fromDate: string;
  toDate: string;
  startTime?: string | null;
  endTime?: string | null;
  reason: string;
  purpose?: string | null;
  clientReference?: string | null;
  visitLocation?: string | null;
  visitAddress?: string | null;
  status: string;
  startedAt?: string | null;
  completedAt?: string | null;
  totalDistanceKm?: number | null;
  createdAt: string;
  approvedAt?: string | null;
  user: PersonSummary;
  trackingSessions: TrackingSession[];
};

type TrackingAlertRow = {
  id: string;
  alertType: string;
  message: string;
  createdAt: string;
  lastKnownLat?: number | null;
  lastKnownLng?: number | null;
  user: PersonSummary;
};

type ReimbursementClaimRow = {
  id: string;
  amount: number;
  ratePerKm: number;
  distanceKm: number;
  status: string;
  createdAt: string;
  approvedAt?: string | null;
  paidAt?: string | null;
  rejectedReason?: string | null;
  user: PersonSummary;
  onDutyRequest: {
    id: string;
    fromDate: string;
    toDate: string;
    purpose?: string | null;
    reason: string;
    totalDistanceKm?: number | null;
    status: string;
  };
};

type OnDutyDashboardData = {
  summary: {
    directReports: number;
    totalRequests: number;
    pendingApprovals: number;
    approvedAwaitingStart: number;
    activeTrips: number;
    openAlerts: number;
    claimsInFlight: number;
    settlementExposure: number;
    completedThisMonth: number;
    averageDistanceKm: number;
  };
  requestUsers: PersonSummary[];
  pendingApprovals: OnDutyRequestRow[];
  activeTrips: OnDutyRequestRow[];
  recentRequests: OnDutyRequestRow[];
  trackingAlerts: TrackingAlertRow[];
  reimbursementClaims: ReimbursementClaimRow[];
};

type RouteReviewData = OnDutyRequestRow & {
  routeSummary?: Array<{ lat: number; lng: number; time: string }>;
  trackingSessions: Array<{
    id: string;
    locationPoints: Array<{
      latitude: number;
      longitude: number;
      timestamp: string;
    }>;
  }>;
};

type HistoryStatusFilter =
  | "all"
  | "PENDING"
  | "APPROVED"
  | "ACTIVE"
  | "COMPLETED"
  | "REJECTED"
  | "CANCELLED";

type CreateRequestForm = {
  userId: string;
  fromDate: string;
  toDate: string;
  startTime: string;
  endTime: string;
  purpose: string;
  reason: string;
  clientReference: string;
  visitLocation: string;
  visitAddress: string;
  remarks: string;
};

type BadgeTone = "success" | "danger" | "warning" | "accent" | "neutral";

const HIGH_RISK_ALERTS = new Set([
  "MOCK_DETECTED",
  "APP_KILLED",
  "PERMISSION_DENIED",
]);

const cardClass =
  "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs";

const selectClass =
  "h-9 w-full min-w-0 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 outline-none focus:border-(--frappe-primary) focus:ring-2 focus:ring-(--frappe-primary-soft)";

const inputClass =
  "h-9 w-full min-w-0 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 outline-none focus:border-(--frappe-primary) focus:ring-2 focus:ring-(--frappe-primary-soft)";

const textareaClass =
  "w-full resize-y rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 outline-none focus:border-(--frappe-primary) focus:ring-2 focus:ring-(--frappe-primary-soft)";

const primaryButtonClass =
  "inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-gradient-to-r from-indigo-600 via-indigo-700 to-indigo-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm shadow-indigo-600/25 transition-all hover:from-indigo-700 hover:to-indigo-800 active:scale-[0.99] disabled:pointer-events-none disabled:opacity-60";

const outlineButtonClass =
  "inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 transition-all hover:bg-slate-50 dark:hover:bg-slate-800 disabled:pointer-events-none disabled:opacity-60";

const destructiveButtonClass =
  "inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-gradient-to-r from-rose-600 via-rose-700 to-rose-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm shadow-rose-600/25 transition-all hover:from-rose-700 hover:to-rose-800 active:scale-[0.99] disabled:pointer-events-none disabled:opacity-60";

const BADGE_TONE_CLASS: Record<BadgeTone, string> = {
  success:
    "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-400 dark:border-emerald-800",
  danger:
    "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/30 dark:text-rose-400 dark:border-rose-800",
  warning:
    "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/30 dark:text-amber-400 dark:border-amber-800",
  accent:
    "bg-(--frappe-primary-soft) text-(--frappe-primary-strong) border-(--frappe-primary-soft-border)",
  neutral:
    "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
};

function Section({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <div className={`p-5 ${cardClass} ${className}`}>{children}</div>;
}

function SectionHeader({
  eyebrow,
  title,
  actions,
}: {
  eyebrow: string;
  title: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div>
        <span className="text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">
          {eyebrow}
        </span>
        <h3 className="mt-0.5 text-sm font-bold text-slate-800 dark:text-slate-100">
          {title}
        </h3>
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

function FieldWrap({
  label,
  htmlFor,
  required,
  children,
}: {
  label: string;
  htmlFor?: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label
      htmlFor={htmlFor}
      className="flex min-w-0 flex-col gap-1 text-xs font-bold text-slate-500 dark:text-slate-400"
    >
      <span>
        {label}
        {required ? <span aria-hidden="true"> *</span> : null}
      </span>
      {children}
    </label>
  );
}

function Badge({ tone, children }: { tone: BadgeTone; children: React.ReactNode }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[10px] font-bold whitespace-nowrap ${BADGE_TONE_CLASS[tone]}`}
    >
      {children}
    </span>
  );
}

function Alert({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2 rounded-xl border border-amber-300/60 bg-amber-50 dark:bg-amber-950/20 p-3 text-xs font-semibold text-amber-800 dark:text-amber-300">
      <AlertTriangle className="mt-0.5 size-4 shrink-0" />
      {children}
    </div>
  );
}

function MetricTile({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className={`flex items-center gap-3 p-4 ${cardClass}`}>
      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-(--frappe-primary-soft) text-(--frappe-primary)">
        {icon}
      </span>
      <div>
        <span className="block text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">
          {label}
        </span>
        <span className="block text-lg font-bold text-slate-800 dark:text-slate-100">
          {value}
        </span>
      </div>
    </div>
  );
}

function Person({ name, secondary }: { name: string; secondary?: string | null }) {
  return (
    <div>
      <strong className="block text-xs font-bold text-slate-800 dark:text-slate-100">
        {name}
      </strong>
      {secondary ? (
        <span className="block text-[10.5px] font-medium text-slate-500 dark:text-slate-400">
          {secondary}
        </span>
      ) : null}
    </div>
  );
}

function EmptyState({ icon, message }: { icon: React.ReactNode; message: string }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 p-8 text-center">
      <span className="flex size-9 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500">
        {icon}
      </span>
      <strong className="text-xs font-bold text-slate-500 dark:text-slate-400">
        {message}
      </strong>
    </div>
  );
}

function getTodayInputValue() {
  return new Date().toISOString().slice(0, 10);
}

function formatDate(value?: string | null) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}

function formatDateTime(value?: string | null) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

function formatDateRange(request: Pick<OnDutyRequestRow, "fromDate" | "toDate" | "startTime" | "endTime">) {
  const sameDay =
    new Date(request.fromDate).toDateString() ===
    new Date(request.toDate).toDateString();

  const dateLabel = sameDay
    ? formatDate(request.fromDate)
    : `${formatDate(request.fromDate)} to ${formatDate(request.toDate)}`;
  const timeParts = [request.startTime, request.endTime].filter(Boolean);

  return timeParts.length > 0 ? `${dateLabel} • ${timeParts.join(" - ")}` : dateLabel;
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);
}

function formatDistance(value?: number | null) {
  if (value == null || value <= 0) return "No route distance yet";
  return `${value.toFixed(1)} km tracked`;
}

function formatCoordinates(lat?: number | null, lng?: number | null) {
  if (lat == null || lng == null) return "No coordinate recorded";
  return `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
}

function getMinutesSince(value?: string | null) {
  if (!value) return null;
  const ageMs = Date.now() - new Date(value).getTime();
  return Math.max(0, Math.round(ageMs / 60000));
}

function formatMinutesSince(value?: string | null) {
  const minutes = getMinutesSince(value);
  if (minutes == null) return "No heartbeat";
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return remainder === 0 ? `${hours} hr ago` : `${hours} hr ${remainder} min ago`;
}

function getRequestBadgeVariant(status: string): BadgeTone {
  switch (status) {
    case "PENDING":
      return "warning";
    case "APPROVED":
      return "accent";
    case "ACTIVE":
      return "success";
    case "COMPLETED":
      return "success";
    case "REJECTED":
      return "danger";
    default:
      return "neutral";
  }
}

function getClaimBadgeVariant(status: string): BadgeTone {
  switch (status) {
    case "PENDING":
      return "warning";
    case "APPROVED":
      return "accent";
    case "PAID":
      return "success";
    case "REJECTED":
      return "danger";
    default:
      return "neutral";
  }
}

function getHeartbeatVariant(lastPoint?: TrackingPoint): BadgeTone {
  const minutes = getMinutesSince(lastPoint?.timestamp);
  if (minutes == null) return "neutral";
  if (minutes <= 15) return "success";
  if (minutes <= 30) return "warning";
  return "danger";
}

export function OnDutyAdminView() {
  const [data, setData] = useState<OnDutyDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submittingAction, setSubmittingAction] = useState<string | null>(null);
  const [rejectModalRequest, setRejectModalRequest] = useState<OnDutyRequestRow | null>(
    null,
  );
  const [rejectReason, setRejectReason] = useState("");
  const [historyQuery, setHistoryQuery] = useState("");
  const [historyStatus, setHistoryStatus] =
    useState<HistoryStatusFilter>("all");
  const [routeRequestId, setRouteRequestId] = useState<string | null>(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const [routeReview, setRouteReview] = useState<RouteReviewData | null>(null);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [creatingRequest, setCreatingRequest] = useState(false);
  const [createForm, setCreateForm] = useState<CreateRequestForm>({
    userId: "",
    fromDate: getTodayInputValue(),
    toDate: getTodayInputValue(),
    startTime: "",
    endTime: "",
    purpose: "",
    reason: "",
    clientReference: "",
    visitLocation: "",
    visitAddress: "",
    remarks: "",
  });

  const fetchData = useCallback(async () => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const response = await fetch("/api/hrms/on-duty");
      const json = await response.json();
      if (!response.ok || !json.ok) {
        throw new Error(json.error || "Failed to load on-duty administration data");
      }
      setData(json.data);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Failed to load on-duty administration data";
      setErrorMessage(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timeout = window.setTimeout(fetchData, 0);
    return () => window.clearTimeout(timeout);
  }, [fetchData]);

  const handleAction = async (
    requestId: string,
    action: "approve" | "reject",
    reason?: string,
  ) => {
    setSubmittingAction(`${action}:${requestId}`);
    try {
      const response = await fetch("/api/hrms/on-duty", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, requestId, reason }),
      });
      const json = await response.json();
      if (!response.ok || !json.ok) {
        throw new Error(json.error || "Action failed");
      }

      toast.success(
        action === "approve"
          ? "On-duty request approved."
          : "On-duty request rejected.",
      );
      setRejectModalRequest(null);
      setRejectReason("");
      await fetchData();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Action failed");
    } finally {
      setSubmittingAction(null);
    }
  };

  const openRouteReview = async (requestId: string) => {
    setRouteRequestId(requestId);
    setRouteReview(null);
    setRouteLoading(true);
    try {
      const response = await fetch(
        `/api/hrms/on-duty?type=route&requestId=${encodeURIComponent(requestId)}`,
      );
      const json = await response.json();
      if (!response.ok || !json.ok) {
        throw new Error(json.error || "Failed to load route audit");
      }
      setRouteReview(json.data);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to load route audit",
      );
      setRouteRequestId(null);
    } finally {
      setRouteLoading(false);
    }
  };

  const openCreateRequest = () => {
    setCreateForm((current) => ({
      ...current,
      userId: data?.requestUsers[0]?.id ?? "",
    }));
    setCreateModalOpen(true);
  };

  const updateCreateForm = (field: keyof CreateRequestForm, value: string) => {
    setCreateForm((current) => ({ ...current, [field]: value }));
  };

  const submitCreateRequest = async () => {
    if (!createForm.fromDate || !createForm.toDate || !createForm.reason.trim()) {
      toast.error("From date, to date, and reason are required.");
      return;
    }

    setCreatingRequest(true);
    try {
      const response = await fetch("/api/hrms/on-duty", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create",
          ...createForm,
          purpose: createForm.purpose.trim() || undefined,
          reason: createForm.reason.trim(),
          clientReference: createForm.clientReference.trim() || undefined,
          visitLocation: createForm.visitLocation.trim() || undefined,
          visitAddress: createForm.visitAddress.trim() || undefined,
          remarks: createForm.remarks.trim() || undefined,
        }),
      });
      const json = await response.json();
      if (!response.ok || !json.ok) {
        throw new Error(json.error || "Failed to create on-duty request");
      }

      toast.success("On-duty request submitted.");
      setCreateModalOpen(false);
      setCreateForm({
        userId: data?.requestUsers[0]?.id ?? "",
        fromDate: getTodayInputValue(),
        toDate: getTodayInputValue(),
        startTime: "",
        endTime: "",
        purpose: "",
        reason: "",
        clientReference: "",
        visitLocation: "",
        visitAddress: "",
        remarks: "",
      });
      await fetchData();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to create on-duty request",
      );
    } finally {
      setCreatingRequest(false);
    }
  };

  if (loading && !data) {
    return (
      <div className={`flex flex-col items-center gap-2 p-12 text-center ${cardClass}`}>
        <RefreshCw className="size-5 animate-spin text-(--frappe-primary)" />
        <strong className="text-sm font-bold text-slate-700 dark:text-slate-200">
          Loading on-duty administration
        </strong>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Loading approvals, field trips, reimbursement exposure, and route evidence.
        </p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className={`flex flex-col items-center gap-3 p-12 text-center ${cardClass}`}>
        <AlertTriangle className="size-5 text-rose-500" />
        <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
          {errorMessage || "On-duty administration is unavailable right now."}
        </p>
        <button type="button" onClick={fetchData} className={outlineButtonClass}>
          Retry
        </button>
      </div>
    );
  }

  const historySearch = historyQuery.trim().toLowerCase();
  const filteredHistory = data.recentRequests.filter((request) => {
    const matchesStatus =
      historyStatus === "all" || request.status === historyStatus;
    const matchesSearch =
      historySearch.length === 0 ||
      request.user.name.toLowerCase().includes(historySearch) ||
      (request.user.designation ?? "").toLowerCase().includes(historySearch) ||
      (request.purpose ?? "").toLowerCase().includes(historySearch) ||
      request.reason.toLowerCase().includes(historySearch) ||
      (request.visitLocation ?? "").toLowerCase().includes(historySearch);

    return matchesStatus && matchesSearch;
  });

  const activeTripsWithFreshness = data.activeTrips.map((trip) => {
    const lastPoint = trip.trackingSessions[0]?.locationPoints[0];
    return {
      ...trip,
      lastPoint,
      heartbeatLabel: formatMinutesSince(lastPoint?.timestamp),
    };
  });

  const controlFrames = [
    {
      icon: <CheckCircle2 aria-hidden="true" className="size-4" />,
      title: "Request intake",
      detail: "Employee raises on-duty with purpose, visit window, and destination.",
      badge: `${data.summary.pendingApprovals} pending`,
      tone: "warning" as const,
    },
    {
      icon: <MapPinned aria-hidden="true" className="size-4" />,
      title: "Field visit link",
      detail: "Attach the attendance request to client-site or field-work context.",
      badge: `${data.summary.approvedAwaitingStart} ready`,
      tone: data.summary.approvedAwaitingStart > 0 ? "accent" as const : "neutral" as const,
    },
    {
      icon: <Route aria-hidden="true" className="size-4" />,
      title: "Live route control",
      detail: "Monitor active trips through heartbeat, waypoint, and route review.",
      badge: `${data.summary.activeTrips} live`,
      tone: data.summary.activeTrips > 0 ? "success" as const : "neutral" as const,
    },
    {
      icon: <ShieldAlert aria-hidden="true" className="size-4" />,
      title: "Policy exceptions",
      detail: "Flag missing GPS, stale movement, and permission breaks before closure.",
      badge: `${data.summary.openAlerts} alerts`,
      tone: data.summary.openAlerts > 0 ? "danger" as const : "success" as const,
    },
    {
      icon: <Wallet aria-hidden="true" className="size-4" />,
      title: "Claim closure",
      detail: "Keep distance-backed reimbursement attached to completed field work.",
      badge: `${data.summary.claimsInFlight} claims`,
      tone: data.summary.claimsInFlight > 0 ? "warning" as const : "success" as const,
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricTile
          icon={<CheckCircle2 className="size-4" aria-hidden="true" />}
          label="Pending approvals"
          value={data.summary.pendingApprovals}
        />
        <MetricTile
          icon={<Route className="size-4" aria-hidden="true" />}
          label="Live field trips"
          value={data.summary.activeTrips}
        />
        <MetricTile
          icon={<Wallet className="size-4" aria-hidden="true" />}
          label="Claims in flight"
          value={data.summary.claimsInFlight}
        />
        <MetricTile
          icon={<Waypoints className="size-4" aria-hidden="true" />}
          label="Completed this month"
          value={data.summary.completedThisMonth}
        />
      </div>

      {data.summary.pendingApprovals > 0 || data.summary.openAlerts > 0 ? (
        <Alert>
          {`${data.summary.pendingApprovals} approval${data.summary.pendingApprovals === 1 ? "" : "s"} and ${data.summary.openAlerts} exception${data.summary.openAlerts === 1 ? "" : "s"} need review.`}
        </Alert>
      ) : null}

      <div className={`flex flex-wrap items-center justify-between gap-3 p-5 ${cardClass}`}>
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">
            01
          </span>
          <h2 className="mt-0.5 text-sm font-bold text-slate-800 dark:text-slate-100">
            On-duty control room
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={openCreateRequest} className={primaryButtonClass}>
            <Plus className="size-4" aria-hidden="true" />
            <span className="whitespace-nowrap">Create request</span>
          </button>
          <Link href="/hrms/tracking" className={outlineButtonClass}>
            Field tracking
          </Link>
          <Link href="/hrms/reimbursement" className={outlineButtonClass}>
            Review claims
          </Link>
          <button type="button" onClick={fetchData} disabled={loading} className={outlineButtonClass}>
            <RefreshCw className="size-4" aria-hidden="true" />
            <span className="whitespace-nowrap">Refresh</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex flex-col gap-6">
          <Section>
            <SectionHeader eyebrow="Control frame" title="Field-duty operating model" />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {controlFrames.map((frame) => (
                <article
                  key={frame.title}
                  className="flex items-start gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 p-3.5"
                >
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-(--frappe-primary-soft) text-(--frappe-primary)">
                    {frame.icon}
                  </span>
                  <div className="min-w-0 flex-1">
                    <strong className="block text-xs font-bold text-slate-800 dark:text-slate-100">
                      {frame.title}
                    </strong>
                    <p className="mt-0.5 text-[10.5px] leading-relaxed text-slate-500 dark:text-slate-400">
                      {frame.detail}
                    </p>
                    <div className="mt-2">
                      <Badge tone={frame.tone}>{frame.badge}</Badge>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </Section>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Section>
              <SectionHeader eyebrow="Approval queue" title="Manager approvals" />
              <div className="space-y-3">
                {data.pendingApprovals.length === 0 ? (
                  <EmptyState
                    icon={<CheckCircle2 className="size-4" aria-hidden="true" />}
                    message="No requests waiting"
                  />
                ) : (
                  data.pendingApprovals.map((request) => (
                    <article
                      key={request.id}
                      className="space-y-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <Person
                          name={request.user.name}
                          secondary={request.user.designation || request.user.email}
                        />
                        <Badge tone="warning">Pending</Badge>
                      </div>

                      <div className="space-y-1 text-xs text-slate-600 dark:text-slate-300">
                        <strong className="block text-slate-800 dark:text-slate-100">
                          {request.purpose || request.reason}
                        </strong>
                        <p>{formatDateRange(request)}</p>
                        <p>
                          {request.visitLocation || "Destination not provided"}
                          {request.clientReference
                            ? ` • Ref ${request.clientReference}`
                            : ""}
                        </p>
                        <p className="text-slate-400 dark:text-slate-500">
                          Requested on {formatDateTime(request.createdAt)} as part
                          of the attendance trail.
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleAction(request.id, "approve")}
                          disabled={submittingAction != null}
                          className={primaryButtonClass}
                        >
                          <Check className="size-3.5" aria-hidden="true" />
                          Approve request
                        </button>
                        <button
                          type="button"
                          onClick={() => setRejectModalRequest(request)}
                          disabled={submittingAction != null}
                          className={outlineButtonClass}
                        >
                          <X className="size-3.5" aria-hidden="true" />
                          Reject
                        </button>
                      </div>
                    </article>
                  ))
                )}
              </div>
            </Section>

            <Section>
              <SectionHeader eyebrow="Live trip board" title="Active field visits" />
              <div className="space-y-3">
                {activeTripsWithFreshness.length === 0 ? (
                  <EmptyState
                    icon={<MapPinned className="size-4" aria-hidden="true" />}
                    message="No active field trips"
                  />
                ) : (
                  activeTripsWithFreshness.map((trip) => (
                    <article
                      key={trip.id}
                      className="space-y-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <Person
                          name={trip.user.name}
                          secondary={trip.user.designation || "Field assignment"}
                        />
                        <Badge tone={getHeartbeatVariant(trip.lastPoint)}>
                          {trip.heartbeatLabel}
                        </Badge>
                      </div>

                      <div className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-3">
                        <div>
                          <span className="block text-[10px] font-bold uppercase text-slate-400 dark:text-slate-500">
                            Mission
                          </span>
                          <strong className="text-slate-800 dark:text-slate-100">
                            {trip.purpose || trip.reason}
                          </strong>
                        </div>
                        <div>
                          <span className="block text-[10px] font-bold uppercase text-slate-400 dark:text-slate-500">
                            Started
                          </span>
                          <strong className="text-slate-800 dark:text-slate-100">
                            {formatDateTime(trip.startedAt)}
                          </strong>
                        </div>
                        <div>
                          <span className="block text-[10px] font-bold uppercase text-slate-400 dark:text-slate-500">
                            Latest point
                          </span>
                          <strong className="text-slate-800 dark:text-slate-100">
                            {formatCoordinates(
                              trip.lastPoint?.latitude,
                              trip.lastPoint?.longitude,
                            )}
                          </strong>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-3 border-t border-slate-200 dark:border-slate-800 pt-3">
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {formatDistance(trip.totalDistanceKm)}
                        </p>
                        <button
                          type="button"
                          onClick={() => openRouteReview(trip.id)}
                          className={outlineButtonClass}
                        >
                          Review route
                          <ArrowRight className="size-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </article>
                  ))
                )}
              </div>
            </Section>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Section>
              <SectionHeader eyebrow="Exception desk" title="GPS and policy exceptions" />
              <div className="space-y-3">
                {data.trackingAlerts.length === 0 ? (
                  <EmptyState
                    icon={<ShieldAlert className="size-4" aria-hidden="true" />}
                    message="No open exceptions"
                  />
                ) : (
                  data.trackingAlerts.map((alert) => (
                    <article
                      key={alert.id}
                      className="space-y-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <strong className="block text-xs font-bold text-slate-800 dark:text-slate-100">
                            {alert.user.name}
                          </strong>
                          <p className="mt-0.5 text-[10.5px] text-slate-500 dark:text-slate-400">
                            {alert.message}
                          </p>
                        </div>
                        <Badge tone={HIGH_RISK_ALERTS.has(alert.alertType) ? "danger" : "warning"}>
                          {HIGH_RISK_ALERTS.has(alert.alertType)
                            ? "High risk"
                            : "Needs action"}
                        </Badge>
                      </div>

                      <div className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-3">
                        <div>
                          <span className="block text-[10px] font-bold uppercase text-slate-400 dark:text-slate-500">
                            Alert type
                          </span>
                          <strong className="text-slate-800 dark:text-slate-100">
                            {alert.alertType.replace(/_/g, " ")}
                          </strong>
                        </div>
                        <div>
                          <span className="block text-[10px] font-bold uppercase text-slate-400 dark:text-slate-500">
                            Raised
                          </span>
                          <strong className="text-slate-800 dark:text-slate-100">
                            {formatDateTime(alert.createdAt)}
                          </strong>
                        </div>
                        <div>
                          <span className="block text-[10px] font-bold uppercase text-slate-400 dark:text-slate-500">
                            Last known point
                          </span>
                          <strong className="text-slate-800 dark:text-slate-100">
                            {formatCoordinates(alert.lastKnownLat, alert.lastKnownLng)}
                          </strong>
                        </div>
                      </div>
                    </article>
                  ))
                )}
              </div>
            </Section>

            <Section>
              <SectionHeader eyebrow="Settlement visibility" title="Distance-backed claims" />
              <div className="space-y-3">
                {data.reimbursementClaims.length === 0 ? (
                  <EmptyState
                    icon={<Wallet className="size-4" aria-hidden="true" />}
                    message="No reimbursement claims"
                  />
                ) : (
                  data.reimbursementClaims.map((claim) => (
                    <article
                      key={claim.id}
                      className="space-y-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <strong className="block text-xs font-bold text-slate-800 dark:text-slate-100">
                            {claim.user.name}
                          </strong>
                          <p className="mt-0.5 text-[10.5px] text-slate-500 dark:text-slate-400">
                            {claim.onDutyRequest.purpose || claim.onDutyRequest.reason}
                          </p>
                        </div>
                        <Badge tone={getClaimBadgeVariant(claim.status)}>
                          {claim.status.replace(/_/g, " ")}
                        </Badge>
                      </div>

                      <div className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-3">
                        <div>
                          <span className="block text-[10px] font-bold uppercase text-slate-400 dark:text-slate-500">
                            Amount
                          </span>
                          <strong className="text-slate-800 dark:text-slate-100">
                            {formatCurrency(claim.amount)}
                          </strong>
                        </div>
                        <div>
                          <span className="block text-[10px] font-bold uppercase text-slate-400 dark:text-slate-500">
                            Distance
                          </span>
                          <strong className="text-slate-800 dark:text-slate-100">
                            {claim.distanceKm.toFixed(1)} km
                          </strong>
                        </div>
                        <div>
                          <span className="block text-[10px] font-bold uppercase text-slate-400 dark:text-slate-500">
                            Raised
                          </span>
                          <strong className="text-slate-800 dark:text-slate-100">
                            {formatDate(claim.createdAt)}
                          </strong>
                        </div>
                      </div>
                    </article>
                  ))
                )}
              </div>
            </Section>
          </div>
        </div>

        <aside className="flex flex-col gap-6">
          <Section>
            <SectionHeader eyebrow="Manager scope" title="Desk posture" />
            <div className="space-y-2.5">
              <div className="flex items-center gap-3 rounded-lg border border-slate-200 dark:border-slate-800 p-2.5">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-slate-100 dark:bg-slate-800 text-[10px] font-bold text-slate-500 dark:text-slate-400">
                  01
                </span>
                <strong className="text-xs font-bold text-slate-800 dark:text-slate-100">
                  {data.summary.directReports} direct reports
                </strong>
              </div>
              <div className="flex items-center gap-3 rounded-lg border border-slate-200 dark:border-slate-800 p-2.5">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-slate-100 dark:bg-slate-800 text-[10px] font-bold text-slate-500 dark:text-slate-400">
                  02
                </span>
                <strong className="text-xs font-bold text-slate-800 dark:text-slate-100">
                  {data.summary.totalRequests} tracked requests
                </strong>
              </div>
              <div className="flex items-center gap-3 rounded-lg border border-slate-200 dark:border-slate-800 p-2.5">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-slate-100 dark:bg-slate-800 text-[10px] font-bold text-slate-500 dark:text-slate-400">
                  03
                </span>
                <strong className="text-xs font-bold text-slate-800 dark:text-slate-100">
                  {formatCurrency(data.summary.settlementExposure)}
                </strong>
              </div>
            </div>
          </Section>

          <Section>
            <SectionHeader eyebrow="Setup options" title="Field visit controls" />
            <div className="space-y-2.5">
              <article className="flex items-center gap-3 rounded-lg border border-slate-200 dark:border-slate-800 p-2.5">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-(--frappe-primary-soft) text-(--frappe-primary)">
                  <Clock3 className="size-4" aria-hidden="true" />
                </span>
                <strong className="text-xs font-bold text-slate-800 dark:text-slate-100">
                  Request policy
                </strong>
              </article>
              <article className="flex items-center gap-3 rounded-lg border border-slate-200 dark:border-slate-800 p-2.5">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-(--frappe-primary-soft) text-(--frappe-primary)">
                  <Route className="size-4" aria-hidden="true" />
                </span>
                <strong className="text-xs font-bold text-slate-800 dark:text-slate-100">
                  Tracking rule
                </strong>
              </article>
              <article className="flex items-center gap-3 rounded-lg border border-slate-200 dark:border-slate-800 p-2.5">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-(--frappe-primary-soft) text-(--frappe-primary)">
                  <Coins className="size-4" aria-hidden="true" />
                </span>
                <strong className="text-xs font-bold text-slate-800 dark:text-slate-100">
                  Claim rule
                </strong>
              </article>
            </div>
          </Section>
        </aside>
      </div>

      <Section>
        <SectionHeader eyebrow="Audit history" title="Recent on-duty trail" />

        <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_14rem]">
          <FieldWrap label="Search history">
            <input
              value={historyQuery}
              onChange={(event) => setHistoryQuery(event.target.value)}
              placeholder="Search employee, purpose, location, or reason"
              className={inputClass}
            />
          </FieldWrap>
          <FieldWrap label="Status">
            <select
              value={historyStatus}
              onChange={(event) =>
                setHistoryStatus(event.target.value as HistoryStatusFilter)
              }
              className={selectClass}
            >
              <option value="all">All statuses</option>
              <option value="PENDING">Pending</option>
              <option value="APPROVED">Approved</option>
              <option value="ACTIVE">Active</option>
              <option value="COMPLETED">Completed</option>
              <option value="REJECTED">Rejected</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          </FieldWrap>
        </div>

        <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                  <th className="px-4 py-2.5">Employee</th>
                  <th className="px-4 py-2.5">Mission</th>
                  <th className="px-4 py-2.5">Window</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5">Distance</th>
                  <th className="px-4 py-2.5">Evidence</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredHistory.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-10 text-center font-medium text-slate-400 dark:text-slate-500"
                    >
                      No on-duty records match the current filter.
                    </td>
                  </tr>
                ) : (
                  filteredHistory.map((request) => (
                    <tr key={request.id}>
                      <td className="px-4 py-3">
                        <Person
                          name={request.user.name}
                          secondary={request.user.designation || request.user.email}
                        />
                      </td>
                      <td className="px-4 py-3">
                        <strong className="block text-slate-800 dark:text-slate-100">
                          {request.purpose || request.reason}
                        </strong>
                        <small className="text-slate-500 dark:text-slate-400">
                          {request.visitLocation || "Location not specified"}
                        </small>
                      </td>
                      <td className="px-4 py-3">
                        <strong className="block text-slate-800 dark:text-slate-100">
                          {formatDateRange(request)}
                        </strong>
                        <small className="text-slate-500 dark:text-slate-400">
                          Raised {formatDateTime(request.createdAt)}
                        </small>
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone={getRequestBadgeVariant(request.status)}>
                          {request.status.replace(/_/g, " ")}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                        {formatDistance(request.totalDistanceKm)}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => openRouteReview(request.id)}
                          className={outlineButtonClass}
                        >
                          <FileSearch className="size-3.5" aria-hidden="true" />
                          Review
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </Section>

      <WorkspaceDialogLayer
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        size="workspace"
        labelledBy="on-duty-create-title"
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 p-4 sm:p-6">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">
              On-duty request
            </span>
            <h2 id="on-duty-create-title" className="mt-1 text-sm font-bold text-slate-800 dark:text-slate-100">
              Create on-duty request
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Submit field-duty for yourself or an eligible direct report. Approval and
              tracking continue from this desk.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCreateModalOpen(false)}
            aria-label="Close"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="space-y-6 p-4 sm:p-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <FieldWrap label="Employee" htmlFor="on-duty-create-user" required>
              <select
                id="on-duty-create-user"
                value={createForm.userId}
                onChange={(event) => updateCreateForm("userId", event.target.value)}
                disabled={creatingRequest}
                className={selectClass}
              >
                {data.requestUsers.map((user) => (
                  <option key={user.id} value={user.id}>
                    {user.name}{user.designation ? ` - ${user.designation}` : ""}
                  </option>
                ))}
              </select>
            </FieldWrap>

            <FieldWrap label="From date" htmlFor="on-duty-create-from" required>
              <input
                id="on-duty-create-from"
                type="date"
                value={createForm.fromDate}
                onChange={(event) => updateCreateForm("fromDate", event.target.value)}
                disabled={creatingRequest}
                className={inputClass}
              />
            </FieldWrap>

            <FieldWrap label="To date" htmlFor="on-duty-create-to" required>
              <input
                id="on-duty-create-to"
                type="date"
                value={createForm.toDate}
                onChange={(event) => updateCreateForm("toDate", event.target.value)}
                disabled={creatingRequest}
                className={inputClass}
              />
            </FieldWrap>

            <FieldWrap label="Start time" htmlFor="on-duty-create-start">
              <input
                id="on-duty-create-start"
                type="time"
                value={createForm.startTime}
                onChange={(event) => updateCreateForm("startTime", event.target.value)}
                disabled={creatingRequest}
                className={inputClass}
              />
            </FieldWrap>

            <FieldWrap label="End time" htmlFor="on-duty-create-end">
              <input
                id="on-duty-create-end"
                type="time"
                value={createForm.endTime}
                onChange={(event) => updateCreateForm("endTime", event.target.value)}
                disabled={creatingRequest}
                className={inputClass}
              />
            </FieldWrap>

            <FieldWrap label="Purpose" htmlFor="on-duty-create-purpose">
              <input
                id="on-duty-create-purpose"
                value={createForm.purpose}
                onChange={(event) => updateCreateForm("purpose", event.target.value)}
                placeholder="Client visit, site inspection, collection, delivery"
                disabled={creatingRequest}
                className={inputClass}
              />
            </FieldWrap>

            <div className="md:col-span-2">
              <FieldWrap label="Reason" htmlFor="on-duty-create-reason" required>
                <textarea
                  id="on-duty-create-reason"
                  rows={3}
                  value={createForm.reason}
                  onChange={(event) => updateCreateForm("reason", event.target.value)}
                  placeholder="Why is on-duty attendance required?"
                  disabled={creatingRequest}
                  className={textareaClass}
                />
              </FieldWrap>
            </div>

            <FieldWrap label="Field visit location" htmlFor="on-duty-create-location">
              <input
                id="on-duty-create-location"
                value={createForm.visitLocation}
                onChange={(event) => updateCreateForm("visitLocation", event.target.value)}
                placeholder="Customer site, port, warehouse, branch, field area"
                disabled={creatingRequest}
                className={inputClass}
              />
            </FieldWrap>

            <FieldWrap label="Client / job reference" htmlFor="on-duty-create-reference">
              <input
                id="on-duty-create-reference"
                value={createForm.clientReference}
                onChange={(event) => updateCreateForm("clientReference", event.target.value)}
                placeholder="Optional CRM, job, shipment, or customer reference"
                disabled={creatingRequest}
                className={inputClass}
              />
            </FieldWrap>

            <div className="md:col-span-2">
              <FieldWrap label="Visit address" htmlFor="on-duty-create-address">
                <textarea
                  id="on-duty-create-address"
                  rows={3}
                  value={createForm.visitAddress}
                  onChange={(event) => updateCreateForm("visitAddress", event.target.value)}
                  placeholder="Full address or route notes"
                  disabled={creatingRequest}
                  className={textareaClass}
                />
              </FieldWrap>
            </div>

            <div className="md:col-span-2">
              <FieldWrap label="Remarks" htmlFor="on-duty-create-remarks">
                <textarea
                  id="on-duty-create-remarks"
                  rows={3}
                  value={createForm.remarks}
                  onChange={(event) => updateCreateForm("remarks", event.target.value)}
                  placeholder="Additional manager or employee context"
                  disabled={creatingRequest}
                  className={textareaClass}
                />
              </FieldWrap>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-slate-200 dark:border-slate-800 pt-5">
            <button
              type="button"
              onClick={() => setCreateModalOpen(false)}
              disabled={creatingRequest}
              className={outlineButtonClass}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => void submitCreateRequest()}
              disabled={creatingRequest}
              className={primaryButtonClass}
            >
              {creatingRequest ? "Submitting..." : "Submit on-duty"}
            </button>
          </div>
        </div>
      </WorkspaceDialogLayer>

      <WorkspaceDialogLayer
        open={rejectModalRequest != null}
        onClose={() => {
          setRejectModalRequest(null);
          setRejectReason("");
        }}
        size="default"
        labelledBy="on-duty-reject-title"
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 p-4 sm:p-6">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">
              Approval action
            </span>
            <h2 id="on-duty-reject-title" className="mt-1 text-sm font-bold text-slate-800 dark:text-slate-100">
              Reject on-duty request
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Capture the rejection reason so the employee receives a clear
              attendance-workflow response.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setRejectModalRequest(null);
              setRejectReason("");
            }}
            aria-label="Close"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="space-y-4 p-4 sm:p-6">
          {rejectModalRequest ? (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 p-3.5">
              <strong className="block text-xs font-bold text-slate-800 dark:text-slate-100">
                {rejectModalRequest.user.name}
              </strong>
              <p className="mt-0.5 text-[10.5px] text-slate-500 dark:text-slate-400">
                {rejectModalRequest.purpose || rejectModalRequest.reason} •{" "}
                {formatDateRange(rejectModalRequest)}
              </p>
            </div>
          ) : null}

          <FieldWrap label="Rejection reason">
            <textarea
              rows={4}
              value={rejectReason}
              onChange={(event) => setRejectReason(event.target.value)}
              placeholder="Explain why this field-duty request cannot be approved."
              className={textareaClass}
            />
          </FieldWrap>

          <div className="flex items-center justify-end gap-2 border-t border-slate-200 dark:border-slate-800 pt-4">
            <button
              type="button"
              onClick={() => {
                setRejectModalRequest(null);
                setRejectReason("");
              }}
              className={outlineButtonClass}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                if (rejectModalRequest) {
                  handleAction(rejectModalRequest.id, "reject", rejectReason);
                }
              }}
              disabled={submittingAction != null}
              className={destructiveButtonClass}
            >
              Reject request
            </button>
          </div>
        </div>
      </WorkspaceDialogLayer>

      <WorkspaceDialogLayer
        open={routeRequestId != null}
        onClose={() => {
          setRouteRequestId(null);
          setRouteReview(null);
        }}
        size="workspace"
        labelledBy="on-duty-route-title"
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 p-4 sm:p-6">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">
              Trip audit
            </span>
            <h2 id="on-duty-route-title" className="mt-1 text-sm font-bold text-slate-800 dark:text-slate-100">
              Route and attendance evidence
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Inspect the travel record, latest points, and route-linked closure
              evidence for this on-duty request.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setRouteRequestId(null);
              setRouteReview(null);
            }}
            aria-label="Close"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="p-4 sm:p-6">
          {routeLoading || !routeReview ? (
            <EmptyState
              icon={<RefreshCw className="size-4 animate-spin" aria-hidden="true" />}
              message="Loading route audit"
            />
          ) : (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 p-3.5">
                  <span className="block text-[10px] font-bold uppercase text-slate-400 dark:text-slate-500">
                    Employee
                  </span>
                  <strong className="block text-slate-800 dark:text-slate-100">
                    {routeReview.user.name}
                  </strong>
                  <p className="mt-0.5 text-[10.5px] text-slate-500 dark:text-slate-400">
                    {routeReview.user.designation || routeReview.user.email}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 p-3.5">
                  <span className="block text-[10px] font-bold uppercase text-slate-400 dark:text-slate-500">
                    Status
                  </span>
                  <strong className="block text-slate-800 dark:text-slate-100">
                    {routeReview.status.replace(/_/g, " ")}
                  </strong>
                  <p className="mt-0.5 text-[10.5px] text-slate-500 dark:text-slate-400">
                    {routeReview.purpose || routeReview.reason}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 p-3.5">
                  <span className="block text-[10px] font-bold uppercase text-slate-400 dark:text-slate-500">
                    Distance
                  </span>
                  <strong className="block text-slate-800 dark:text-slate-100">
                    {formatDistance(routeReview.totalDistanceKm)}
                  </strong>
                  <p className="mt-0.5 text-[10.5px] text-slate-500 dark:text-slate-400">
                    Started {formatDateTime(routeReview.startedAt)} • Completed{" "}
                    {formatDateTime(routeReview.completedAt)}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 text-xs text-slate-600 dark:text-slate-300">
                  <strong className="block text-slate-800 dark:text-slate-100">
                    Trip envelope
                  </strong>
                  <p className="mt-1">{formatDateRange(routeReview)}</p>
                  <p className="mt-1">
                    Destination: {routeReview.visitLocation || "Destination not provided"}
                  </p>
                  <p className="mt-1">
                    Client reference: {routeReview.clientReference || "No client reference"}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3.5 text-xs text-slate-600 dark:text-slate-300">
                  <strong className="block text-slate-800 dark:text-slate-100">
                    Route evidence
                  </strong>
                  <p className="mt-1">
                    {routeReview.trackingSessions[0]?.locationPoints.length ?? 0} captured
                    point{routeReview.trackingSessions[0]?.locationPoints.length === 1 ? "" : "s"}
                  </p>
                  <p className="mt-1">
                    Last coordinate:{" "}
                    {formatCoordinates(
                      routeReview.trackingSessions[0]?.locationPoints[0]?.latitude,
                      routeReview.trackingSessions[0]?.locationPoints[0]?.longitude,
                    )}
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                {(routeReview.trackingSessions[0]?.locationPoints ?? []).length === 0 ? (
                  <EmptyState
                    icon={<AlertTriangle className="size-4" aria-hidden="true" />}
                    message="No route points were captured"
                  />
                ) : (
                  routeReview.trackingSessions[0].locationPoints.map((point, index) => (
                    <div
                      key={`${point.timestamp}-${index}`}
                      className="flex items-center gap-3 rounded-lg border border-slate-200 dark:border-slate-800 p-2.5 text-xs"
                    >
                      <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-slate-100 dark:bg-slate-800 font-mono text-[10px] font-bold text-slate-500 dark:text-slate-400">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <div>
                        <strong className="block text-slate-800 dark:text-slate-100">
                          {formatCoordinates(point.latitude, point.longitude)}
                        </strong>
                        <span className="text-slate-500 dark:text-slate-400">
                          {formatDateTime(point.timestamp)}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </WorkspaceDialogLayer>
    </div>
  );
}
