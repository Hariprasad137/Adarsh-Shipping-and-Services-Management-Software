"use client";

import { BookOpenText, Loader2, Lock, RefreshCcw, Settings2, X } from "lucide-react";
import {
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type TableHTMLAttributes,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import {
  WorkspaceDialogLayer,
  type WorkspaceDialogSize,
} from "@/components/layout/workspace-dialog";
import { AccountingWorkflowCards } from "@/modules/accounting/components/accounting-workflow-cards";
import { updateTransactionLockAction } from "@/modules/accounting/actions";

const cardClass =
  "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs";
const fieldClass =
  "w-full rounded-lg border border-slate-200/90 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 disabled:opacity-60 disabled:cursor-not-allowed";

function AccountingSection({
  actions,
  children,
  description,
  eyebrow,
  title,
}: {
  actions?: ReactNode;
  children: ReactNode;
  description?: ReactNode;
  eyebrow?: string;
  title?: ReactNode;
}) {
  return (
    <section className={cn(cardClass, "p-5 space-y-4")}>
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="space-y-1">
          {eyebrow ? (
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-(--frappe-primary)">
              {eyebrow}
            </p>
          ) : null}
          {title ? (
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {title}
            </h2>
          ) : null}
          {description ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {description}
            </p>
          ) : null}
        </div>
        {actions}
      </div>
      {children}
    </section>
  );
}

function AccountingField({
  children,
  hint,
  label,
  required,
}: {
  children: ReactNode;
  hint?: ReactNode;
  label?: ReactNode;
  required?: boolean;
}) {
  return (
    <div className="space-y-1">
      {label ? (
        <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
          {label}
          {required ? <span aria-hidden="true"> *</span> : null}
        </label>
      ) : null}
      {children}
      {hint ? <p className="text-xs text-slate-500 dark:text-slate-400">{hint}</p> : null}
    </div>
  );
}

function AccountingInput({
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(fieldClass, className)} {...props} />;
}

function AccountingAction({
  className,
  variant = "secondary",
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "destructive";
}) {
  const tone =
    variant === "primary"
      ? "bg-(--frappe-primary) text-white hover:bg-(--frappe-primary-hover)"
      : variant === "destructive"
        ? "bg-red-600 text-white hover:bg-red-700"
        : "border border-slate-200/90 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800";
  return (
    <button
      type={type}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap disabled:opacity-60 disabled:cursor-not-allowed",
        tone,
        className,
      )}
      {...props}
    />
  );
}

function AccountingAlert({
  children,
  variant = "info",
}: {
  children: ReactNode;
  variant?: "danger" | "info" | "success" | "warning";
}) {
  const tone: Record<string, string> = {
    danger:
      "border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-500/10 dark:text-red-400",
    info: "border-(--frappe-primary-soft-border) bg-(--frappe-primary-soft) text-(--frappe-primary-strong)",
    success:
      "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-500/10 dark:text-emerald-400",
    warning:
      "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/60 dark:bg-amber-500/10 dark:text-amber-400",
  };
  return (
    <div
      role="alert"
      className={cn("rounded-xl border px-4 py-3 text-sm", tone[variant] ?? tone.info)}
    >
      {children}
    </div>
  );
}

function AccountingMetrics({ children }: { children: ReactNode }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">{children}</div>
  );
}

function AccountingMetric({
  label,
  value,
  detail,
}: {
  label: ReactNode;
  value: ReactNode;
  detail?: ReactNode;
}) {
  return (
    <div className={cn(cardClass, "p-4 space-y-1")}>
      <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</p>
      <p className="text-lg font-semibold text-slate-900 dark:text-slate-100">{value}</p>
      {detail ? (
        <p className="text-xs text-slate-500 dark:text-slate-400">{detail}</p>
      ) : null}
    </div>
  );
}

function AccountingTable({
  className,
  ...props
}: TableHTMLAttributes<HTMLTableElement>) {
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200/90 dark:border-slate-800">
      <table
        className={cn(
          "w-full min-w-[560px] border-collapse text-sm",
          "[&_thead_th]:bg-slate-50 [&_thead_th]:px-3 [&_thead_th]:py-2 [&_thead_th]:text-left [&_thead_th]:text-xs [&_thead_th]:font-medium [&_thead_th]:uppercase [&_thead_th]:tracking-wide [&_thead_th]:text-slate-500",
          "dark:[&_thead_th]:bg-slate-800/40 dark:[&_thead_th]:text-slate-400",
          "[&_tbody_td]:border-t [&_tbody_td]:border-slate-200/90 [&_tbody_td]:px-3 [&_tbody_td]:py-2.5 [&_tbody_td]:align-top [&_tbody_td]:text-slate-700",
          "dark:[&_tbody_td]:border-slate-800 dark:[&_tbody_td]:text-slate-300",
          className,
        )}
        {...props}
      />
    </div>
  );
}

function AccountingEmptyTableRow({
  children,
  colSpan,
}: {
  children: ReactNode;
  colSpan: number;
}) {
  return (
    <tr>
      <td colSpan={colSpan} className="!border-t-0">
        <div className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
          {children}
        </div>
      </td>
    </tr>
  );
}

