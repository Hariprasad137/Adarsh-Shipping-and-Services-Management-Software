"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  BriefcaseBusiness,
  Building2,
  CircleDashed,
  CalendarClock,
  CheckCircle2,
  Clock3,
  FileSpreadsheet,
  History,
  Loader2,
  MailCheck,
  ReceiptIndianRupee,
  ShieldAlert,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import { toast } from "@/modules/notifications/client";
import { Button, ButtonLink } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ListPagination, paginate } from "@/components/data-display/list-pagination";
import { finalizePayrollBatchAction } from "@/modules/accounting/actions";
import { approvePayrollRunAction } from "@/modules/hrms/payroll-actions";
import type {
  PayrollBatchSummary,
  PayrollWorkspaceData,
} from "@/modules/hrms/payroll";

type BatchRow = PayrollBatchSummary;

type BadgeTone = "success" | "danger" | "warning" | "accent" | "neutral";

const BADGE_CLASS: Record<BadgeTone, string> = {
  success: "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400",
  danger: "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400",
  warning: "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400",
  accent: "bg-(--frappe-primary-soft) text-(--frappe-primary-strong)",
  neutral: "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300",
};

function Badge({ tone, children }: { tone: BadgeTone; children: React.ReactNode }) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${BADGE_CLASS[tone]}`}>
      {children}
    </span>
  );
}

function Alert({ tone, children, className = "" }: { tone: "success" | "warning" | "danger" | "info"; children: React.ReactNode; className?: string }) {
  const cls = {
    success: "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400",
    warning: "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400",
    danger: "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400",
    info: "bg-(--frappe-primary-soft) text-(--frappe-primary-strong)",
  }[tone];
  return <div className={`rounded-lg px-3 py-2 text-sm leading-relaxed ${cls} ${className}`}>{children}</div>;
}

const cardClass =
  "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs";
const selectClass =
  "h-10 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-(--frappe-primary-soft-border)";

function MetricTile({ icon, label, value, detail }: { icon: React.ReactNode; label: string; value: React.ReactNode; detail: string }) {
  return (
    <div className={`${cardClass} p-4`}>
      <div className="flex items-center gap-2 mb-1 text-(--frappe-primary-strong)">
        {icon}
        <span className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">{label}</span>
      </div>
      <p className="text-2xl font-bold text-slate-800 dark:text-slate-100">{value}</p>
      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{detail}</p>
    </div>
  );
}

function Section({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`${cardClass} p-5 space-y-4 ${className}`}>{children}</div>;
}

function SectionHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: React.ReactNode;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        {eyebrow ? <p className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">{eyebrow}</p> : null}
        <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100 mt-0.5">{title}</h3>
        {description ? <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

function FieldWrap({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="text-sm font-medium text-slate-700 dark:text-slate-300">{label}</label>
      {children}
    </div>
  );
}

function formatMoney(value: number) {
  return `₹${value.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatMonthLabel(isoDate: string) {
  return new Intl.DateTimeFormat("en-IN", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(isoDate));
}

function formatDateTime(isoDate: string) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(isoDate));
}

function getBatchBadgeVariant(status: string) {
  if (status === "APPROVED_HRMS") {
    return "accent" as const;
  }
  if (status === "FINALIZED" || status === "POSTED") {
    return "success" as const;
  }
  if (status.includes("FAILED") || status.includes("REJECT")) {
    return "danger" as const;
  }
  return "neutral" as const;
}

function getBatchStatusLabel(status: string) {
  return status.replaceAll("_", " ");
}

function buildPeriodOptions(periodKey: string) {
  const [year, month] = periodKey.split("-").map(Number);
  const anchor = Number.isFinite(year) && Number.isFinite(month)
    ? new Date(Date.UTC(year, month - 1, 1))
    : new Date();
  return Array.from({ length: 12 }, (_, index) => {
    const optionDate = new Date(
      Date.UTC(anchor.getUTCFullYear(), anchor.getUTCMonth() - 5 + index, 1),
    );
    const key = `${optionDate.getUTCFullYear()}-${String(optionDate.getUTCMonth() + 1).padStart(2, "0")}`;
    return {
      key,
      label: new Intl.DateTimeFormat("en-IN", {
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      }).format(optionDate),
    };
  });
}

