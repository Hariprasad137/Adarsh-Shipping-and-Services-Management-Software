"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Check,
  CircleDollarSign,
  Clock3,
  CreditCard,
  Fuel,
  Gauge,
  History,
  Loader2,
  MapPinned,
  RefreshCw,
  Route,
  Settings,
  WalletCards,
  X,
} from "lucide-react";
import { toast } from "@/modules/notifications/client";
import { Button } from "@/components/ui/button";
import { WorkspaceDialogLayer } from "@/components/layout/workspace-dialog";
import {
  OperationalDataTable,
  OperationalDataTableActions,
  OperationalDataTableFooter,
  OperationalDataTableHeader,
  OperationalDataTableWrap,
  OperationalPrimaryCell,
  OperationalStatus,
  OperationalTable,
  OperationalTableCell,
  OperationalTableEmpty,
  OperationalTableHead,
} from "@/components/data-display/operational-data-table";
import { NativeSelect } from "@/components/ui/native-select";
import { ListPagination, paginate } from "@/components/data-display/list-pagination";

type ReimbursementClaim = {
  id: string;
  distanceKm: number;
  ratePerKm: number;
  amount: number;
  status: string;
  createdAt: string;
  approvedAt?: string;
  paidAt?: string;
  rejectedReason?: string;
  notes?: string;
  user: { id: string; name: string; email: string };
  onDutyRequest: {
    id: string;
    fromDate: string;
    toDate: string;
    purpose?: string;
    totalDistanceKm?: number;
  };
};

type ReimbursementPolicy = {
  id?: string;
  ratePerKm: number;
  currency?: string;
  effectiveFrom?: string;
  effectiveTo?: string | null;
  isActive?: boolean;
  createdAt?: string;
};

type ReimbursementView = "overview" | "queue" | "policy";
type ClaimFilter =
  | "all"
  | "PENDING"
  | "APPROVED"
  | "PAID"
  | "REJECTED"
  | "awaiting-payment"
  | "aged";

type BadgeTone = "success" | "danger" | "warning" | "accent" | "neutral";
type AlertTone = "success" | "warning" | "danger";
type OperationalTone = "warning" | "info" | "success" | "danger" | "neutral";

const AUTO_REFRESH_MS = 60_000;
const AGED_PENDING_DAYS = 3;

const cardClass =
  "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs";

const selectClass =
  "h-9 w-full min-w-0 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 outline-none focus:border-(--frappe-primary) focus:ring-2 focus:ring-(--frappe-primary-soft)";

const inputClass =
  "h-9 w-full min-w-0 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 outline-none focus:border-(--frappe-primary) focus:ring-2 focus:ring-(--frappe-primary-soft)";

const textareaClass =
  "w-full resize-y rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 outline-none focus:border-(--frappe-primary) focus:ring-2 focus:ring-(--frappe-primary-soft)";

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
  danger:
    "border-rose-300/60 bg-rose-50 text-rose-700 dark:bg-rose-950/20 dark:text-rose-300",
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

