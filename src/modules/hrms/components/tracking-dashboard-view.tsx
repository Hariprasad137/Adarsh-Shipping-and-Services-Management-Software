"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock3,
  Fingerprint,
  LocateFixed,
  MapPinned,
  Radio,
  RefreshCw,
  Route,
  Shield,
  Smartphone,
  UserRound,
  Waypoints,
  XCircle,
} from "lucide-react";
import { toast } from "@/modules/notifications/client";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/native-select";

type TrackingDashboardData = {
  checkedInEmployees: Array<{
    id: string;
    checkInAt: string;
    user: { id: string; name: string; designation?: string };
  }>;
  activeTrackingSessions: Array<{
    id: string;
    intervalMinutes: number;
    startedAt: string;
    user: { id: string; name: string };
    locationPoints: Array<{
      latitude: number;
      longitude: number;
      timestamp: string;
    }>;
  }>;
  unresolvedAlerts: Array<{
    id: string;
    alertType: string;
    message: string;
    createdAt: string;
    lastKnownLat?: number;
    lastKnownLng?: number;
    user: { id: string; name: string; email: string };
  }>;
  activeOnDutyTrips: Array<{
    id: string;
    purpose?: string;
    reason: string;
    startedAt: string;
    user: { id: string; name: string; designation?: string };
    trackingSessions: Array<{
      locationPoints: Array<{
        latitude: number;
        longitude: number;
        timestamp: string;
      }>;
    }>;
  }>;
  faceEnrollmentCount: number;
};

type TrackingStatus = "live" | "stale" | "offline" | "checked-in";
type FilterStatus = "all" | TrackingStatus | "alert" | "on-duty";
type BadgeTone = "success" | "danger" | "warning" | "accent" | "neutral";
type AlertTone = "success" | "warning" | "info";

const ALERT_ICON_MAP = {
  OFFLINE: Radio,
  GPS_DISABLED: MapPinned,
  MOCK_DETECTED: Shield,
  LOW_BATTERY: Smartphone,
  APP_KILLED: XCircle,
  PERMISSION_DENIED: Shield,
} as const;

const ALERT_LABEL_MAP: Record<string, string> = {
  OFFLINE: "Offline session",
  GPS_DISABLED: "GPS disabled",
  MOCK_DETECTED: "Mock location",
  LOW_BATTERY: "Low battery",
  APP_KILLED: "App closed",
  PERMISSION_DENIED: "Permission denied",
};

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

const ALERT_TONE_CLASS: Record<AlertTone, string> = {
  success:
    "border-emerald-300/60 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/20 dark:text-emerald-300",
  warning:
    "border-amber-300/60 bg-amber-50 text-amber-800 dark:bg-amber-950/20 dark:text-amber-300",
  info: "border-(--frappe-primary-soft-border) bg-(--frappe-primary-soft) text-(--frappe-primary-strong)",
};