export function PayrollClient({
  canApproveRun,
  canPostAccrual,
  initialBatches,
  workspace,
}: {
  canApproveRun: boolean;
  canPostAccrual: boolean;
  initialBatches: BatchRow[];
  workspace: PayrollWorkspaceData;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isApproving, startApproveTransition] = useTransition();
  const [postingBatchId, setPostingBatchId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "READY" | "REVIEW">(
    "ALL",
  );
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(25);

  const periodOptions = useMemo(
    () => buildPeriodOptions(workspace.period.key),
    [workspace.period.key],
  );

  const filteredRows = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();
    return workspace.rows.filter((row) => {
      const matchesSearch =
        normalizedSearch.length === 0 ||
        row.employeeName.toLowerCase().includes(normalizedSearch) ||
        row.employeeNumber.toLowerCase().includes(normalizedSearch) ||
        (row.departmentName ?? "").toLowerCase().includes(normalizedSearch) ||
        (row.designation ?? "").toLowerCase().includes(normalizedSearch);
      const matchesStatus =
        statusFilter === "ALL" || row.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [search, statusFilter, workspace.rows]);

  const { totalPages, currentPage, paginated: paginatedRows } = paginate(
    filteredRows,
    page,
    rowsPerPage,
  );

  const selectedPeriod = searchParams.get("period") ?? workspace.period.key;

  function changePeriod(periodKey: string) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("period", periodKey);
    router.push(`${pathname}?${params.toString()}`);
  }

  function handleApproveRun() {
    startApproveTransition(async () => {
      const result = await approvePayrollRunAction(workspace.period.start);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(
        `Approved payroll run created for ${workspace.period.label}. You can now post the accrual journal.`,
      );
      router.refresh();
    });
  }

  async function handlePostBatch(batchId: string) {
    setPostingBatchId(batchId);
    try {
      const result = await finalizePayrollBatchAction(batchId);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success("Payroll accrual journal posted successfully.");
      router.refresh();
    } finally {
      setPostingBatchId(null);
    }
  }

  const existingPeriodBatches = initialBatches.filter(
    (batch) => batch.month.slice(0, 7) === workspace.period.key,
  );
  const hasExistingBatch = Boolean(workspace.existingBatch);
  const hasValidationIssues = workspace.issues.length > 0;
  const canCreatePayRun =
    canApproveRun &&
    !hasExistingBatch &&
    !hasValidationIssues &&
    workspace.settingsConfigured;

  let createPayRunHint =
    "Create an immutable payroll run from HRMS attendance, leave, OT, and compensation inputs.";
  if (!canApproveRun) {
    createPayRunHint =
      "Creation requires both HRMS salary management and accounting integration posting permissions.";
  } else if (hasExistingBatch) {
    createPayRunHint =
      "A pay run already exists for this period. Use the existing batch or payroll correction flow.";
  } else if (hasValidationIssues) {
    createPayRunHint =
      "Resolve employee validation issues first, then create the pay run.";
  } else if (!workspace.settingsConfigured) {
    createPayRunHint =
      "Complete accounting defaults before creating the pay run.";
  }

  const currentBatch = workspace.existingBatch;
  const historyBatches = initialBatches.filter(
    (batch) => batch.id !== currentBatch?.id,
  );
  const showCurrentBatchPostAction =
    currentBatch != null &&
    canPostAccrual &&
    currentBatch.status === "APPROVED_HRMS";
  const showCurrentBatchPaymentsAction =
    currentBatch != null &&
    (currentBatch.status === "FINALIZED" || currentBatch.status === "POSTED");
  const currentBatchActionLabel = !currentBatch
    ? "Create pay run"
    : showCurrentBatchPostAction
      ? "Post accrual journal"
      : currentBatch.journalEntryId
        ? "View journal"
        : showCurrentBatchPaymentsAction
          ? "Open payments"
          : "Open payslips";
  const currentBatchActionHint = !currentBatch
    ? createPayRunHint
    : showCurrentBatchPostAction
      ? "The payroll snapshot already exists. Post the accrual journal to hand the run to Accounting."
      : currentBatch.journalEntryId
        ? "The current pay run has a linked accounting journal ready for review."
        : showCurrentBatchPaymentsAction
          ? "The current pay run is ready for payment follow-up and payout tracking."
          : "The current pay run already exists for this period. Review the batch outputs and employee documents.";

  return (
    <div className="space-y-6">
      <Section>
        <SectionHeader
          eyebrow="Payroll control"
          title="Payroll operations workspace"
          description="Compile the live pay run directly from HRMS employee, leave, attendance, OT, and incentive records. Approve the run in HRMS, then post the accrual through Accounting."
          actions={
            <div className="flex flex-wrap gap-2">
              {workspace.existingBatch?.journalEntryId ? (
                <ButtonLink variant="outline" href={`/accounting/journal-entries/${workspace.existingBatch.journalEntryId}`}>
                  View journal
                </ButtonLink>
              ) : null}
              {!currentBatch ? (
                <Button
                  onClick={handleApproveRun}
                  disabled={!canCreatePayRun || isApproving}
                  
                  title={createPayRunHint}
                >
                  {isApproving ? (
                    <>
                      <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                      Creating pay run
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="size-4" aria-hidden="true" />
                      {currentBatchActionLabel}
                    </>
                  )}
                </Button>
              ) : showCurrentBatchPostAction ? (
                <Button
                  disabled={postingBatchId === currentBatch.id}
                  onClick={() => handlePostBatch(currentBatch.id)}
                  
                  title={currentBatchActionHint}
                >
                  {postingBatchId === currentBatch.id ? (
                    <>
                      <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                      Posting journal
                    </>
                  ) : (
                    <>
                      <FileSpreadsheet className="size-4" aria-hidden="true" />
                      {currentBatchActionLabel}
                    </>
                  )}
                </Button>
              ) : (
                <ButtonLink href={
                    currentBatch.journalEntryId
                      ? `/accounting/journal-entries/${currentBatch.journalEntryId}`
                      : showCurrentBatchPaymentsAction
                        ? "/payroll/payments"
                        : "/payroll/payslips"
                  }
                  title={currentBatchActionHint}
                >
                  {currentBatchActionLabel}
                </ButtonLink>
              )}
            </div>
          }
        />
        <p className="text-sm text-slate-500 dark:text-slate-400">{currentBatchActionHint}</p>

        <div className="grid gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(320px,0.85fr)]">
          <div className="grid gap-4 md:grid-cols-3">
            <FieldWrap label="Payroll period">
              <select
                value={selectedPeriod}
                onChange={(event) => changePeriod(event.target.value)}
                className={selectClass}
              >
                {periodOptions.map((option) => (
                  <option key={option.key} value={option.key}>
                    {option.label}
                  </option>
                ))}
              </select>
            </FieldWrap>
            <FieldWrap label="Run health">
              <div className="flex h-10.5 items-center rounded-lg border border-slate-200/90 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 px-3 text-sm text-slate-800 dark:text-slate-100">
                {workspace.issues.length === 0
                  ? "Ready for approval"
                  : `${workspace.issues.length} employee exceptions`}
              </div>
            </FieldWrap>
            <FieldWrap label="Accounting handoff">
              <div className="flex h-10.5 items-center rounded-lg border border-slate-200/90 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 px-3 text-sm text-slate-800 dark:text-slate-100">
                {workspace.existingBatch
                  ? workspace.existingBatch.status
                  : "No approved batch yet"}
              </div>
            </FieldWrap>
          </div>

          <div className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Workflow status
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Badge tone="neutral">{workspace.period.label}</Badge>
              <Badge tone={workspace.issues.length === 0 ? "success" : "warning"}
              >
                {workspace.issues.length === 0 ? "Validation clear" : "Needs review"}
              </Badge>
              <Badge tone={workspace.settingsConfigured ? "accent" : "danger"}
              >
                {workspace.settingsConfigured
                  ? "Accounting mapped"
                  : "Accounting setup missing"}
              </Badge>
            </div>
            <div className="mt-4 space-y-3 text-sm">
              <div className="flex items-start gap-3">
                <CheckCircle2
                  className="mt-0.5 size-4 shrink-0 text-emerald-600 dark:text-emerald-400"
                  aria-hidden="true"
                />
                <div>
                  <strong className="block text-slate-800 dark:text-slate-100">1. Build payroll inputs</strong>
                  <span className="text-slate-500 dark:text-slate-400">
                    HRMS attendance, leave, OT, incentives, and salary structure are ready for this cycle.
                  </span>
                </div>
              </div>
              <div className="flex items-start gap-3">
                {currentBatch ? (
                  <CheckCircle2
                    className="mt-0.5 size-4 shrink-0 text-emerald-600 dark:text-emerald-400"
                    aria-hidden="true"
                  />
                ) : (
                  <CircleDashed
                    className="mt-0.5 size-4 shrink-0 text-slate-500 dark:text-slate-400"
                    aria-hidden="true"
                  />
                )}
                <div>
                  <strong className="block text-slate-800 dark:text-slate-100">2. Create immutable run</strong>
                  <span className="text-slate-500 dark:text-slate-400">
                    {currentBatch
                      ? `Current batch ${getBatchStatusLabel(currentBatch.status).toLowerCase()} for ${workspace.period.label}.`
                      : "No immutable pay run exists for this payroll period yet."}
                  </span>
                </div>
              </div>
              <div className="flex items-start gap-3">
                {(currentBatch?.status === "FINALIZED" || currentBatch?.status === "POSTED") ? (
                  <CheckCircle2
                    className="mt-0.5 size-4 shrink-0 text-emerald-600 dark:text-emerald-400"
                    aria-hidden="true"
                  />
                ) : currentBatch?.status === "APPROVED_HRMS" ? (
                  <Clock3
                    className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400"
                    aria-hidden="true"
                  />
                ) : (
                  <CircleDashed
                    className="mt-0.5 size-4 shrink-0 text-slate-500 dark:text-slate-400"
                    aria-hidden="true"
                  />
                )}
                <div>
                  <strong className="block text-slate-800 dark:text-slate-100">3. Accounting and payout</strong>
                  <span className="text-slate-500 dark:text-slate-400">
                    {showCurrentBatchPostAction
                      ? "Post the accrual journal next so Finance can complete payroll handoff."
                      : showCurrentBatchPaymentsAction
                        ? "Accounting handoff is done. Continue with payment execution and payout tracking."
                        : "Accounting and payment actions will appear here once the run advances."}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {!workspace.settingsConfigured ? (
          <Alert className="mt-4" tone="warning">
            Configure the default salary expense account, salary payable account,
            and bank account in <strong>Accounting Settings</strong> before
            approving a payroll run.
          </Alert>
        ) : null}
      </Section>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.45fr)_minmax(320px,0.8fr)]">
        <Section>
          <SectionHeader
            eyebrow="Current pay run"
            title={
              currentBatch
                ? `${workspace.period.label} payroll batch`
                : `Create ${workspace.period.label} payroll batch`
            }
            description={
              currentBatch
                ? "The current payroll cycle is already on record. Use this workspace to continue approval, accounting, payment, and payslip follow-up."
                : "No pay run has been created for this period yet. The workspace below is ready to compile the current month into an immutable payroll batch."
            }
          />

          <div className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="neutral">{workspace.period.label}</Badge>
                  <Badge tone={
                      currentBatch ? getBatchBadgeVariant(currentBatch.status) : "warning"
                    }
                  >
                    {currentBatch ? getBatchStatusLabel(currentBatch.status) : "Pending creation"}
                  </Badge>
                  <Badge tone={workspace.issues.length === 0 ? "success" : "warning"}
                  >
                    {workspace.summary.readyEmployees} ready
                  </Badge>
                </div>
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Gross payroll
                    </p>
                    <p className="mt-1 text-2xl font-semibold text-slate-800 dark:text-slate-100">
                      {formatMoney(workspace.summary.grossPayroll)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Net payroll
                    </p>
                    <p className="mt-1 text-2xl font-semibold text-slate-800 dark:text-slate-100">
                      {formatMoney(workspace.summary.netPayroll)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Employees
                    </p>
                    <p className="mt-1 text-2xl font-semibold text-slate-800 dark:text-slate-100">
                      {workspace.summary.employeesInPayroll}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Accounting
                    </p>
                    <p className="mt-1 text-2xl font-semibold text-slate-800 dark:text-slate-100">
                      {currentBatch?.journalVoucherNo ?? "Not posted"}
                    </p>
                  </div>
                </div>
              </div>

              <div className="min-w-55 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Current batch details
                </p>
                <div className="mt-3 space-y-2 text-sm text-slate-500 dark:text-slate-400">
                  <p>
                    <span className="font-medium text-slate-800 dark:text-slate-100">Batch status:</span>{" "}
                    {currentBatch ? getBatchStatusLabel(currentBatch.status) : "Not created"}
                  </p>
                  <p>
                    <span className="font-medium text-slate-800 dark:text-slate-100">Created:</span>{" "}
                    {currentBatch ? formatDateTime(currentBatch.createdAt) : "Awaiting approval"}
                  </p>
                  <p>
                    <span className="font-medium text-slate-800 dark:text-slate-100">Last updated:</span>{" "}
                    {currentBatch ? formatDateTime(currentBatch.updatedAt) : "No batch activity yet"}
                  </p>
                  <p>
                    <span className="font-medium text-slate-800 dark:text-slate-100">Journal voucher:</span>{" "}
                    {currentBatch?.journalVoucherNo ?? "Not available"}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-5 grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
              <div className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Next actions
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {!currentBatch ? (
                    <Button
                      onClick={handleApproveRun}
                      disabled={!canCreatePayRun || isApproving}
                      
                      title={createPayRunHint}
                    >
                      {isApproving ? (
                        <>
                          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                          Creating pay run
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="size-4" aria-hidden="true" />
                          Create pay run
                        </>
                      )}
                    </Button>
                  ) : null}
                  {currentBatch?.journalEntryId ? (
                    <ButtonLink
                      href={`/accounting/journal-entries/${currentBatch.journalEntryId}`}
                      variant="outline"
                    >
                      View journal
                    </ButtonLink>
                  ) : null}
                  {showCurrentBatchPostAction ? (
                    <Button
                      disabled={postingBatchId === currentBatch.id}
                      onClick={() => handlePostBatch(currentBatch.id)}
                      variant="outline"
                    >
                      {postingBatchId === currentBatch.id ? (
                        <>
                          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                          Posting
                        </>
                      ) : (
                        <>
                          <FileSpreadsheet className="size-4" aria-hidden="true" />
                          Post accrual journal
                        </>
                      )}
                    </Button>
                  ) : null}
                  <ButtonLink variant="outline" href="/payroll/payments">
                    <Wallet className="size-4" aria-hidden="true" />
                    Payments
                  </ButtonLink>
                  <ButtonLink variant="outline" href="/payroll/payslips">
                    <MailCheck className="size-4" aria-hidden="true" />
                    Payslips
                  </ButtonLink>
                  <ButtonLink variant="outline" href="/payroll/reports">
                    <History className="size-4" aria-hidden="true" />
                    Reports and history
                  </ButtonLink>
                </div>
                <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
                  {currentBatch
                    ? `This page stays anchored to the existing ${getBatchStatusLabel(currentBatch.status).toLowerCase()} batch so the workflow does not disappear after creation.`
                    : "Once the run is created, this card becomes the single control point for journal posting, payments, and payslip distribution."}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Period summary
                </p>
                <div className="mt-3 space-y-2 text-sm text-slate-500 dark:text-slate-400">
                  <p>Employee deductions: {formatMoney(workspace.summary.employeeDeductions)}</p>
                  <p>Employer contribution: {formatMoney(workspace.summary.employerContributions)}</p>
                  <p>Compliance liability: {formatMoney(workspace.summary.complianceLiability)}</p>
                  <p>OT and incentives: {formatMoney(workspace.summary.overtimeAmount + workspace.summary.incentives)}</p>
                  <p>LOP impact: {formatMoney(workspace.summary.lopImpact)}</p>
                </div>
              </div>
            </div>
          </div>
        </Section>

        <Section>
          <SectionHeader
            eyebrow="Payroll history"
            title="Recent batches"
            description="Separate the active payroll cycle from prior runs so the current period always stays visible."
          />
          <div className="space-y-3">
            {currentBatch ? (
              <article className="rounded-xl border border-(--frappe-primary-soft-border) bg-(--frappe-primary-soft) p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                      {formatMonthLabel(currentBatch.month)} current period
                    </p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      Total {formatMoney(currentBatch.totalAmount)}
                    </p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      Updated {formatDateTime(currentBatch.updatedAt)}
                    </p>
                  </div>
                  <Badge tone={getBatchBadgeVariant(currentBatch.status)}>
                    {getBatchStatusLabel(currentBatch.status)}
                  </Badge>
                </div>
              </article>
            ) : null}
            {historyBatches.length === 0 ? (
              <div className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-4 text-sm text-slate-500 dark:text-slate-400">
                No prior payroll batches are available yet.
              </div>
            ) : (
              historyBatches.slice(0, 6).map((batch) => (
                <article
                  key={batch.id}
                  className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                        {formatMonthLabel(batch.month)}
                      </p>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        Total {formatMoney(batch.totalAmount)}
                      </p>
                    </div>
                    <Badge tone={getBatchBadgeVariant(batch.status)}>
                      {getBatchStatusLabel(batch.status)}
                    </Badge>
                  </div>
                  <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                    Updated {formatDateTime(batch.updatedAt)}
                  </p>
                </article>
              ))
            )}
            <ButtonLink variant="outline" className="w-full justify-center" href="/payroll/reports">
              Open payroll reports
            </ButtonLink>
          </div>
        </Section>
      </div>

      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-3" aria-label="Payroll metrics">
        <MetricTile
          icon={<Users aria-hidden="true" />}
          label="Employees in payroll"
          value={workspace.summary.employeesInPayroll}
          detail={`${workspace.summary.readyEmployees} ready · ${workspace.summary.reviewEmployees} review`}
        />
        <MetricTile
          icon={<ReceiptIndianRupee aria-hidden="true" />}
          label="Gross payroll"
          value={formatMoney(workspace.summary.grossPayroll)}
          detail={`Net ${formatMoney(workspace.summary.netPayroll)}`}
        />
        <MetricTile
          icon={<Wallet aria-hidden="true" />}
          label="Employee deductions"
          value={formatMoney(workspace.summary.employeeDeductions)}
          detail={`Compliance liability ${formatMoney(workspace.summary.complianceLiability)}`}
        />
        <MetricTile
          icon={<TrendingUp aria-hidden="true" />}
          label="Employer contribution"
          value={formatMoney(workspace.summary.employerContributions)}
          detail={`OT ${formatMoney(workspace.summary.overtimeAmount)} · Incentives ${formatMoney(workspace.summary.incentives)}`}
        />
        <MetricTile
          icon={<Clock3 aria-hidden="true" />}
          label="LOP impact"
          value={formatMoney(workspace.summary.lopImpact)}
          detail={`${workspace.period.daysInMonth} calendar days in period`}
        />
      </section>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(320px,0.9fr)]">
        <Section>
          <SectionHeader
            eyebrow="Payroll register"
            title="Employee pay run register"
            description="Review how salary, leave-derived LOP, approved OT, and incentives combine into the current payroll run."
          />

          <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_220px]">
            <FieldWrap label="Search employee">
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search employee, emp #, department"
              />
            </FieldWrap>
            <FieldWrap label="Validation status">
              <select
                value={statusFilter}
                onChange={(event) =>
                  setStatusFilter(event.target.value as "ALL" | "READY" | "REVIEW")
                }
                className={selectClass}
              >
                <option value="ALL">All rows</option>
                <option value="READY">Ready</option>
                <option value="REVIEW">Review</option>
              </select>
            </FieldWrap>
          </div>

          <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200/90 dark:border-slate-800">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-200/90 dark:border-slate-800">
                  <th className="px-4 py-2.5">Employee</th>
                  <th className="px-4 py-2.5">Attendance inputs</th>
                  <th className="px-4 py-2.5">OT and variable pay</th>
                  <th className="px-4 py-2.5">Gross / deductions / net</th>
                  <th className="px-4 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredRows.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-xs italic text-slate-500 dark:text-slate-400">
                      No payroll rows match the selected filters.
                    </td>
                  </tr>
                ) : (
                  paginatedRows.map((row) => (
                    <tr key={row.employeeId}>
                      <td className="px-4 py-2.5">
                        <div className="space-y-1">
                          <strong className="block text-slate-800 dark:text-slate-100">
                            {row.employeeName}
                          </strong>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {row.employeeNumber} · {row.designation ?? "No designation"}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {row.departmentName ?? "No department"} ·{" "}
                            {row.branchName ?? "No branch"}
                          </p>
                        </div>
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="space-y-1 text-xs text-slate-500 dark:text-slate-400">
                          <p>Employment days: {row.employmentDays}</p>
                          <p>Payable days: {row.payableDays}</p>
                          <p>
                            Present {row.presentDays} · Paid leave {row.paidLeaveDays}
                          </p>
                          <p>
                            Unpaid leave {row.unpaidLeaveDays} · Manual LOP {row.manualLopDays}
                          </p>
                        </div>
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="space-y-1 text-xs text-slate-500 dark:text-slate-400">
                          <p>OT hours: {row.otHours}</p>
                          <p>OT amount: {formatMoney(row.otAmount)}</p>
                          <p>Incentives: {formatMoney(row.incentives)}</p>
                          <p>Payment mode: {row.paymentMode ?? "Missing"}</p>
                        </div>
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="space-y-1">
                          <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                            {formatMoney(row.grossEarnings)}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            Deductions {formatMoney(row.employeeDeductions)}
                          </p>
                          {row.loanEmiDeduction > 0 ? (
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              Loan EMI {formatMoney(row.loanEmiDeduction)}
                            </p>
                          ) : null}
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            Employer {formatMoney(row.employerContributions)}
                          </p>
                          <p className="text-xs font-semibold text-(--frappe-primary-strong)">
                            Net {formatMoney(row.netPay)}
                          </p>
                        </div>
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="space-y-2">
                          <Badge tone={row.status === "READY" ? "success" : "warning"}>
                            {row.status === "READY" ? "Ready" : "Review"}
                          </Badge>
                          {row.issues.length > 0 ? (
                            <ul className="space-y-1 text-xs text-amber-600 dark:text-amber-400">
                              {row.issues.map((issue) => (
                                <li key={issue}>{issue}</li>
                              ))}
                            </ul>
                          ) : (
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              Validation clear
                            </p>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <ListPagination
            page={currentPage}
            totalPages={totalPages}
            totalItems={filteredRows.length}
            rowsPerPage={rowsPerPage}
            onPageChange={setPage}
            onRowsPerPageChange={(value) => {
              setRowsPerPage(value);
              setPage(1);
            }}
            itemLabel="payroll rows"
          />
        </Section>

        <div className="space-y-6">
          <Section>
            <SectionHeader
              eyebrow="Validation queue"
              title="Review blockers"
              description="Payroll approval is intentionally blocked until these employee-level issues are resolved."
            />
            {workspace.issues.length === 0 ? (
              <div className="flex items-start gap-3 rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 p-4 text-sm text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <div>
                  <strong className="block">No validation blockers</strong>
                  This payroll period is clean enough to create an immutable
                  approved run.
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {workspace.issues.map((issue) => (
                  <article
                    key={issue.employeeId}
                    className="rounded-xl border border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/40 p-4"
                  >
                    <div className="flex items-start gap-3">
                      <AlertTriangle
                        className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400"
                        aria-hidden="true"
                      />
                      <div>
                        <strong className="block text-slate-800 dark:text-slate-100">
                          {issue.employeeName}
                        </strong>
                        <ul className="mt-2 space-y-1 text-sm text-slate-500 dark:text-slate-400">
                          {issue.issues.map((item) => (
                            <li key={item}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </Section>

          <Section>
            <SectionHeader
              eyebrow="Batch timeline"
              title="Batch timeline"
              description="Track immutable approved runs and accounting posting state across the selected month and prior periods."
            />
            <div className="space-y-3">
              {initialBatches.length === 0 ? (
                <div className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-4 text-sm text-slate-500 dark:text-slate-400">
                  No payroll batches exist yet.
                </div>
              ) : (
                initialBatches.map((batch) => (
                  <article
                    key={batch.id}
                    className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                          {formatMonthLabel(batch.month)}
                        </p>
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                          Total {formatMoney(batch.totalAmount)}
                        </p>
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                          Updated {new Date(batch.updatedAt).toLocaleString("en-IN")}
                        </p>
                      </div>
                      <Badge tone={getBatchBadgeVariant(batch.status)}
                      >
                        {getBatchStatusLabel(batch.status)}
                      </Badge>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-2">
                      {batch.journalEntryId ? (
                        <ButtonLink
                          href={`/accounting/journal-entries/${batch.journalEntryId}`}
                          variant="outline"
                        >
                          Open journal
                        </ButtonLink>
                      ) : null}
                      {canPostAccrual && batch.status === "APPROVED_HRMS" ? (
                        <Button
                          disabled={postingBatchId === batch.id}
                          onClick={() => handlePostBatch(batch.id)}
                          variant="outline"
                        >
                          {postingBatchId === batch.id ? (
                            <>
                              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                              Posting
                            </>
                          ) : (
                            <>
                              <FileSpreadsheet className="size-4" aria-hidden="true" />
                              Post accrual journal
                            </>
                          )}
                        </Button>
                      ) : null}
                      {batch.status === "FINALIZED" || batch.status === "POSTED" ? (
                        <ButtonLink
                          href="/accounting/banking"
                          variant="outline"
                        >
                          Banking follow-up
                        </ButtonLink>
                      ) : null}
                    </div>
                  </article>
                ))
              )}
            </div>
          </Section>
        </div>
      </div>

      <Section>
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-4">
            <div className="flex items-center gap-3">
              <CalendarClock className="size-4 text-(--frappe-primary)" aria-hidden="true" />
              <strong className="text-sm text-slate-800 dark:text-slate-100">Attendance and leave</strong>
            </div>
            <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
              This run consumes approved leave, leave-derived LOP, approved OT,
              and attendance records from the existing HRMS stack.
            </p>
            <Link className="mt-4 inline-flex items-center gap-2 text-sm text-(--frappe-primary-strong)" href="/attendance/ot">
              Open attendance operations
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-4">
            <div className="flex items-center gap-3">
              <Building2 className="size-4 text-(--frappe-primary)" aria-hidden="true" />
              <strong className="text-sm text-slate-800 dark:text-slate-100">Compensation master</strong>
            </div>
            <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
              Salary breakup and revision history continue to live in the
              existing HRMS compensation workspaces.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <ButtonLink variant="outline" href="/hrms/salary-structure">
                Salary structure
              </ButtonLink>
              <ButtonLink variant="outline" href="/hrms/salary-revisions">
                Salary revisions
              </ButtonLink>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-4">
            <div className="flex items-center gap-3">
              <BriefcaseBusiness className="size-4 text-(--frappe-primary)" aria-hidden="true" />
              <strong className="text-sm text-slate-800 dark:text-slate-100">Accounting handoff</strong>
            </div>
            <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
              Approved runs become immutable accounting snapshots first. Journal
              posting stays in Accounting so we do not duplicate the finance engine.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <ButtonLink variant="outline" href="/accounting/settings">
                Accounting settings
              </ButtonLink>
              <ButtonLink variant="outline" href="/accounting/journal-entries">
                Journal register
              </ButtonLink>
            </div>
          </div>
        </div>
      </Section>

      {existingPeriodBatches.length > 0 && workspace.existingBatch?.status === "APPROVED_HRMS" ? (
        <Alert tone="info">
          The current period already has an approved immutable HRMS snapshot.
          Post the accrual journal from the batch timeline when Finance is ready.
        </Alert>
      ) : null}

      {!canApproveRun ? (
        <Alert tone="warning">
          Approval requires both <strong>HRMS salary management</strong> and{" "}
          <strong>accounting integration posting</strong> permissions.
        </Alert>
      ) : null}

      {!canPostAccrual && workspace.existingBatch?.status === "APPROVED_HRMS" ? (
        <Alert tone="warning">
          Posting the accrual journal requires the{" "}
          <strong>accounting.post</strong> permission.
        </Alert>
      ) : null}

      {!workspace.settingsConfigured ? (
        <Alert tone="danger">
          <ShieldAlert className="mr-2 inline size-4" aria-hidden="true" />
          Payroll approval is blocked until accounting defaults are configured.
        </Alert>
      ) : null}
    </div>
  );
}