function FieldWrap({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="flex min-w-0 flex-col gap-1 text-xs font-bold text-slate-500 dark:text-slate-400">
      <span>{label}</span>
      {children}
      {hint ? (
        <span className="text-[10.5px] font-medium text-slate-400 dark:text-slate-500">
          {hint}
        </span>
      ) : null}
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

function Person({ name, secondary }: { name: string; secondary?: string }) {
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

function formatCurrency(value: number, currency = "INR") {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(value);
}

function formatDate(value?: string | null, options?: Intl.DateTimeFormatOptions) {
  if (!value) return "Not recorded";
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    ...(options ?? {}),
  }).format(new Date(value));
}

function formatDateTime(value?: string | null) {
  if (!value) return "Not recorded";
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function formatDistance(value: number) {
  return `${value.toFixed(value % 1 === 0 ? 0 : 1)} km`;
}

function getClaimPurpose(claim: ReimbursementClaim) {
  return claim.onDutyRequest.purpose?.trim() || "Field movement reimbursement";
}

function getStatusVariant(status: string): BadgeTone {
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

function getStatusTone(status: string): OperationalTone {
  switch (status) {
    case "PENDING":
      return "warning";
    case "APPROVED":
      return "info";
    case "PAID":
      return "success";
    case "REJECTED":
      return "danger";
    default:
      return "neutral";
  }
}

function getClaimAgeDays(createdAt: string) {
  const ageMs = Date.now() - new Date(createdAt).getTime();
  return Math.max(0, Math.floor(ageMs / 86_400_000));
}

function matchesClaimFilter(claim: ReimbursementClaim, filter: ClaimFilter) {
  if (filter === "all") return true;
  if (filter === "awaiting-payment") return claim.status === "APPROVED";
  if (filter === "aged") {
    return claim.status === "PENDING" && getClaimAgeDays(claim.createdAt) >= AGED_PENDING_DAYS;
  }
  return claim.status === filter;
}

function ViewTab({
  active,
  label,
  onClick,
}: {
  active: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={`rounded-lg px-3.5 py-1.5 text-xs font-bold whitespace-nowrap transition-colors ${
        active
          ? "bg-(--frappe-primary) text-white"
          : "text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
      }`}
    >
      {label}
    </button>
  );
}

export function ReimbursementAdminView() {
  const [claims, setClaims] = useState<ReimbursementClaim[]>([]);
  const [currentRate, setCurrentRate] = useState<ReimbursementPolicy | null>(null);
  const [policyHistory, setPolicyHistory] = useState<ReimbursementPolicy[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [activeView, setActiveView] = useState<ReimbursementView>("overview");
  const [claimFilter, setClaimFilter] = useState<ClaimFilter>("all");
  const [query, setQuery] = useState("");
  const [selectedClaimId, setSelectedClaimId] = useState<string>("");
  const [showRateModal, setShowRateModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [newRate, setNewRate] = useState("");
  const [rejectReason, setRejectReason] = useState("");
  const [claimPendingRejection, setClaimPendingRejection] =
    useState<ReimbursementClaim | null>(null);
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(25);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const [claimsRes, rateRes, historyRes] = await Promise.all([
        fetch("/api/hrms/reimbursement"),
        fetch("/api/hrms/reimbursement?type=rate"),
        fetch("/api/hrms/reimbursement?type=history"),
      ]);

      const [claimsJson, rateJson, historyJson] = await Promise.all([
        claimsRes.json(),
        rateRes.json(),
        historyRes.json(),
      ]);

      if (!claimsJson.ok) {
        throw new Error(claimsJson.error || "Failed to load reimbursement claims");
      }

      if (!rateJson.ok) {
        throw new Error(rateJson.error || "Failed to load reimbursement policy");
      }

      if (!historyJson.ok) {
        throw new Error(historyJson.error || "Failed to load reimbursement history");
      }

      const nextClaims = claimsJson.data as ReimbursementClaim[];
      const nextRate = rateJson.data as ReimbursementPolicy;
      const nextHistory = historyJson.data as ReimbursementPolicy[];

      setClaims(nextClaims);
      setCurrentRate(nextRate);
      setPolicyHistory(nextHistory);
      setSelectedClaimId((current) => {
        if (current && nextClaims.some((claim) => claim.id === current)) {
          return current;
        }
        return nextClaims[0]?.id ?? "";
      });
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Failed to load reimbursement workspace";
      setErrorMessage(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timeout = window.setTimeout(fetchData, 0);
    const interval = window.setInterval(fetchData, AUTO_REFRESH_MS);

    return () => {
      window.clearTimeout(timeout);
      window.clearInterval(interval);
    };
  }, [fetchData]);

  const filteredClaims = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    return claims.filter((claim) => {
      const matchesQuery =
        normalizedQuery.length === 0 ||
        claim.user.name.toLowerCase().includes(normalizedQuery) ||
        claim.user.email.toLowerCase().includes(normalizedQuery) ||
        getClaimPurpose(claim).toLowerCase().includes(normalizedQuery) ||
        claim.onDutyRequest.id.toLowerCase().includes(normalizedQuery);

      return matchesQuery && matchesClaimFilter(claim, claimFilter);
    });
  }, [claimFilter, claims, query]);

  const { totalPages, currentPage, paginated: paginatedClaims } = paginate(
    filteredClaims,
    page,
    rowsPerPage,
  );

  const selectedClaim =
    filteredClaims.find((claim) => claim.id === selectedClaimId) ||
    claims.find((claim) => claim.id === selectedClaimId) ||
    null;

  const pendingClaims = claims.filter((claim) => claim.status === "PENDING");
  const approvedClaims = claims.filter((claim) => claim.status === "APPROVED");
  const paidClaims = claims.filter((claim) => claim.status === "PAID");
  const rejectedClaims = claims.filter((claim) => claim.status === "REJECTED");
  const agedPendingClaims = pendingClaims.filter(
    (claim) => getClaimAgeDays(claim.createdAt) >= AGED_PENDING_DAYS,
  );
  const distanceTotal = claims.reduce((sum, claim) => sum + claim.distanceKm, 0);
  const pendingAmount = pendingClaims.reduce((sum, claim) => sum + claim.amount, 0);
  const approvedAmount = approvedClaims.reduce((sum, claim) => sum + claim.amount, 0);
  const paidAmount = paidClaims.reduce((sum, claim) => sum + claim.amount, 0);
  const rejectionWithoutReason = rejectedClaims.filter(
    (claim) => !claim.rejectedReason?.trim(),
  ).length;
  const distinctRates = Array.from(
    new Set(claims.map((claim) => claim.ratePerKm.toFixed(2))),
  ).length;
  const currentCurrency = currentRate?.currency || policyHistory[0]?.currency || "INR";
  const averageDistance =
    claims.length > 0 ? distanceTotal / claims.length : 0;
  const averageClaimValue =
    claims.length > 0
      ? claims.reduce((sum, claim) => sum + claim.amount, 0) / claims.length
      : 0;
  const syntheticCurrentPolicy =
    policyHistory.length === 0 && currentRate
      ? [
          {
            ...currentRate,
            isActive: true,
          },
        ]
      : [];
  const visiblePolicyHistory = policyHistory.length > 0 ? policyHistory : syntheticCurrentPolicy;

  const queueAlertVariant: AlertTone =
    agedPendingClaims.length > 0 || rejectionWithoutReason > 0 ? "warning" : "success";

  const handleAction = async (
    claimId: string,
    action: "approve" | "reject" | "pay",
    reason?: string,
  ) => {
    setSubmitting(true);
    try {
      const response = await fetch("/api/hrms/reimbursement", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, claimId, reason }),
      });
      const json = await response.json();
      if (!json.ok) {
        throw new Error(json.error || "Action failed");
      }

      toast.success(
        action === "approve"
          ? "Claim approved."
          : action === "pay"
            ? "Claim marked as paid."
            : "Claim rejected.",
      );

      if (action === "reject") {
        setRejectReason("");
        setShowRejectModal(false);
        setClaimPendingRejection(null);
      }

      await fetchData();
    } catch (error) {
      const message = error instanceof Error ? error.message : "Action failed";
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateRate = async () => {
    const rate = Number.parseFloat(newRate);
    if (Number.isNaN(rate) || rate <= 0) {
      toast.error("Enter a valid reimbursement rate.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/hrms/reimbursement", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "update_rate", ratePerKm: rate }),
      });
      const json = await response.json();
      if (!json.ok) {
        throw new Error(json.error || "Failed to update reimbursement rate");
      }

      toast.success("Fuel reimbursement policy updated.");
      setNewRate("");
      setShowRateModal(false);
      await fetchData();
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to update reimbursement rate";
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading && claims.length === 0 && !currentRate) {
    return (
      <div className={`flex flex-col items-center gap-2 p-12 text-center ${cardClass}`}>
        <RefreshCw className="size-5 animate-spin text-(--frappe-primary)" />
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Loading reimbursement claims, payout posture, and active mileage policy.
        </p>
      </div>
    );
  }

  if (errorMessage && claims.length === 0 && !currentRate) {
    return (
      <div className={`flex flex-col items-center gap-3 p-12 text-center ${cardClass}`}>
        <AlertTriangle className="size-5 text-rose-500" />
        <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">{errorMessage}</p>
        <Button type="button" variant="outline" onClick={fetchData}>
          Retry
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <MetricTile
          icon={<Clock3 className="size-4" aria-hidden="true" />}
          label="Pending review"
          value={pendingClaims.length}
          detail={`${formatCurrency(pendingAmount, currentCurrency)} waiting for approval`}
        />
        <MetricTile
          icon={<WalletCards className="size-4" aria-hidden="true" />}
          label="Awaiting payout"
          value={approvedClaims.length}
          detail={`${formatCurrency(approvedAmount, currentCurrency)} approved but unpaid`}
        />
        <MetricTile
          icon={<CircleDollarSign className="size-4" aria-hidden="true" />}
          label="Paid this ledger"
          value={paidClaims.length}
          detail={`${formatCurrency(paidAmount, currentCurrency)} already disbursed`}
        />
        <MetricTile
          icon={<Route className="size-4" aria-hidden="true" />}
          label="Tracked distance"
          value={formatDistance(distanceTotal)}
          detail={`Average ${formatDistance(averageDistance)} per claim`}
        />
        <MetricTile
          icon={<Settings className="size-4" aria-hidden="true" />}
          label="Active rate"
          value={currentRate ? formatCurrency(currentRate.ratePerKm, currentCurrency) : "—"}
          detail={`${visiblePolicyHistory.length} policy version${visiblePolicyHistory.length === 1 ? "" : "s"} on record`}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricTile
          icon={<Fuel className="size-4" aria-hidden="true" />}
          label="Claims processed"
          value={claims.length}
          detail={`${rejectedClaims.length} rejected, ${paidClaims.length} paid`}
        />
        <MetricTile
          icon={<Gauge className="size-4" aria-hidden="true" />}
          label="Aged pending queue"
          value={agedPendingClaims.length}
          detail={`Claims waiting ${AGED_PENDING_DAYS}+ days for a decision`}
        />
        <MetricTile
          icon={<History className="size-4" aria-hidden="true" />}
          label="Rate variations used"
          value={distinctRates}
          detail={
            distinctRates > 1
              ? "Historic claims exist under more than one mileage policy."
              : "All visible claims use the same mileage policy."
          }
        />
        <MetricTile
          icon={<CreditCard className="size-4" aria-hidden="true" />}
          label="Average claim value"
          value={formatCurrency(averageClaimValue, currentCurrency)}
          detail="Useful for spotting exceptions and policy drift"
        />
      </div>

      <Section>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
          <div>
            <SectionHeader
              eyebrow="01"
              title="Fuel reimbursement control centre"
              description="Frame mileage claims like a mature ERP desk: capture tracked trip evidence, review policy-calculated claims, isolate aged exceptions, and release approved payouts from one connected workspace."
              actions={
                <>
                  <Button type="button" variant="outline" onClick={fetchData} disabled={loading}>
                    <RefreshCw className="size-4" aria-hidden="true" />
                    <span className="whitespace-nowrap">Refresh</span>
                  </Button>
                  <Button type="button" variant="outline" onClick={() => setShowRateModal(true)}>
                    <Settings className="size-4" aria-hidden="true" />
                    <span className="whitespace-nowrap">Update rate</span>
                  </Button>
                </>
              }
            />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <article className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 p-3.5">
                <p className="text-[10px] font-bold uppercase text-slate-400 dark:text-slate-500">
                  Policy-led calculation
                </p>
                <strong className="mt-1 block text-sm font-bold text-slate-800 dark:text-slate-100">
                  {currentRate
                    ? `${formatCurrency(currentRate.ratePerKm, currentCurrency)}/km`
                    : "Waiting for policy"}
                </strong>
                <span className="mt-1 block text-[10.5px] text-slate-500 dark:text-slate-400">
                  Claims inherit the active rate snapshot at submission time.
                </span>
              </article>
              <article className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 p-3.5">
                <p className="text-[10px] font-bold uppercase text-slate-400 dark:text-slate-500">
                  Approval pressure
                </p>
                <strong className="mt-1 block text-sm font-bold text-slate-800 dark:text-slate-100">
                  {agedPendingClaims.length}
                </strong>
                <span className="mt-1 block text-[10.5px] text-slate-500 dark:text-slate-400">
                  {agedPendingClaims.length > 0
                    ? "Older pending claims should be reviewed before the next payout cycle."
                    : "No delayed approvals are currently blocking payout readiness."}
                </span>
              </article>
              <article className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 p-3.5">
                <p className="text-[10px] font-bold uppercase text-slate-400 dark:text-slate-500">
                  Payout readiness
                </p>
                <strong className="mt-1 block text-sm font-bold text-slate-800 dark:text-slate-100">
                  {formatCurrency(approvedAmount, currentCurrency)}
                </strong>
                <span className="mt-1 block text-[10.5px] text-slate-500 dark:text-slate-400">
                  {approvedClaims.length} claim{approvedClaims.length === 1 ? "" : "s"} are ready to move into payment confirmation.
                </span>
              </article>
            </div>
          </div>

          <div className="flex flex-wrap content-start gap-1.5 lg:flex-col">
            <Badge tone="accent">GPS-backed distance</Badge>
            <Badge tone={agedPendingClaims.length > 0 ? "warning" : "success"}>
              {agedPendingClaims.length > 0
                ? `${agedPendingClaims.length} aged approvals`
                : "Approval queue healthy"}
            </Badge>
            <Badge tone={approvedClaims.length > 0 ? "accent" : "neutral"}>
              {approvedClaims.length > 0
                ? `${approvedClaims.length} ready for payout`
                : "No payout batch pending"}
            </Badge>
            <Badge tone={rejectionWithoutReason > 0 ? "warning" : "neutral"}>
              {rejectionWithoutReason > 0
                ? `${rejectionWithoutReason} rejected without reason`
                : "Decision notes aligned"}
            </Badge>
          </div>
        </div>

        <div className="mt-4">
          <Alert tone={queueAlertVariant}>
            {agedPendingClaims.length > 0 || rejectionWithoutReason > 0
              ? `Queue discipline needs attention: ${agedPendingClaims.length} claim${agedPendingClaims.length === 1 ? "" : "s"} have been pending for ${AGED_PENDING_DAYS}+ days, and ${rejectionWithoutReason} rejected claim${rejectionWithoutReason === 1 ? "" : "s"} do not carry a reason.`
              : "The reimbursement desk is operating cleanly. Claims are moving through approval and payout without visible governance gaps."}
          </Alert>
        </div>

        <div className="mt-4 flex flex-wrap gap-1 border-t border-slate-200 dark:border-slate-800 pt-4" role="tablist" aria-label="Reimbursement views">
          <ViewTab active={activeView === "overview"} label="Overview" onClick={() => setActiveView("overview")} />
          <ViewTab active={activeView === "queue"} label="Review queue" onClick={() => setActiveView("queue")} />
          <ViewTab active={activeView === "policy"} label="Policy & payout" onClick={() => setActiveView("policy")} />
        </div>
      </Section>

      {activeView === "overview" ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="flex flex-col gap-6">
            <Section>
              <SectionHeader
                eyebrow="Operations"
                title="Reimbursement command board"
                description="Separate review, release, and exception work so finance and HR can clear the queue faster."
              />

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <article className="space-y-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 p-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <strong className="block text-xs font-bold text-slate-800 dark:text-slate-100">
                        Pending approvals
                      </strong>
                      <p className="text-[10.5px] text-slate-500 dark:text-slate-400">
                        Manager or admin decisions needed
                      </p>
                    </div>
                    <Badge tone="warning">{pendingClaims.length} open</Badge>
                  </div>
                  <p className="text-lg font-bold text-slate-800 dark:text-slate-100">
                    {formatCurrency(pendingAmount, currentCurrency)}
                  </p>
                  <span className="block text-[10.5px] text-slate-500 dark:text-slate-400">
                    {agedPendingClaims.length > 0
                      ? `${agedPendingClaims.length} claim${agedPendingClaims.length === 1 ? "" : "s"} are outside the preferred decision window.`
                      : "No pending claim is currently aging beyond the preferred window."}
                  </span>
                </article>

                <article className="space-y-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 p-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <strong className="block text-xs font-bold text-slate-800 dark:text-slate-100">
                        Approved for payout
                      </strong>
                      <p className="text-[10.5px] text-slate-500 dark:text-slate-400">
                        Finance can close these next
                      </p>
                    </div>
                    <Badge tone="accent">{approvedClaims.length} ready</Badge>
                  </div>
                  <p className="text-lg font-bold text-slate-800 dark:text-slate-100">
                    {formatCurrency(approvedAmount, currentCurrency)}
                  </p>
                  <span className="block text-[10.5px] text-slate-500 dark:text-slate-400">
                    Move approved claims to paid status once reimbursement has been released.
                  </span>
                </article>

                <article className="space-y-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 p-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <strong className="block text-xs font-bold text-slate-800 dark:text-slate-100">
                        Rejected or policy exceptions
                      </strong>
                      <p className="text-[10.5px] text-slate-500 dark:text-slate-400">
                        Needs communication hygiene
                      </p>
                    </div>
                    <Badge tone={rejectedClaims.length > 0 ? "danger" : "neutral"}>
                      {rejectedClaims.length} rejected
                    </Badge>
                  </div>
                  <p className="text-lg font-bold text-slate-800 dark:text-slate-100">
                    {rejectionWithoutReason}
                  </p>
                  <span className="block text-[10.5px] text-slate-500 dark:text-slate-400">
                    Rejections should explain what the claimant must fix before resubmission.
                  </span>
                </article>
              </div>
            </Section>

            <Section>
              <SectionHeader
                eyebrow="Selected claim"
                title="Review detail and decision timeline"
                description="Use one claim-focused workbench to validate trip purpose, rate snapshot, approval stage, and payment readiness."
              />

              {selectedClaim ? (
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <Person
                      name={selectedClaim.user.name}
                      secondary={`${selectedClaim.user.email} • ${getClaimPurpose(selectedClaim)}`}
                    />
                    <Badge tone={getStatusVariant(selectedClaim.status)}>{selectedClaim.status}</Badge>
                  </div>

                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <div>
                      <span className="block text-[10px] font-bold uppercase text-slate-400 dark:text-slate-500">
                        Distance
                      </span>
                      <strong className="text-xs text-slate-800 dark:text-slate-100">
                        {formatDistance(selectedClaim.distanceKm)}
                      </strong>
                    </div>
                    <div>
                      <span className="block text-[10px] font-bold uppercase text-slate-400 dark:text-slate-500">
                        Rate snapshot
                      </span>
                      <strong className="text-xs text-slate-800 dark:text-slate-100">
                        {formatCurrency(selectedClaim.ratePerKm, currentCurrency)}/km
                      </strong>
                    </div>
                    <div>
                      <span className="block text-[10px] font-bold uppercase text-slate-400 dark:text-slate-500">
                        Claim amount
                      </span>
                      <strong className="text-xs text-slate-800 dark:text-slate-100">
                        {formatCurrency(selectedClaim.amount, currentCurrency)}
                      </strong>
                    </div>
                    <div>
                      <span className="block text-[10px] font-bold uppercase text-slate-400 dark:text-slate-500">
                        Trip window
                      </span>
                      <strong className="text-xs text-slate-800 dark:text-slate-100">
                        {formatDate(selectedClaim.onDutyRequest.fromDate)} to{" "}
                        {formatDate(selectedClaim.onDutyRequest.toDate)}
                      </strong>
                    </div>
                  </div>

                  <div className="relative ml-3 space-y-4 border-l border-slate-200 dark:border-slate-800 pl-6 text-xs">
                    <div>
                      <strong className="block font-bold text-slate-800 dark:text-slate-100">Submitted</strong>
                      <p className="text-slate-500 dark:text-slate-400">{formatDateTime(selectedClaim.createdAt)}</p>
                    </div>
                    <div>
                      <strong className="block font-bold text-slate-800 dark:text-slate-100">Approved</strong>
                      <p className="text-slate-500 dark:text-slate-400">{formatDateTime(selectedClaim.approvedAt)}</p>
                    </div>
                    <div>
                      <strong className="block font-bold text-slate-800 dark:text-slate-100">Paid</strong>
                      <p className="text-slate-500 dark:text-slate-400">{formatDateTime(selectedClaim.paidAt)}</p>
                    </div>
                  </div>

                  {selectedClaim.rejectedReason ? (
                    <Alert tone="warning">Rejection reason: {selectedClaim.rejectedReason}</Alert>
                  ) : null}

                  <div className="flex items-center gap-2">
                    {selectedClaim.status === "PENDING" ? (
                      <>
                        <Button
                          type="button"
                          onClick={() => handleAction(selectedClaim.id, "approve")}
                          disabled={submitting}
                        >
                          <Check className="size-4" aria-hidden="true" />
                          Approve claim
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => {
                            setClaimPendingRejection(selectedClaim);
                            setRejectReason(selectedClaim.rejectedReason || "");
                            setShowRejectModal(true);
                          }}
                          disabled={submitting}
                        >
                          <X className="size-4" aria-hidden="true" />
                          Reject with note
                        </Button>
                      </>
                    ) : null}
                    {selectedClaim.status === "APPROVED" ? (
                      <Button
                        type="button"
                        onClick={() => handleAction(selectedClaim.id, "pay")}
                        disabled={submitting}
                      >
                        <CircleDollarSign className="size-4" aria-hidden="true" />
                        Mark payout complete
                      </Button>
                    ) : null}
                  </div>
                </div>
              ) : (
                <EmptyState
                  icon={<MapPinned className="size-4" aria-hidden="true" />}
                  title="No claim selected"
                  message="Choose a claim from the queue to review its timeline and take action."
                />
              )}
            </Section>
          </div>

          <aside className="flex flex-col gap-6">
            <Section>
              <SectionHeader
                eyebrow="Policy"
                title="Current mileage policy"
                description="The active rate is snapped into each claim when it is created."
              />
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 p-3.5">
                <strong className="block text-sm font-bold text-slate-800 dark:text-slate-100">
                  {currentRate
                    ? `${formatCurrency(currentRate.ratePerKm, currentCurrency)}/km`
                    : "Policy not configured"}
                </strong>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Effective {formatDate(currentRate?.effectiveFrom || currentRate?.createdAt)}
                </p>
                <span className="mt-1 block text-[10.5px] text-slate-400 dark:text-slate-500">
                  Advanced ERP reimbursement teams usually keep clear rate history so payout audits can explain why older trips use different values.
                </span>
              </div>
            </Section>

            <Section>
              <SectionHeader
                eyebrow="Governance"
                title="What this workspace now controls"
                description="Operational framing inspired by current mileage and expense workflows in tools like Zoho Expense."
              />
              <div className="space-y-2.5 text-xs text-slate-600 dark:text-slate-300">
                <p>Policy-calculated claims based on tracked on-duty distance and a stored per-kilometer rate.</p>
                <p>Approval queue separation between pending review, approved-for-payout, rejected, and fully paid claims.</p>
                <p>History-aware policy governance so finance can explain payout differences across older and newer trips.</p>
              </div>
            </Section>
          </aside>
        </div>
      ) : null}

      {activeView === "queue" ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <OperationalDataTable>
            <OperationalDataTableHeader
              eyebrow="Review queue"
              title="Claims workbench"
              actions={
                <OperationalDataTableActions>
                  <Button type="button" variant="outline" onClick={fetchData} disabled={loading}>
                    <RefreshCw className="size-4" aria-hidden="true" />
                    <span className="whitespace-nowrap">Refresh feed</span>
                  </Button>
                </OperationalDataTableActions>
              }
            >
              <p>
                Search claims, isolate payout-ready items, and keep older pending requests from getting buried.
              </p>
            </OperationalDataTableHeader>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_14rem]">
              <FieldWrap label="Search claim">
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Employee, email, purpose, or trip id"
                  className={inputClass}
                />
              </FieldWrap>
              <FieldWrap label="Queue focus">
                <NativeSelect
                  value={claimFilter}
                  onChange={(event) => setClaimFilter(event.target.value as ClaimFilter)}
                  className={selectClass}
                >
                  <option value="all">All claims</option>
                  <option value="PENDING">Pending approval</option>
                  <option value="awaiting-payment">Approved for payout</option>
                  <option value="PAID">Paid claims</option>
                  <option value="REJECTED">Rejected claims</option>
                  <option value="aged">Aged pending claims</option>
                </NativeSelect>
              </FieldWrap>
            </div>

            <OperationalDataTableWrap>
              <OperationalTable>
                <thead>
                  <tr>
                    <OperationalTableHead>Employee</OperationalTableHead>
                    <OperationalTableHead>Trip and claim</OperationalTableHead>
                    <OperationalTableHead>Distance</OperationalTableHead>
                    <OperationalTableHead>Rate</OperationalTableHead>
                    <OperationalTableHead>Amount</OperationalTableHead>
                    <OperationalTableHead>Status</OperationalTableHead>
                    <OperationalTableHead>Actions</OperationalTableHead>
                  </tr>
                </thead>
                <tbody>
                  {filteredClaims.length === 0 ? (
                    <OperationalTableEmpty colSpan={7}>
                      No reimbursement claims match the current queue filter.
                    </OperationalTableEmpty>
                  ) : (
                    paginatedClaims.map((claim) => (
                      <tr
                        key={claim.id}
                        className={claim.id === selectedClaimId ? "bg-(--frappe-primary-soft)" : ""}
                      >
                        <OperationalPrimaryCell
                          primary={claim.user.name}
                          secondary={claim.user.email}
                        />
                        <OperationalTableCell>
                          <div>
                            <strong className="block text-slate-800 dark:text-slate-100">
                              {getClaimPurpose(claim)}
                            </strong>
                            <small className="text-slate-500 dark:text-slate-400">
                              {formatDate(claim.onDutyRequest.fromDate)} to{" "}
                              {formatDate(claim.onDutyRequest.toDate)} • Filed{" "}
                              {getClaimAgeDays(claim.createdAt)} day
                              {getClaimAgeDays(claim.createdAt) === 1 ? "" : "s"} ago
                            </small>
                          </div>
                        </OperationalTableCell>
                        <OperationalTableCell>{formatDistance(claim.distanceKm)}</OperationalTableCell>
                        <OperationalTableCell>
                          {formatCurrency(claim.ratePerKm, currentCurrency)}/km
                        </OperationalTableCell>
                        <OperationalTableCell>
                          {formatCurrency(claim.amount, currentCurrency)}
                        </OperationalTableCell>
                        <OperationalTableCell>
                          <OperationalStatus tone={getStatusTone(claim.status)}>
                            {claim.status}
                          </OperationalStatus>
                        </OperationalTableCell>
                        <OperationalTableCell>
                          <div className="flex items-center gap-2">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => setSelectedClaimId(claim.id)}
                            >
                              Review
                            </Button>
                            {claim.status === "PENDING" ? (
                              <Button
                                type="button"
                                size="sm"
                                onClick={() => handleAction(claim.id, "approve")}
                                disabled={submitting}
                              >
                                Approve
                              </Button>
                            ) : null}
                          </div>
                        </OperationalTableCell>
                      </tr>
                    ))
                  )}
                </tbody>
              </OperationalTable>
            </OperationalDataTableWrap>

            <OperationalDataTableFooter
              summary={`${filteredClaims.length} of ${claims.length} claim${claims.length === 1 ? "" : "s"} visible`}
            />
            <ListPagination
              page={currentPage}
              totalPages={totalPages}
              totalItems={filteredClaims.length}
              rowsPerPage={rowsPerPage}
              onPageChange={setPage}
              onRowsPerPageChange={(value) => {
                setRowsPerPage(value);
                setPage(1);
              }}
              itemLabel="claims"
            />
          </OperationalDataTable>

          <aside>
            <Section>
              <SectionHeader
                eyebrow="Selected queue item"
                title={selectedClaim ? getClaimPurpose(selectedClaim) : "No claim selected"}
                description={
                  selectedClaim
                    ? `${selectedClaim.user.name} • ${formatDate(selectedClaim.createdAt)}`
                    : "Select a claim to inspect its route and decision context."
                }
              />

              {selectedClaim ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <span className="block text-[10px] font-bold uppercase text-slate-400 dark:text-slate-500">
                        Distance
                      </span>
                      <strong className="text-xs text-slate-800 dark:text-slate-100">
                        {formatDistance(selectedClaim.distanceKm)}
                      </strong>
                    </div>
                    <div>
                      <span className="block text-[10px] font-bold uppercase text-slate-400 dark:text-slate-500">
                        Amount
                      </span>
                      <strong className="text-xs text-slate-800 dark:text-slate-100">
                        {formatCurrency(selectedClaim.amount, currentCurrency)}
                      </strong>
                    </div>
                    <div>
                      <span className="block text-[10px] font-bold uppercase text-slate-400 dark:text-slate-500">
                        Status
                      </span>
                      <strong className="text-xs text-slate-800 dark:text-slate-100">
                        {selectedClaim.status}
                      </strong>
                    </div>
                    <div>
                      <span className="block text-[10px] font-bold uppercase text-slate-400 dark:text-slate-500">
                        Approved
                      </span>
                      <strong className="text-xs text-slate-800 dark:text-slate-100">
                        {formatDateTime(selectedClaim.approvedAt)}
                      </strong>
                    </div>
                  </div>

                  {selectedClaim.rejectedReason ? (
                    <Alert tone="warning">{selectedClaim.rejectedReason}</Alert>
                  ) : null}

                  <div className="flex items-center gap-2">
                    {selectedClaim.status === "PENDING" ? (
                      <>
                        <Button
                          type="button"
                          onClick={() => handleAction(selectedClaim.id, "approve")}
                          disabled={submitting}
                        >
                          <Check className="size-4" aria-hidden="true" />
                          Approve
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => {
                            setClaimPendingRejection(selectedClaim);
                            setRejectReason(selectedClaim.rejectedReason || "");
                            setShowRejectModal(true);
                          }}
                          disabled={submitting}
                        >
                          <X className="size-4" aria-hidden="true" />
                          Reject
                        </Button>
                      </>
                    ) : null}
                    {selectedClaim.status === "APPROVED" ? (
                      <Button
                        type="button"
                        onClick={() => handleAction(selectedClaim.id, "pay")}
                        disabled={submitting}
                      >
                        <CircleDollarSign className="size-4" aria-hidden="true" />
                        Mark paid
                      </Button>
                    ) : null}
                  </div>
                </div>
              ) : (
                <EmptyState
                  icon={<AlertTriangle className="size-4" aria-hidden="true" />}
                  title="Nothing selected"
                  message="Pick a claim from the queue to take action."
                />
              )}
            </Section>
          </aside>
        </div>
      ) : null}

      {activeView === "policy" ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="flex flex-col gap-6">
            <Section>
              <SectionHeader
                eyebrow="Policy governance"
                title="Mileage policy and payout framing"
                description="Current ERP expense tools usually separate policy setup from queue handling so rate changes stay auditable."
                actions={
                  <Button type="button" variant="outline" onClick={() => setShowRateModal(true)}>
                    <Settings className="size-4" aria-hidden="true" />
                    <span className="whitespace-nowrap">Change active rate</span>
                  </Button>
                }
              />

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <article className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 p-3.5">
                  <p className="text-[10px] font-bold uppercase text-slate-400 dark:text-slate-500">
                    Active mileage rate
                  </p>
                  <strong className="mt-1 block text-sm font-bold text-slate-800 dark:text-slate-100">
                    {currentRate
                      ? `${formatCurrency(currentRate.ratePerKm, currentCurrency)}/km`
                      : "Not configured"}
                  </strong>
                  <span className="mt-1 block text-[10.5px] text-slate-500 dark:text-slate-400">
                    Effective {formatDate(currentRate?.effectiveFrom || currentRate?.createdAt)}
                  </span>
                </article>
                <article className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 p-3.5">
                  <p className="text-[10px] font-bold uppercase text-slate-400 dark:text-slate-500">
                    Awaiting payout amount
                  </p>
                  <strong className="mt-1 block text-sm font-bold text-slate-800 dark:text-slate-100">
                    {formatCurrency(approvedAmount, currentCurrency)}
                  </strong>
                  <span className="mt-1 block text-[10.5px] text-slate-500 dark:text-slate-400">
                    {approvedClaims.length} approved claim{approvedClaims.length === 1 ? "" : "s"} ready for release confirmation
                  </span>
                </article>
                <article className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 p-3.5">
                  <p className="text-[10px] font-bold uppercase text-slate-400 dark:text-slate-500">
                    Historic policy versions
                  </p>
                  <strong className="mt-1 block text-sm font-bold text-slate-800 dark:text-slate-100">
                    {visiblePolicyHistory.length}
                  </strong>
                  <span className="mt-1 block text-[10.5px] text-slate-500 dark:text-slate-400">
                    Older claims can remain traceable to the rate that was active when they were filed.
                  </span>
                </article>
              </div>
            </Section>

            <Section>
              <SectionHeader
                eyebrow="Policy history"
                title="Rate timeline"
                description="Track how reimbursement policy evolved over time."
              />

              <div className="space-y-3">
                {visiblePolicyHistory.length === 0 ? (
                  <EmptyState
                    icon={<History className="size-4" aria-hidden="true" />}
                    title="No policy history yet"
                    message="The first rate update will create a stored audit trail for future claims."
                  />
                ) : (
                  visiblePolicyHistory.map((policy, index) => (
                    <article
                      key={policy.id || `${policy.ratePerKm}-${index}`}
                      className="space-y-1 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 p-3.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <strong className="text-sm font-bold text-slate-800 dark:text-slate-100">
                            {formatCurrency(policy.ratePerKm, policy.currency || currentCurrency)}/km
                          </strong>
                          <p className="text-[10.5px] text-slate-500 dark:text-slate-400">
                            Active from {formatDate(policy.effectiveFrom || policy.createdAt)}
                          </p>
                        </div>
                        <Badge tone={policy.isActive ? "success" : "neutral"}>
                          {policy.isActive ? "Active" : "Historic"}
                        </Badge>
                      </div>
                      <span className="block text-[10.5px] text-slate-400 dark:text-slate-500">
                        {policy.effectiveTo
                          ? `Closed on ${formatDate(policy.effectiveTo)}`
                          : "Open-ended policy window"}
                      </span>
                    </article>
                  ))
                )}
              </div>
            </Section>
          </div>

          <aside className="flex flex-col gap-6">
            <Section>
              <SectionHeader
                eyebrow="Advanced operating model"
                title="ERP-style reimbursement lifecycle"
                description="Useful framing for how admins should run this desk."
              />
              <div className="space-y-2.5 text-xs text-slate-600 dark:text-slate-300">
                <p>Capture route evidence from approved on-duty movement instead of free-form amount entry.</p>
                <p>Apply the organization&apos;s active rate automatically so employees cannot edit payout logic claim by claim.</p>
                <p>Clear pending approvals quickly, then release approved claims as a payout-ready batch.</p>
                <p>Keep policy history visible because revised rates should not rewrite older approved claims.</p>
              </div>
            </Section>

            <Section>
              <SectionHeader
                eyebrow="Payout note"
                title="What this page currently manages"
                description="This redesign stays inside the existing backend contract."
              />
              <div className="space-y-2.5 text-xs text-slate-600 dark:text-slate-300">
                <p>Approve or reject claims with a visible review queue.</p>
                <p>Mark approved claims as paid when reimbursement has been released.</p>
                <p>Maintain a tracked history of mileage-rate changes for future audit reviews.</p>
              </div>
            </Section>
          </aside>
        </div>
      ) : null}

      <WorkspaceDialogLayer
        open={showRateModal}
        onClose={() => {
          setShowRateModal(false);
          setNewRate("");
        }}
        size="default"
        labelledBy="reimbursement-rate-title"
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 p-4 sm:p-6">
          <div>
            <h2 id="reimbursement-rate-title" className="text-sm font-bold text-slate-800 dark:text-slate-100">
              Update fuel reimbursement rate
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Set the active per-kilometer rate. New claims will snapshot this value when they are created.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setShowRateModal(false);
              setNewRate("");
            }}
            aria-label="Close"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="space-y-4 p-4 sm:p-6">
          <FieldWrap label="Current active rate">
            <div className="text-sm font-bold text-slate-800 dark:text-slate-100">
              {currentRate
                ? `${formatCurrency(currentRate.ratePerKm, currentCurrency)}/km`
                : "Policy not configured"}
            </div>
          </FieldWrap>

          <FieldWrap
            label="New rate"
            hint="Use the amount employees should receive for each tracked kilometer."
          >
            <input
              type="number"
              step="0.25"
              min="0.01"
              value={newRate}
              onChange={(event) => setNewRate(event.target.value)}
              placeholder="Example: 4.50"
              className={inputClass}
            />
          </FieldWrap>

          <div className="flex items-center justify-end gap-2 border-t border-slate-200 dark:border-slate-800 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setShowRateModal(false);
                setNewRate("");
              }}
            >
              Cancel
            </Button>
            <Button type="button" onClick={handleUpdateRate} disabled={submitting}>
              Save rate
            </Button>
          </div>
        </div>
      </WorkspaceDialogLayer>

      <WorkspaceDialogLayer
        open={showRejectModal}
        onClose={() => {
          setShowRejectModal(false);
          setClaimPendingRejection(null);
          setRejectReason("");
        }}
        size="default"
        labelledBy="reimbursement-reject-title"
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 p-4 sm:p-6">
          <div>
            <h2 id="reimbursement-reject-title" className="text-sm font-bold text-slate-800 dark:text-slate-100">
              Reject reimbursement claim
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Capture a clear reason so the employee knows what to correct before raising another claim.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setShowRejectModal(false);
              setClaimPendingRejection(null);
              setRejectReason("");
            }}
            aria-label="Close"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="space-y-4 p-4 sm:p-6">
          {claimPendingRejection ? (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 p-3.5">
              <strong className="block text-xs font-bold text-slate-800 dark:text-slate-100">
                {claimPendingRejection.user.name}
              </strong>
              <span className="text-[10.5px] text-slate-500 dark:text-slate-400">
                {getClaimPurpose(claimPendingRejection)} •{" "}
                {formatCurrency(claimPendingRejection.amount, currentCurrency)}
              </span>
            </div>
          ) : null}

          <FieldWrap label="Reason" hint="A short explanation will be saved with the rejection.">
            <textarea
              rows={4}
              value={rejectReason}
              onChange={(event) => setRejectReason(event.target.value)}
              placeholder="Example: tracked route is incomplete or trip purpose needs clarification"
              className={textareaClass}
            />
          </FieldWrap>

          <div className="flex items-center justify-end gap-2 border-t border-slate-200 dark:border-slate-800 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setShowRejectModal(false);
                setClaimPendingRejection(null);
                setRejectReason("");
              }}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={() => {
                if (!claimPendingRejection) return;
                handleAction(
                  claimPendingRejection.id,
                  "reject",
                  rejectReason.trim() || undefined,
                );
              }}
              disabled={submitting}
            >
              Reject claim
            </Button>
          </div>
        </div>
      </WorkspaceDialogLayer>

      {loading && claims.length > 0 ? (
        <div className="fixed bottom-4 right-4 flex items-center gap-2 rounded-full bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white shadow-lg dark:bg-slate-100 dark:text-slate-900">
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          Refreshing reimbursement data
        </div>
      ) : null}
    </div>
  );
}