function AccountingDialog({
  children,
  description,
  footer,
  onClose,
  open,
  size,
  title,
}: {
  children: ReactNode;
  description?: ReactNode;
  footer?: ReactNode;
  onClose: () => void;
  open: boolean;
  size?: WorkspaceDialogSize;
  title: ReactNode;
}) {
  return (
    <WorkspaceDialogLayer open={open} onClose={onClose} size={size}>
      <div className="flex max-h-[85vh] flex-col">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200/90 dark:border-slate-800 px-6 py-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              {title}
            </h2>
            {description ? (
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                {description}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded-lg p-1.5 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X aria-hidden="true" size={18} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
        {footer ? (
          <div className="flex items-center justify-end gap-2 border-t border-slate-200/90 dark:border-slate-800 px-6 py-4">
            {footer}
          </div>
        ) : null}
      </div>
    </WorkspaceDialogLayer>
  );
}

type PeriodLock = {
  lockDate: Date;
  lockType: string;
  lockedBy: string;
} | null;

export function TransactionLockingClient({
  canManage,
  initialPeriodLock,
  periods,
}: {
  canManage: boolean;
  initialPeriodLock: PeriodLock;
  periods: Array<{
    id: string;
    name: string;
    startDate: string;
    endDate: string;
    status: string;
  }>;
}) {
  const [periodLock, setPeriodLock] = useState<PeriodLock>(initialPeriodLock);
  const [showLockDialog, setShowLockDialog] = useState(false);
  const [lockDate, setLockDate] = useState(
    initialPeriodLock
      ? new Date(initialPeriodLock.lockDate).toISOString().split("T")[0]
      : new Date().toISOString().split("T")[0],
  );
  const [lockPassword, setLockPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const workflows = [
    {
      href: "/accounting/configuration",
      title: "Accounting Configuration",
      description: "Review the wider policy and period-control settings.",
      icon: Settings2,
    },
    {
      href: "/accounting/journal-entries",
      title: "Manual Journals",
      description: "Check the journal workspace before locking finalized periods.",
      icon: BookOpenText,
    },
    {
      href: "/accounting/bulk-update",
      title: "Bulk Update",
      description: "Return to the accountant maintenance hub.",
      icon: RefreshCcw,
    },
  ];

  async function updateLock(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const result = await updateTransactionLockAction({
        lockDate,
        password: lockPassword || undefined,
        lockType: "FULL",
        lockedBy: "Administrator",
      });
      if (result.ok) {
        setPeriodLock(result.data as PeriodLock);
        setShowLockDialog(false);
        setLockPassword("");
      } else setError(result.error || "Failed to update period lock.");
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "An unexpected error occurred.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <AccountingMetrics>
        <AccountingMetric
          label="Current lock"
          value={
            periodLock
              ? new Date(periodLock.lockDate).toLocaleDateString("en-IN")
              : "Not locked"
          }
          detail="Transactions on or before this date are protected"
        />
        <AccountingMetric
          label="Financial periods"
          value={periods.length}
          detail="Current period definitions available to Accounting"
        />
      </AccountingMetrics>
      {periodLock ? (
        <AccountingAlert variant="warning">
          Records posted on or before{" "}
          <strong>
            {new Date(periodLock.lockDate).toLocaleDateString("en-IN")}
          </strong>{" "}
          are protected against edit or deletion.
        </AccountingAlert>
      ) : (
        <AccountingAlert>
          No transaction lock is active. Apply a period lock after the financial
          records for that window are finalised.
        </AccountingAlert>
      )}
      <AccountingSection
        eyebrow="Accountant"
        title="Connected transaction-locking workflows"
        description="Keep lock decisions close to the related accountant controls and journal review surfaces."
        actions={
          canManage ? (
            <AccountingAction onClick={() => setShowLockDialog(true)}>
              <Lock aria-hidden="true" size={16} />
              Update transaction lock
            </AccountingAction>
          ) : undefined
        }
      >
        <AccountingWorkflowCards items={workflows} />
      </AccountingSection>
      <AccountingSection
        eyebrow="Periods"
        title="Financial period status"
        description="Review the current Accounting period definitions alongside the active transaction lock."
      >
        <AccountingTable>
          <thead>
            <tr>
              <th>Period</th>
              <th>Start date</th>
              <th>End date</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {periods.length === 0 ? (
              <AccountingEmptyTableRow colSpan={4}>
                No accounting periods are configured yet.
              </AccountingEmptyTableRow>
            ) : (
              periods.map((period) => (
                <tr key={period.id}>
                  <td>{period.name}</td>
                  <td>{new Date(period.startDate).toLocaleDateString("en-IN")}</td>
                  <td>{new Date(period.endDate).toLocaleDateString("en-IN")}</td>
                  <td>{period.status.replaceAll("_", " ")}</td>
                </tr>
              ))
            )}
          </tbody>
        </AccountingTable>
      </AccountingSection>
      <AccountingDialog
        open={showLockDialog}
        onClose={() => setShowLockDialog(false)}
        title="Update transaction lock"
        description="Protect finalised records on or before the selected date."
        footer={
          <>
            <AccountingAction
              type="button"
              variant="secondary"
              onClick={() => setShowLockDialog(false)}
            >
              Cancel
            </AccountingAction>
            <AccountingAction
              disabled={loading}
              form="accounting-lock-form"
              type="submit"
            >
              {loading ? (
                <Loader2 aria-hidden="true" className="animate-spin" size={16} />
              ) : null}
              Apply lock
            </AccountingAction>
          </>
        }
      >
        <form
          className="space-y-4"
          id="accounting-lock-form"
          onSubmit={updateLock}
        >
          {error ? <AccountingAlert variant="danger">{error}</AccountingAlert> : null}
          <AccountingField label="Lock through date" required>
            <AccountingInput
              type="date"
              required
              value={lockDate}
              onChange={(event) => setLockDate(event.target.value)}
            />
          </AccountingField>
          <AccountingField
            label="Confirmation password"
            hint="Required only when policy demands elevated confirmation."
          >
            <AccountingInput
              type="password"
              value={lockPassword}
              onChange={(event) => setLockPassword(event.target.value)}
            />
          </AccountingField>
        </form>
      </AccountingDialog>
    </>
  );
}
