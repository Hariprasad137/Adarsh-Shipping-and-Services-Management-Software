"use client";

/* eslint-disable @typescript-eslint/no-explicit-any */

import { Loader2, Plus } from "lucide-react";
import {
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  useState,
} from "react";
import { WorkspaceDialogLayer } from "@/components/layout/workspace-dialog";
import { cn } from "@/lib/utils";
import {
  createJobCostingAction,
  getJobCostingAction,
} from "@/modules/accounting/actions";
import { ListPagination, paginate } from "@/components/data-display/list-pagination";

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
            <p className="text-sm text-slate-500 dark:text-slate-400">{description}</p>
          ) : null}
        </div>
        {actions}
      </div>
      {children}
    </section>
  );
}

function AccountingField({ children, label, required }: { children: ReactNode; label?: ReactNode; required?: boolean }) {
  return (
    <div className="space-y-1">
      {label ? (
        <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
          {label}
          {required ? <span aria-hidden="true"> *</span> : null}
        </label>
      ) : null}
      {children}
    </div>
  );
}

function AccountingInput({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(fieldClass, className)} {...props} />;
}

function AccountingSelect({
  children,
  className,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cn(fieldClass, className)} {...props}>
      {children}
    </select>
  );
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

function AccountingMetrics({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">{children}</div>;
}

function AccountingMetric({ label, value, detail }: { label: ReactNode; value: ReactNode; detail?: ReactNode }) {
  return (
    <div className={cn(cardClass, "p-4 space-y-1")}>
      <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</p>
      <p className="text-lg font-semibold text-slate-900 dark:text-slate-100">{value}</p>
      {detail ? <p className="text-xs text-slate-500 dark:text-slate-400">{detail}</p> : null}
    </div>
  );
}

function AccountingTable({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200/90 dark:border-slate-800">
      <table
        className={cn(
          "w-full min-w-[720px] border-collapse text-sm",
          "[&_thead_th]:bg-slate-50 [&_thead_th]:px-3 [&_thead_th]:py-2 [&_thead_th]:text-left [&_thead_th]:text-xs [&_thead_th]:font-medium [&_thead_th]:uppercase [&_thead_th]:tracking-wide [&_thead_th]:text-slate-500",
          "dark:[&_thead_th]:bg-slate-800/40 dark:[&_thead_th]:text-slate-400",
          "[&_tbody_td]:border-t [&_tbody_td]:border-slate-200/90 [&_tbody_td]:px-3 [&_tbody_td]:py-2.5 [&_tbody_td]:align-top [&_tbody_td]:text-slate-700",
          "dark:[&_tbody_td]:border-slate-800 dark:[&_tbody_td]:text-slate-300",
        )}
      >
        {children}
      </table>
    </div>
  );
}

function AccountingEmptyTableRow({ children, colSpan }: { children: ReactNode; colSpan: number }) {
  return (
    <tr>
      <td colSpan={colSpan} className="!border-t-0">
        <div className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">{children}</div>
      </td>
    </tr>
  );
}

const badgeTones: Record<string, string> = {
  success: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400",
  danger: "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-400",
  warning: "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400",
  neutral: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
};

function AccountingStatus({ status }: { status: string | null | undefined }) {
  const normalized = (status ?? "UNKNOWN").toUpperCase();
  const tone =
    normalized.includes("OPEN") || normalized.includes("ACTIVE")
      ? "success"
      : normalized.includes("CLOSED") || normalized.includes("CANCEL")
        ? "neutral"
        : "warning";
  return (
    <span className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium", badgeTones[tone])}>
      {normalized.replaceAll("_", " ")}
    </span>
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
    <div role="alert" className={cn("rounded-xl border px-4 py-3 text-sm", tone[variant] ?? tone.info)}>
      {children}
    </div>
  );
}

function AccountingDialog({
  children,
  description,
  footer,
  onClose,
  open,
  title,
}: {
  children: ReactNode;
  description?: ReactNode;
  footer?: ReactNode;
  onClose: () => void;
  open: boolean;
  title: ReactNode;
}) {
  return (
    <WorkspaceDialogLayer open={open} onClose={onClose} size="wide">
      <div className="flex max-h-[85vh] flex-col">
        <div className="border-b border-slate-200/90 dark:border-slate-800 px-6 py-4">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">{title}</h2>
          {description ? (
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{description}</p>
          ) : null}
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

function AccountingRecordCard({
  children,
  disabled,
  onClick,
}: {
  children: ReactNode;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={cn(
        cardClass,
        "flex w-full flex-col gap-3 p-4 text-left transition-colors hover:border-(--frappe-primary) disabled:opacity-60 disabled:cursor-not-allowed",
      )}
    >
      {children}
    </button>
  );
}

interface Job {
  id: string;
  jobCode: string;
  jobName: string;
  customerName: string;
  startDate: Date;
  expectedEndDate: Date | null;
  contractValue: number;
  actualRevenue: number;
  actualExpense: number;
  netProfit: number;
  marginPercent: number;
  status: string;
}

export function JobsClient({
  customers,
  jobs,
}: {
  jobs: Job[];
  customers: Array<{ id: string; name: string }>;
}) {
  const [showCreate, setShowCreate] = useState(false);
  const [selectedJob, setSelectedJob] = useState<any | null>(null);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [jobName, setJobName] = useState("");
  const [customer, setCustomer] = useState("");
  const [contractValue, setContractValue] = useState("");
  const [startDate, setStartDate] = useState(
    new Date().toISOString().split("T")[0],
  );
  const [expectedEndDate, setExpectedEndDate] = useState("");
  const [costCentre, setCostCentre] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(25);
  const { totalPages, currentPage, paginated } = paginate(jobs, page, rowsPerPage);
  const totalContractValue = jobs.reduce(
    (sum, job) => sum + job.contractValue,
    0,
  );
  const totalNetProfit = jobs.reduce((sum, job) => sum + job.netProfit, 0);
  const activeJobs = jobs.filter((job) => job.status === "OPEN").length;
  const averageMargin =
    jobs.length > 0 ? (totalNetProfit / (totalContractValue || 1)) * 100 : 0;

  async function createJob(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setSuccess(null);
    if (!customer) return setError("Please select a customer.");
    const numericContractValue = Number(contractValue);
    if (!Number.isFinite(numericContractValue) || numericContractValue < 0)
      return setError("Please enter a valid contract value.");

    setLoading(true);
    try {
      const result = await createJobCostingAction({
        jobName,
        customerId: customer,
        startDate,
        expectedEndDate: expectedEndDate || undefined,
        contractValue: numericContractValue,
        costCentre,
      });
      if (result.ok) {
        setSuccess("Cargo job created and initialised.");
        setJobName("");
        setCustomer("");
        setContractValue("");
        setCostCentre("");
        window.setTimeout(() => window.location.reload(), 1200);
      } else setError(result.error || "Failed to create cargo job.");
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "An unexpected error occurred.",
      );
    } finally {
      setLoading(false);
    }
  }

  async function viewJob(job: Job) {
    setLoadingDetails(true);
    try {
      const result = await getJobCostingAction(job.id);
      if (result.ok) setSelectedJob(result.data);
      else alert(result.error || "Failed to load job details.");
    } catch (caught) {
      alert(caught instanceof Error ? caught.message : "An error occurred.");
    } finally {
      setLoadingDetails(false);
    }
  }

  return (
    <div className="space-y-4">
      <AccountingMetrics>
        <AccountingMetric
          label="Contract value"
          value={`₹${totalContractValue.toLocaleString("en-IN", { minimumFractionDigits: 2 })}`}
          detail="Total active contract pipeline"
        />
        <AccountingMetric
          label="Actual net profit"
          value={`₹${totalNetProfit.toLocaleString("en-IN", { minimumFractionDigits: 2 })}`}
          detail="Posted income less posted expense"
        />
        <AccountingMetric
          label="Average margin"
          value={`${averageMargin.toFixed(1)}%`}
          detail="Across the visible cargo register"
        />
        <AccountingMetric
          label="Active jobs"
          value={activeJobs}
          detail="Cargo jobs currently open"
        />
      </AccountingMetrics>

      <AccountingSection
        eyebrow="Job accounting"
        title="Cargo costing register"
        description="Select a job to inspect its sales, purchases, and linked general-ledger postings."
        actions={
          <AccountingAction onClick={() => setShowCreate(true)} variant="primary">
            <Plus aria-hidden="true" size={16} />
            New costing job
          </AccountingAction>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {paginated.map((job) => (
            <AccountingRecordCard
              disabled={loadingDetails}
              key={job.id}
              onClick={() => viewJob(job)}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {job.jobName}
                  </h3>
                  <small className="text-xs text-slate-500 dark:text-slate-400">
                    {job.jobCode} · {job.customerName}
                  </small>
                </div>
                <AccountingStatus status={job.status} />
              </div>
              <dl className="grid grid-cols-3 gap-2 text-xs [&>div>dt]:text-slate-500 dark:[&>div>dt]:text-slate-400 [&>div>dd]:mt-0.5 [&>div>dd]:font-medium [&>div>dd]:text-slate-900 dark:[&>div>dd]:text-slate-100">
                <div>
                  <dt>Contract</dt>
                  <dd>₹{job.contractValue.toLocaleString("en-IN")}</dd>
                </div>
                <div>
                  <dt>Expense</dt>
                  <dd>₹{job.actualExpense.toLocaleString("en-IN")}</dd>
                </div>
                <div>
                  <dt>Margin</dt>
                  <dd>{job.marginPercent.toFixed(1)}%</dd>
                </div>
              </dl>
              <div className="flex items-center justify-between gap-3 text-xs">
                <span className="text-slate-500 dark:text-slate-400">
                  {new Date(job.startDate).toLocaleDateString("en-IN")}
                </span>
                <strong
                  className={
                    job.netProfit >= 0
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-red-600 dark:text-red-400"
                  }
                >
                  ₹{job.netProfit.toLocaleString("en-IN")} net
                </strong>
              </div>
            </AccountingRecordCard>
          ))}
        </div>
        {jobs.length > 0 ? (
          <ListPagination
            page={currentPage}
            totalPages={totalPages}
            totalItems={jobs.length}
            rowsPerPage={rowsPerPage}
            onPageChange={setPage}
            onRowsPerPageChange={(value) => {
              setRowsPerPage(value);
              setPage(1);
            }}
            itemLabel="jobs"
          />
        ) : null}
      </AccountingSection>

      <AccountingDialog
        open={Boolean(selectedJob)}
        onClose={() => setSelectedJob(null)}
        title={selectedJob ? `${selectedJob.jobName} details` : "Job details"}
        description={
          selectedJob
            ? `${selectedJob.jobCode} · ${selectedJob.customer?.name || "Customer"}`
            : undefined
        }
      >
        {selectedJob ? (
          <div className="space-y-4">
            <AccountingMetrics>
              <AccountingMetric
                label="Contract value"
                value={`₹${Number(selectedJob.contractValue).toLocaleString("en-IN", { minimumFractionDigits: 2 })}`}
              />
              <AccountingMetric
                label="Total invoiced"
                value={`₹${selectedJob.salesInvoices
                  .reduce(
                    (sum: number, invoice: any) =>
                      sum + Number(invoice.grandTotal),
                    0,
                  )
                  .toLocaleString("en-IN", { minimumFractionDigits: 2 })}`}
              />
              <AccountingMetric
                label="Purchase cost"
                value={`₹${selectedJob.purchaseInvoices
                  .reduce(
                    (sum: number, invoice: any) =>
                      sum + Number(invoice.grandTotal),
                    0,
                  )
                  .toLocaleString("en-IN", { minimumFractionDigits: 2 })}`}
              />
            </AccountingMetrics>
            <AccountingTable>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Account</th>
                  <th>Debit</th>
                  <th>Credit</th>
                  <th>Remarks</th>
                </tr>
              </thead>
              <tbody>
                {selectedJob.glEntries.length === 0 ? (
                  <AccountingEmptyTableRow colSpan={5}>
                    No ledger transactions are linked to this cargo job.
                  </AccountingEmptyTableRow>
                ) : (
                  selectedJob.glEntries.map((entry: any) => (
                    <tr key={entry.id}>
                      <td>
                        {new Date(entry.postingDate).toLocaleDateString("en-IN")}
                      </td>
                      <td>
                        <strong className="text-slate-900 dark:text-slate-100">
                          {entry.account.accountName}
                        </strong>
                        <small className="block text-xs text-slate-500 dark:text-slate-400">
                          {entry.account.accountCode}
                        </small>
                      </td>
                      <td className="font-mono tabular-nums">
                        {Number(entry.debit) > 0
                          ? `₹${Number(entry.debit).toLocaleString("en-IN", { minimumFractionDigits: 2 })}`
                          : "—"}
                      </td>
                      <td className="font-mono tabular-nums">
                        {Number(entry.credit) > 0
                          ? `₹${Number(entry.credit).toLocaleString("en-IN", { minimumFractionDigits: 2 })}`
                          : "—"}
                      </td>
                      <td>{entry.remarks || "—"}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </AccountingTable>
          </div>
        ) : null}
      </AccountingDialog>

      <AccountingDialog
        open={showCreate}
        onClose={() => setShowCreate(false)}
        title="Initialise cargo job"
        description="Create the costing record used to connect contract value, invoices, purchases, and ledger activity."
        footer={
          <>
            <AccountingAction
              type="button"
              variant="secondary"
              onClick={() => setShowCreate(false)}
            >
              Cancel
            </AccountingAction>
            <AccountingAction
              disabled={loading}
              form="accounting-job-form"
              type="submit"
              variant="primary"
            >
              {loading ? <Loader2 aria-hidden="true" className="animate-spin" size={16} /> : null}
              Initialise job
            </AccountingAction>
          </>
        }
      >
        <form
          className="space-y-4"
          id="accounting-job-form"
          onSubmit={createJob}
        >
          {error ? <AccountingAlert variant="danger">{error}</AccountingAlert> : null}
          {success ? (
            <AccountingAlert variant="success">{success}</AccountingAlert>
          ) : null}
          <AccountingField label="Cargo job name" required>
            <AccountingInput
              required
              value={jobName}
              onChange={(event) => setJobName(event.target.value)}
            />
          </AccountingField>
          <AccountingField label="Customer" required>
            <AccountingSelect
              required
              value={customer}
              onChange={(event) => setCustomer(event.target.value)}
            >
              <option value="">Select customer</option>
              {customers.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </AccountingSelect>
          </AccountingField>
          <AccountingField label="Contract value" required>
            <AccountingInput
              required
              type="number"
              min="0"
              step="0.01"
              value={contractValue}
              onChange={(event) => setContractValue(event.target.value)}
            />
          </AccountingField>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <AccountingField label="Start date" required>
              <AccountingInput type="date"
                required
                value={startDate}
                onChange={(event) => setStartDate(event.target.value)}
              />
            </AccountingField>
            <AccountingField label="Expected end date">
              <AccountingInput type="date"
                value={expectedEndDate}
                onChange={(event) => setExpectedEndDate(event.target.value)}
              />
            </AccountingField>
          </div>
          <AccountingField label="Cost centre">
            <AccountingInput
              value={costCentre}
              onChange={(event) => setCostCentre(event.target.value)}
            />
          </AccountingField>
        </form>
      </AccountingDialog>
    </div>
  );
}