const STATUS_DOT_CLASS: Record<TrackingStatus, string> = {
  live: "bg-emerald-500",
  stale: "bg-amber-500",
  offline: "bg-rose-500",
  "checked-in": "bg-slate-400",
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
  description,
  actions,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
      <div>
        <span className="text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">
          {eyebrow}
        </span>
        <h3 className="mt-0.5 text-sm font-bold text-slate-800 dark:text-slate-100">
          {title}
        </h3>
        {description ? (
          <p className="mt-1 max-w-2xl text-xs text-slate-500 dark:text-slate-400">
            {description}
          </p>
        ) : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

function FieldWrap({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex min-w-0 flex-col gap-1 text-xs font-bold text-slate-500 dark:text-slate-400">
      <span>{label}</span>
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

function Alert({ tone, children }: { tone: AlertTone; children: React.ReactNode }) {
  return (
    <div className={`rounded-xl border p-3 text-xs font-semibold ${ALERT_TONE_CLASS[tone]}`}>
      {children}
    </div>
  );
}

function MetricTile({
  icon,
  label,
  value,
  detail,
}: {
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
  detail?: string;
}) {
  return (
    <div className={`flex items-start gap-3 p-4 ${cardClass}`}>
      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-(--frappe-primary-soft) text-(--frappe-primary)">
        {icon}
      </span>
      <div className="min-w-0">
        <span className="block text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">
          {label}
        </span>
        <span className="block text-lg font-bold text-slate-800 dark:text-slate-100">
          {value}
        </span>
        {detail ? (
          <span className="block text-[10.5px] text-slate-400 dark:text-slate-500">
            {detail}
          </span>
        ) : null}
      </div>
    </div>
  );
}

function Person({ name, secondary }: { name: string; secondary?: React.ReactNode }) {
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

function EmptyState({ icon, title, message }: { icon: React.ReactNode; title: string; message: string }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 p-8 text-center">
      <span className="flex size-9 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500">
        {icon}
      </span>
      <strong className="text-xs font-bold text-slate-600 dark:text-slate-300">{title}</strong>
      <p className="text-[10.5px] text-slate-400 dark:text-slate-500">{message}</p>
    </div>
  );
}

function formatCoordinates(
  point?:
    | {
        latitude: number;
        longitude: number;
      }
    | null,
) {
  if (!point) return "No live coordinate";
  return `${point.latitude.toFixed(4)}, ${point.longitude.toFixed(4)}`;
}

function getMinutesAgo(isoDate?: string | null) {
  if (!isoDate) return null;
  const ageMs = Date.now() - new Date(isoDate).getTime();
  return Math.max(0, Math.round(ageMs / 60000));
}

function formatMinutesAgo(minutes: number | null) {
  if (minutes == null) return "No heartbeat";
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return remainder === 0 ? `${hours} hr ago` : `${hours} hr ${remainder} min ago`;
}

function resolveTrackingStatus(
  session?: TrackingDashboardData["activeTrackingSessions"][number],
): TrackingStatus {
  if (!session) return "checked-in";
  const lastPoint = session.locationPoints[0];
  const minutesAgo = getMinutesAgo(lastPoint?.timestamp) ?? Number.POSITIVE_INFINITY;
  const liveThreshold = Math.max(session.intervalMinutes * 2, 10);
  const staleThreshold = Math.max(session.intervalMinutes * 4, 20);

  if (minutesAgo <= liveThreshold) return "live";
  if (minutesAgo <= staleThreshold) return "stale";
  return "offline";
}

function getStatusLabel(status: TrackingStatus) {
  switch (status) {
    case "live":
      return "Live tracking";
    case "stale":
      return "Needs follow-up";
    case "offline":
      return "Signal lost";
    default:
      return "Checked in only";
  }
}

export function TrackingDashboardView() {
  const [data, setData] = useState<TrackingDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState<FilterStatus>("all");

  const fetchData = useCallback(async () => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const response = await fetch("/api/hrms/tracking");
      const json = await response.json();
      if (!json.ok) {
        throw new Error(json.error || "Failed to load tracking data");
      }
      setData(json.data);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Failed to load tracking dashboard";
      setErrorMessage(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timeout = window.setTimeout(fetchData, 0);
    const interval = window.setInterval(fetchData, 60000);
    return () => {
      window.clearTimeout(timeout);
      window.clearInterval(interval);
    };
  }, [fetchData]);

  if (loading && !data) {
    return (
      <div className={`flex flex-col items-center gap-2 p-12 text-center ${cardClass}`}>
        <RefreshCw className="size-5 animate-spin text-(--frappe-primary)" />
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Loading GPS sessions, on-duty movement, and live workforce telemetry.
        </p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className={`flex flex-col items-center gap-3 p-12 text-center ${cardClass}`}>
        <AlertTriangle className="size-5 text-rose-500" />
        <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
          {errorMessage || "Tracking data is unavailable right now."}
        </p>
        <Button type="button" variant="outline" onClick={fetchData}>
          Retry
        </Button>
      </div>
    );
  }

  const trackingByUserId = new Map(
    data.activeTrackingSessions.map((session) => [session.user.id, session]),
  );
  const alertsByUserId = new Map<string, TrackingDashboardData["unresolvedAlerts"]>();
  const onDutyByUserId = new Map(
    data.activeOnDutyTrips.map((trip) => [trip.user.id, trip]),
  );

  data.unresolvedAlerts.forEach((alert) => {
    const existing = alertsByUserId.get(alert.user.id);
    if (existing) {
      existing.push(alert);
      return;
    }
    alertsByUserId.set(alert.user.id, [alert]);
  });

  const workforceRows = [
    ...data.checkedInEmployees.map((session) => {
      const trackingSession = trackingByUserId.get(session.user.id);
      const alerts = alertsByUserId.get(session.user.id) ?? [];
      const onDutyTrip = onDutyByUserId.get(session.user.id);
      const lastPoint = trackingSession?.locationPoints[0];
      const status = resolveTrackingStatus(trackingSession);
      const lastUpdateMinutes = getMinutesAgo(lastPoint?.timestamp);

      return {
        id: session.user.id,
        name: session.user.name,
        designation: session.user.designation || "No designation",
        checkInAt: session.checkInAt,
        trackingSession,
        alerts,
        onDutyTrip,
        lastPoint,
        lastUpdateMinutes,
        status,
        sessionAgeMinutes: getMinutesAgo(trackingSession?.startedAt),
      };
    }),
    ...data.activeTrackingSessions
      .filter((session) => {
        return !data.checkedInEmployees.some(
          (checkedIn) => checkedIn.user.id === session.user.id,
        );
      })
      .map((session) => {
        const alerts = alertsByUserId.get(session.user.id) ?? [];
        const onDutyTrip = onDutyByUserId.get(session.user.id);
        const lastPoint = session.locationPoints[0];
        return {
          id: session.user.id,
          name: session.user.name,
          designation: "Tracking session",
          checkInAt: session.startedAt,
          trackingSession: session,
          alerts,
          onDutyTrip,
          lastPoint,
          lastUpdateMinutes: getMinutesAgo(lastPoint?.timestamp),
          status: resolveTrackingStatus(session),
          sessionAgeMinutes: getMinutesAgo(session.startedAt),
        };
      }),
  ];

  const liveCount = workforceRows.filter((row) => row.status === "live").length;
  const staleCount = workforceRows.filter((row) => row.status === "stale").length;
  const offlineCount = workforceRows.filter((row) => row.status === "offline").length;
  const alertImpactedCount = workforceRows.filter((row) => row.alerts.length > 0).length;
  const highRiskAlertCount = data.unresolvedAlerts.filter((alert) =>
    HIGH_RISK_ALERTS.has(alert.alertType),
  ).length;
  const trackedCoverage =
    data.checkedInEmployees.length > 0
      ? Math.round(
          (data.activeTrackingSessions.length / data.checkedInEmployees.length) * 100,
        )
      : 0;
  const averageCadence =
    data.activeTrackingSessions.length > 0
      ? Math.round(
          data.activeTrackingSessions.reduce(
            (sum, session) => sum + session.intervalMinutes,
            0,
          ) / data.activeTrackingSessions.length,
        )
      : 0;

  const alertTypeBreakdown = [
    {
      label: "Signal loss",
      value: data.unresolvedAlerts.filter((alert) => alert.alertType === "OFFLINE")
        .length,
    },
    {
      label: "GPS blocked",
      value: data.unresolvedAlerts.filter((alert) => alert.alertType === "GPS_DISABLED")
        .length,
    },
    {
      label: "Integrity risks",
      value: highRiskAlertCount,
    },
  ];

  const filteredRows = workforceRows.filter((row) => {
    const matchesQuery =
      query.trim().length === 0 ||
      row.name.toLowerCase().includes(query.trim().toLowerCase()) ||
      row.designation.toLowerCase().includes(query.trim().toLowerCase());

    const matchesFilter =
      filterStatus === "all" ||
      row.status === filterStatus ||
      (filterStatus === "alert" && row.alerts.length > 0) ||
      (filterStatus === "on-duty" && Boolean(row.onDutyTrip));

    return matchesQuery && matchesFilter;
  });

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <MetricTile
          icon={<UserRound className="size-4" aria-hidden="true" />}
          label="Checked in"
          value={data.checkedInEmployees.length}
          detail={`${trackedCoverage}% with location telemetry`}
        />
        <MetricTile
          icon={<LocateFixed className="size-4" aria-hidden="true" />}
          label="Live streams"
          value={liveCount}
          detail={
            averageCadence > 0
              ? `Average cadence ${averageCadence} min`
              : "No active ping cadence yet"
          }
        />
        <MetricTile
          icon={<AlertTriangle className="size-4" aria-hidden="true" />}
          label="Open exceptions"
          value={data.unresolvedAlerts.length}
          detail={`${highRiskAlertCount} high-risk integrity issues`}
        />
        <MetricTile
          icon={<Route className="size-4" aria-hidden="true" />}
          label="On-duty missions"
          value={data.activeOnDutyTrips.length}
          detail={`${alertImpactedCount} people need manager review`}
        />
        <MetricTile
          icon={<Fingerprint className="size-4" aria-hidden="true" />}
          label="Face enrolled"
          value={data.faceEnrollmentCount}
          detail="Identity verification layer"
        />
      </div>

      <Section>
        <div className="grid gap-6 lg:grid-cols-[1.35fr_0.85fr]">
          <div>
            <SectionHeader
              eyebrow="01"
              title="Tracking control tower"
              description="Monitor live workforce movement, stale sessions, policy deviations, and field-duty execution from one operational surface."
              actions={
                <Button type="button" variant="outline" onClick={fetchData} disabled={loading}>
                  <RefreshCw className="size-4" aria-hidden="true" />
                  <span className="whitespace-nowrap">Refresh live feed</span>
                </Button>
              }
            />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <article className="flex items-start gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 p-3.5">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white dark:bg-slate-900 text-(--frappe-primary)">
                  <Radio className="size-4" aria-hidden="true" />
                </span>
                <div>
                  <strong className="block text-sm font-bold text-slate-800 dark:text-slate-100">{liveCount}</strong>
                  <p className="mt-0.5 text-[10.5px] text-slate-500 dark:text-slate-400">
                    Employees streaming within policy cadence.
                  </p>
                </div>
              </article>
              <article className="flex items-start gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 p-3.5">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white dark:bg-slate-900 text-(--frappe-primary)">
                  <Clock3 className="size-4" aria-hidden="true" />
                </span>
                <div>
                  <strong className="block text-sm font-bold text-slate-800 dark:text-slate-100">
                    {staleCount + offlineCount}
                  </strong>
                  <p className="mt-0.5 text-[10.5px] text-slate-500 dark:text-slate-400">
                    Sessions need follow-up for stale or lost signal.
                  </p>
                </div>
              </article>
              <article className="flex items-start gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 p-3.5">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white dark:bg-slate-900 text-(--frappe-primary)">
                  <Waypoints className="size-4" aria-hidden="true" />
                </span>
                <div>
                  <strong className="block text-sm font-bold text-slate-800 dark:text-slate-100">
                    {data.activeOnDutyTrips.length}
                  </strong>
                  <p className="mt-0.5 text-[10.5px] text-slate-500 dark:text-slate-400">
                    Field visits are being logged against active travel.
                  </p>
                </div>
              </article>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3">
            <article className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 p-3.5">
              <p className="text-[10px] font-bold uppercase text-slate-400 dark:text-slate-500">Coverage posture</p>
              <strong className="mt-1 block text-lg font-bold text-slate-800 dark:text-slate-100">{trackedCoverage}%</strong>
              <span className="mt-1 block text-[10.5px] text-slate-500 dark:text-slate-400">
                {data.activeTrackingSessions.length} of {data.checkedInEmployees.length}{" "}
                checked-in employees are transmitting live location.
              </span>
            </article>
            <article className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 p-3.5">
              <p className="text-[10px] font-bold uppercase text-slate-400 dark:text-slate-500">Exception pressure</p>
              <strong className="mt-1 block text-lg font-bold text-slate-800 dark:text-slate-100">{data.unresolvedAlerts.length}</strong>
              <span className="mt-1 block text-[10.5px] text-slate-500 dark:text-slate-400">
                {highRiskAlertCount > 0
                  ? `${highRiskAlertCount} alerts involve location integrity or app controls.`
                  : "No integrity-risk alert is active right now."}
              </span>
            </article>
            <article className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 p-3.5">
              <p className="text-[10px] font-bold uppercase text-slate-400 dark:text-slate-500">Policy rhythm</p>
              <strong className="mt-1 block text-lg font-bold text-slate-800 dark:text-slate-100">{averageCadence || "—"}</strong>
              <span className="mt-1 block text-[10.5px] text-slate-500 dark:text-slate-400">
                {averageCadence > 0
                  ? `Current sessions are configured around a ${averageCadence}-minute heartbeat.`
                  : "Heartbeat cadence will appear after the next live session."}
              </span>
            </article>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-1.5">
          <Badge tone="accent">Live operations</Badge>
          <Badge tone={staleCount > 0 ? "warning" : "success"}>
            {staleCount > 0 ? `${staleCount} stale sessions` : "Heartbeat healthy"}
          </Badge>
          <Badge tone={highRiskAlertCount > 0 ? "danger" : "success"}>
            {highRiskAlertCount > 0
              ? `${highRiskAlertCount} integrity events`
              : "No integrity events"}
          </Badge>
          <Badge tone="neutral">{data.faceEnrollmentCount} face-auth ready</Badge>
        </div>

        <div className="mt-4">
          {data.unresolvedAlerts.length > 0 ? (
            <Alert tone={highRiskAlertCount > 0 ? "warning" : "info"}>
              {highRiskAlertCount > 0
                ? "Tracking integrity needs attention. Review mock-location, app-closed, and permission-denied events before dispatching more field work."
                : "Live exceptions are active. Review stale signals and GPS-disabled devices to maintain dispatch visibility."}
            </Alert>
          ) : (
            <Alert tone="success">
              The GPS program is currently stable. No unresolved location exceptions are active in the command center.
            </Alert>
          )}
        </div>
      </Section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Section>
          <SectionHeader
            eyebrow="Exception monitor"
            title="Operational alert queue"
            description="Surface the incidents that advanced tracking teams usually triage first: signal loss, GPS shutdowns, app exits, and integrity concerns."
          />
          <div className="space-y-3">
            {data.unresolvedAlerts.length === 0 ? (
              <EmptyState
                icon={<CheckCircle2 className="size-4" aria-hidden="true" />}
                title="No active alerts"
                message="All tracked employees are currently operating without unresolved GPS exceptions."
              />
            ) : (
              data.unresolvedAlerts.map((alert) => {
                const AlertIcon =
                  ALERT_ICON_MAP[alert.alertType as keyof typeof ALERT_ICON_MAP] ??
                  AlertTriangle;

                return (
                  <article
                    key={alert.id}
                    className="space-y-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 p-3.5"
                  >
                    <div className="flex items-start gap-3">
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-white dark:bg-slate-900 text-(--frappe-primary)">
                        <AlertIcon className="size-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <strong className="block text-xs font-bold text-slate-800 dark:text-slate-100">
                          {ALERT_LABEL_MAP[alert.alertType] ?? alert.alertType}
                        </strong>
                        <p className="text-[10.5px] text-slate-500 dark:text-slate-400">{alert.user.name}</p>
                      </div>
                      <Badge tone={HIGH_RISK_ALERTS.has(alert.alertType) ? "danger" : "warning"}>
                        {HIGH_RISK_ALERTS.has(alert.alertType) ? "High risk" : "Needs action"}
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300">{alert.message}</p>
                    <dl className="grid grid-cols-2 gap-2 text-[10.5px]">
                      <div>
                        <dt className="font-bold uppercase text-slate-400 dark:text-slate-500">Raised</dt>
                        <dd className="text-slate-600 dark:text-slate-300">{new Date(alert.createdAt).toLocaleString()}</dd>
                      </div>
                      <div>
                        <dt className="font-bold uppercase text-slate-400 dark:text-slate-500">Last known point</dt>
                        <dd className="text-slate-600 dark:text-slate-300">
                          {alert.lastKnownLat != null && alert.lastKnownLng != null
                            ? `${alert.lastKnownLat.toFixed(4)}, ${alert.lastKnownLng.toFixed(4)}`
                            : "No coordinate recorded"}
                        </dd>
                      </div>
                    </dl>
                  </article>
                );
              })
            )}
          </div>
        </Section>

        <Section>
          <SectionHeader
            eyebrow="Signal intelligence"
            title="Tracking health model"
            description="Model the core controls used in mature fleet and workforce platforms: coverage, freshness, and exception mix."
          />
          <div className="space-y-2.5">
            {alertTypeBreakdown.map((item) => (
              <article
                key={item.label}
                className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 p-3.5"
              >
                <div>
                  <strong className="block text-sm font-bold text-slate-800 dark:text-slate-100">{item.value}</strong>
                  <p className="text-[10.5px] text-slate-500 dark:text-slate-400">{item.label}</p>
                </div>
                <span className="text-[10.5px] font-bold text-slate-400 dark:text-slate-500">
                  {data.unresolvedAlerts.length > 0 ? "Open now" : "Clear"}
                </span>
              </article>
            ))}
            <article className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 p-3.5">
              <div>
                <strong className="block text-sm font-bold text-slate-800 dark:text-slate-100">{offlineCount}</strong>
                <p className="text-[10.5px] text-slate-500 dark:text-slate-400">Signal-lost employees</p>
              </div>
              <span className="text-[10.5px] font-bold text-slate-400 dark:text-slate-500">Escalate if still offline after shift rules</span>
            </article>
            <article className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 p-3.5">
              <div>
                <strong className="block text-sm font-bold text-slate-800 dark:text-slate-100">{data.faceEnrollmentCount}</strong>
                <p className="text-[10.5px] text-slate-500 dark:text-slate-400">Identity-secured users</p>
              </div>
              <span className="text-[10.5px] font-bold text-slate-400 dark:text-slate-500">Supports attendance and field-visit trust</span>
            </article>
          </div>
        </Section>
      </div>

      <Section>
        <SectionHeader
          eyebrow="Live workforce feed"
          title="Employee movement and session control"
          description="Search active personnel, isolate stale or high-risk sessions, and review the freshest coordinate attached to each check-in."
        />

        <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_14rem]">
          <FieldWrap label="Search employee">
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by employee or designation"
              className={inputClass}
            />
          </FieldWrap>
          <FieldWrap label="Filter status">
            <NativeSelect
              value={filterStatus}
              onChange={(event) => setFilterStatus(event.target.value as FilterStatus)}
              className={selectClass}
            >
              <option value="all">All sessions</option>
              <option value="live">Live tracking</option>
              <option value="stale">Stale heartbeat</option>
              <option value="offline">Signal lost</option>
              <option value="checked-in">Checked in only</option>
              <option value="alert">With alerts</option>
              <option value="on-duty">On duty</option>
            </NativeSelect>
          </FieldWrap>
        </div>

        <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                  <th className="px-4 py-2.5">Employee</th>
                  <th className="px-4 py-2.5">Tracking state</th>
                  <th className="px-4 py-2.5">Last heartbeat</th>
                  <th className="px-4 py-2.5">Coordinate</th>
                  <th className="px-4 py-2.5">Session posture</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredRows.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center font-medium text-slate-400 dark:text-slate-500">
                      No employees match the current tracking filter.
                    </td>
                  </tr>
                ) : (
                  filteredRows.map((row) => (
                    <tr key={row.id}>
                      <td className="px-4 py-3">
                        <Person
                          name={row.name}
                          secondary={
                            <>
                              {row.designation}
                              {row.onDutyTrip ? " • On duty" : ""}
                            </>
                          }
                        />
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1.5 font-bold text-slate-700 dark:text-slate-200">
                          <span className={`size-2 rounded-full ${STATUS_DOT_CLASS[row.status]}`} aria-hidden="true" />
                          {getStatusLabel(row.status)}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <strong className="block text-slate-800 dark:text-slate-100">{formatMinutesAgo(row.lastUpdateMinutes)}</strong>
                        <span className="text-slate-500 dark:text-slate-400">
                          Check-in {new Date(row.checkInAt).toLocaleTimeString()}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <strong className="block font-mono text-slate-800 dark:text-slate-100">{formatCoordinates(row.lastPoint)}</strong>
                        <span className="text-slate-500 dark:text-slate-400">
                          {row.trackingSession
                            ? `Session age ${formatMinutesAgo(row.sessionAgeMinutes)}`
                            : "Waiting for first tracking session"}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <strong className="block text-slate-800 dark:text-slate-100">
                          {row.alerts.length > 0
                            ? `${row.alerts.length} alert${row.alerts.length === 1 ? "" : "s"}`
                            : "No active alert"}
                        </strong>
                        <span className="text-slate-500 dark:text-slate-400">
                          {row.onDutyTrip
                            ? row.onDutyTrip.purpose || row.onDutyTrip.reason
                            : "Attendance-linked tracking"}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </Section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Section>
          <SectionHeader
            eyebrow="On-duty missions"
            title="Field trip command board"
            description="Keep travel purpose, last waypoint, and live status visible while employees are outside standard attendance zones."
          />
          <div className="space-y-3">
            {data.activeOnDutyTrips.length === 0 ? (
              <EmptyState
                icon={<Route className="size-4" aria-hidden="true" />}
                title="No active on-duty movement"
                message="When field visits start, they will appear here with the latest trip-linked coordinate."
              />
            ) : (
              data.activeOnDutyTrips.map((trip) => {
                const lastPoint = trip.trackingSessions[0]?.locationPoints[0];
                const lastSeenMinutes = getMinutesAgo(lastPoint?.timestamp);
                return (
                  <article
                    key={trip.id}
                    className="space-y-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 p-3.5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <Person name={trip.user.name} secondary={trip.user.designation || "Field assignment"} />
                      <Badge tone={lastSeenMinutes != null && lastSeenMinutes <= 15 ? "success" : "warning"}>
                        {lastSeenMinutes != null && lastSeenMinutes <= 15 ? "Live route" : "Awaiting fresh ping"}
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-700 dark:text-slate-200">{trip.purpose || trip.reason}</p>
                    <div className="grid grid-cols-3 gap-2 text-[10.5px]">
                      <div>
                        <span className="block font-bold uppercase text-slate-400 dark:text-slate-500">Started</span>
                        <strong className="text-slate-700 dark:text-slate-200">{new Date(trip.startedAt).toLocaleString()}</strong>
                      </div>
                      <div>
                        <span className="block font-bold uppercase text-slate-400 dark:text-slate-500">Last point</span>
                        <strong className="font-mono text-slate-700 dark:text-slate-200">{formatCoordinates(lastPoint)}</strong>
                      </div>
                      <div>
                        <span className="block font-bold uppercase text-slate-400 dark:text-slate-500">Last seen</span>
                        <strong className="text-slate-700 dark:text-slate-200">{formatMinutesAgo(lastSeenMinutes)}</strong>
                      </div>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </Section>

        <Section>
          <SectionHeader
            eyebrow="Governance"
            title="Advanced tracking controls"
            description="Frame the program around the same control pillars used by mature ERP and telematics products."
          />
          <div className="grid grid-cols-1 gap-3">
            <article className="flex items-start gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 p-3.5">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white dark:bg-slate-900 text-(--frappe-primary)">
                <MapPinned className="size-4" aria-hidden="true" />
              </span>
              <div>
                <strong className="block text-xs font-bold text-slate-800 dark:text-slate-100">Geofence readiness</strong>
                <p className="mt-0.5 text-[10.5px] leading-relaxed text-slate-500 dark:text-slate-400">
                  Use attendance sites, branch locations, and on-duty destinations as policy zones for entry, exit, and dwell alerts.
                </p>
              </div>
            </article>
            <article className="flex items-start gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 p-3.5">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white dark:bg-slate-900 text-(--frappe-primary)">
                <Shield className="size-4" aria-hidden="true" />
              </span>
              <div>
                <strong className="block text-xs font-bold text-slate-800 dark:text-slate-100">Integrity monitoring</strong>
                <p className="mt-0.5 text-[10.5px] leading-relaxed text-slate-500 dark:text-slate-400">
                  Separate signal issues from deliberate bypass attempts like mock GPS, app closure, or permission revocation.
                </p>
              </div>
            </article>
            <article className="flex items-start gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 p-3.5">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white dark:bg-slate-900 text-(--frappe-primary)">
                <Fingerprint className="size-4" aria-hidden="true" />
              </span>
              <div>
                <strong className="block text-xs font-bold text-slate-800 dark:text-slate-100">Identity assurance</strong>
                <p className="mt-0.5 text-[10.5px] leading-relaxed text-slate-500 dark:text-slate-400">
                  Combine face enrollment, check-in, and route evidence so managers can trust location-linked attendance.
                </p>
              </div>
            </article>
          </div>

          <div className="mt-4 space-y-1 text-[10.5px] text-slate-500 dark:text-slate-400">
            <p>{data.faceEnrollmentCount} employees have active face authentication.</p>
            <p>{alertImpactedCount} employees currently appear in the exception queue.</p>
          </div>

          <div className="mt-4">
            <Button type="button" variant="outline" onClick={fetchData}>
              Refresh governance snapshot
            </Button>
          </div>
        </Section>
      </div>
    </div>
  );
}
