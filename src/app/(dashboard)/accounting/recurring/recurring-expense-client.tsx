"use client";

import { Loader2, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
  useMemo,
  useState,
  useTransition,
} from "react";
import { toast } from "@/modules/notifications/client";
import { cn } from "@/lib/utils";
import {
  cancelRecurringExpenseProfileAction,
  createRecurringExpenseProfileAction,
  generateDueRecurringExpensesAction,
  generateRecurringExpenseOccurrenceAction,
  pauseRecurringExpenseProfileAction,
  resumeRecurringExpenseProfileAction,
  skipRecurringExpenseOccurrenceAction,
} from "@/modules/accounting/recurring-expense-actions";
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

function AccountingField({
  children,
  label,
  required,
  span,
}: {
  children: ReactNode;
  label?: ReactNode;
  required?: boolean;
  span?: boolean;
}) {
  return (
    <div className={cn("space-y-1", span && "sm:col-span-2 lg:col-span-4")}>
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

function AccountingTextarea({
  className,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(fieldClass, className)} {...props} />;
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

function AccountingMetric({ label, value }: { label: ReactNode; value: ReactNode }) {
  return (
    <div className={cn(cardClass, "p-4 space-y-1")}>
      <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</p>
      <p className="text-lg font-semibold text-slate-900 dark:text-slate-100">{value}</p>
    </div>
  );
}

function AccountingTable({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200/90 dark:border-slate-800">
      <table
        className={cn(
          "w-full min-w-[960px] border-collapse text-sm",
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
    normalized.includes("ACTIVE") || normalized.includes("GENERATED")
      ? "success"
      : normalized.includes("CANCEL") || normalized.includes("FAILED")
        ? "danger"
        : normalized.includes("PAUSED") || normalized.includes("SKIPPED")
          ? "warning"
          : "neutral";
  return (
    <span className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium", badgeTones[tone])}>
      {normalized.replaceAll("_", " ")}
    </span>
  );
}

function AccountingDetailList({ children }: { children: ReactNode }) {
  return (
    <dl className="grid grid-cols-1 sm:grid-cols-3 gap-x-6 gap-y-3 [&>div>dt]:text-xs [&>div>dt]:font-medium [&>div>dt]:text-slate-500 dark:[&>div>dt]:text-slate-400 [&>div>dd]:text-sm [&>div>dd]:text-slate-900 dark:[&>div>dd]:text-slate-100 [&>div>dd]:mt-0.5">
      {children}
    </dl>
  );
}

function AccountingDetail({ label, value }: { label: ReactNode; value: ReactNode }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{value ?? "—"}</dd>
    </div>
  );
}

type VendorOption = { id: string; name: string; email: string | null };
type BranchOption = { id: string; name: string };
type ExpenseAccountOption = { id: string; accountCode: string; accountName: string };
type ProfileRecord = {
  id: string;
  templateName: string;
  vendorId: string;
  expenseAccountId: string;
  amount: string;
  taxRate: number;
  frequency: string;
  startDate: string;
  endDate: string | null;
  nextDueDate: string;
  narration: string | null;
  paymentMethod: string | null;
  paymentTermName: string | null;
  isActive: boolean;
  vendor: VendorOption;
  branch: BranchOption | null;
  expenseAccount: ExpenseAccountOption;
  runs: Array<{
    id: string;
    dueDate: string;
    runStatus: string;
    generatedPurchaseInvoiceId: string | null;
    failureReason: string | null;
    createdAt: string;
  }>;
};

export function RecurringExpenseClient({
  vendors,
  branches,
  expenseAccounts,
  profiles,
  summary,
  canManageTemplates,
  canProcessOccurrences,
}: {
  vendors: VendorOption[];
  branches: BranchOption[];
  expenseAccounts: ExpenseAccountOption[];
  profiles: ProfileRecord[];
  summary: {
    total: number;
    active: number;
    paused: number;
    dueNow: number;
  };
  canManageTemplates: boolean;
  canProcessOccurrences: boolean;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [templateName, setTemplateName] = useState("");
  const [vendorId, setVendorId] = useState(vendors[0]?.id ?? "");
  const [expenseAccountId, setExpenseAccountId] = useState(expenseAccounts[0]?.id ?? "");
  const [branchId, setBranchId] = useState("");
  const [amount, setAmount] = useState("");
  const [taxRate, setTaxRate] = useState("18");
  const [frequency, setFrequency] = useState<"DAILY" | "WEEKLY" | "MONTHLY" | "QUARTERLY" | "YEARLY">("MONTHLY");
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [endDate, setEndDate] = useState("");
  const [nextDueDate, setNextDueDate] = useState(new Date().toISOString().slice(0, 10));
  const [paymentMethod, setPaymentMethod] = useState("");
  const [paymentTermName, setPaymentTermName] = useState("");
  const [narration, setNarration] = useState("");
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(25);
  const { totalPages, currentPage, paginated } = paginate(profiles, page, rowsPerPage);

  const estimatedTotals = useMemo(() => {
    const subtotal = Number(amount || 0);
    const tax = subtotal * (Number(taxRate || 0) / 100);
    return { subtotal, tax, total: subtotal + tax };
  }, [amount, taxRate]);

  function runAction(actionKey: string, work: () => Promise<void>) {
    setBusyAction(actionKey);
    startTransition(async () => {
      try {
        await work();
        router.refresh();
      } finally {
        setBusyAction(null);
      }
    });
  }

  function createProfile() {
    runAction("create-expense-profile", async () => {
      const result = await createRecurringExpenseProfileAction({
        templateName,
        vendorId,
        expenseAccountId,
        amount,
        taxRate,
        frequency,
        branchId: branchId || null,
        startDate,
        endDate: endDate || null,
        nextDueDate: nextDueDate || null,
        narration: narration || null,
        paymentMethod: paymentMethod || null,
        paymentTermName: paymentTermName || null,
      });
      if (!result.ok) throw new Error(result.error);
      toast.success("Recurring bill profile created");
      setTemplateName("");
      setAmount("");
      setNarration("");
      setPaymentMethod("");
      setPaymentTermName("");
    });
  }

  function processDue() {
    runAction("process-due-expenses", async () => {
      const result = await generateDueRecurringExpensesAction();
      if (!result.ok) throw new Error(result.error);
      const generated = (result.data as Array<{ status: string }>).filter((entry) => entry.status === "GENERATED").length;
      toast.success(generated > 0 ? `${generated} recurring bill occurrence(s) generated` : "No due recurring bills needed processing");
    });
  }

  return (
    <div className="space-y-4">
      <AccountingMetrics>
        <AccountingMetric label="Bill profiles" value={summary.total} />
        <AccountingMetric label="Active" value={summary.active} />
        <AccountingMetric label="Paused" value={summary.paused} />
        <AccountingMetric label="Due now" value={summary.dueNow} />
      </AccountingMetrics>

      {canManageTemplates ? (
        <AccountingSection
          eyebrow="Recurring bills"
          title="Create recurring bill profile"
          description="Capture vendor, expense account, cadence, and bill metadata for draft purchase-invoice generation."
          actions={
            <AccountingAction
              variant="primary"
              disabled={isPending && busyAction === "create-expense-profile"}
              onClick={() => createProfile()}
            >
              {isPending && busyAction === "create-expense-profile" ? (
                <Loader2 className="animate-spin" size={16} />
              ) : (
                <Plus size={16} />
              )}
              Create bill profile
            </AccountingAction>
          }
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <AccountingField label="Template name" required>
              <AccountingInput value={templateName} onChange={(event) => setTemplateName(event.target.value)} />
            </AccountingField>
            <AccountingField label="Vendor" required>
              <AccountingSelect value={vendorId} onChange={(event) => setVendorId(event.target.value)}>
                {vendors.map((vendor) => (
                  <option key={vendor.id} value={vendor.id}>{vendor.name}</option>
                ))}
              </AccountingSelect>
            </AccountingField>
            <AccountingField label="Expense account" required>
              <AccountingSelect value={expenseAccountId} onChange={(event) => setExpenseAccountId(event.target.value)}>
                {expenseAccounts.map((account) => (
                  <option key={account.id} value={account.id}>
                    {account.accountCode} — {account.accountName}
                  </option>
                ))}
              </AccountingSelect>
            </AccountingField>
            <AccountingField label="Branch">
              <AccountingSelect value={branchId} onChange={(event) => setBranchId(event.target.value)}>
                <option value="">Global / Head office</option>
                {branches.map((branch) => (
                  <option key={branch.id} value={branch.id}>{branch.name}</option>
                ))}
              </AccountingSelect>
            </AccountingField>
            <AccountingField label="Amount" required>
              <AccountingInput type="number" min="0.01" step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} />
            </AccountingField>
            <AccountingField label="Tax rate" required>
              <AccountingInput type="number" min="0" step="0.01" value={taxRate} onChange={(event) => setTaxRate(event.target.value)} />
            </AccountingField>
            <AccountingField label="Frequency" required>
              <AccountingSelect value={frequency} onChange={(event) => setFrequency(event.target.value as typeof frequency)}>
                <option value="DAILY">Daily</option>
                <option value="WEEKLY">Weekly</option>
                <option value="MONTHLY">Monthly</option>
                <option value="QUARTERLY">Quarterly</option>
                <option value="YEARLY">Yearly</option>
              </AccountingSelect>
            </AccountingField>
            <AccountingField label="Start date" required>
              <AccountingInput type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} />
            </AccountingField>
            <AccountingField label="Next due date">
              <AccountingInput type="date" value={nextDueDate} onChange={(event) => setNextDueDate(event.target.value)} />
            </AccountingField>
            <AccountingField label="End date">
              <AccountingInput type="date" value={endDate} onChange={(event) => setEndDate(event.target.value)} />
            </AccountingField>
            <AccountingField label="Payment method">
              <AccountingInput value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value)} placeholder="BANK_TRANSFER / UPI / etc." />
            </AccountingField>
            <AccountingField label="Payment term">
              <AccountingInput value={paymentTermName} onChange={(event) => setPaymentTermName(event.target.value)} placeholder="Net 30" />
            </AccountingField>
            <AccountingField label="Narration" span>
              <AccountingTextarea rows={3} value={narration} onChange={(event) => setNarration(event.target.value)} />
            </AccountingField>
          </div>
          <AccountingDetailList>
            <AccountingDetail label="Estimated subtotal" value={estimatedTotals.subtotal.toLocaleString("en-IN", { minimumFractionDigits: 2 })} />
            <AccountingDetail label="Estimated tax" value={estimatedTotals.tax.toLocaleString("en-IN", { minimumFractionDigits: 2 })} />
            <AccountingDetail label="Estimated total" value={estimatedTotals.total.toLocaleString("en-IN", { minimumFractionDigits: 2 })} />
          </AccountingDetailList>
        </AccountingSection>
      ) : null}

      <AccountingSection
        eyebrow="Bill profiles"
        title="Recurring bill register"
        description="Generate draft purchase invoices, pause or resume billing cadences, skip due dates, and review recent run lineage."
        actions={
          canProcessOccurrences ? (
            <AccountingAction
              variant="primary"
              disabled={isPending && busyAction === "process-due-expenses"}
              onClick={() => processDue()}
            >
              {isPending && busyAction === "process-due-expenses" ? (
                <Loader2 className="animate-spin" size={16} />
              ) : null}
              Process due bills
            </AccountingAction>
          ) : undefined
        }
      >
        <AccountingTable>
          <thead>
            <tr>
              <th>Template</th>
              <th>Vendor</th>
              <th>Expense account</th>
              <th>Next due</th>
              <th>Amount</th>
              <th>Status</th>
              <th>Recent runs</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {profiles.length === 0 ? (
              <AccountingEmptyTableRow colSpan={8}>
                No recurring bill profiles are configured yet.
              </AccountingEmptyTableRow>
            ) : (
              paginated.map((profile) => (
                <tr key={profile.id}>
                  <td>
                    <div>
                      <strong className="text-slate-900 dark:text-slate-100">{profile.templateName}</strong>
                      <div className="text-xs text-slate-500 dark:text-slate-400">{profile.narration || "No narration"}</div>
                    </div>
                  </td>
                  <td>{profile.vendor.name}</td>
                  <td>{profile.expenseAccount.accountCode} — {profile.expenseAccount.accountName}</td>
                  <td>{new Date(profile.nextDueDate).toLocaleDateString("en-IN")}</td>
                  <td>
                    ₹{(
                      Number(profile.amount) * (1 + Number(profile.taxRate) / 100)
                    ).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                  </td>
                  <td>
                    <AccountingStatus status={profile.isActive ? "ACTIVE" : "PAUSED"} />
                  </td>
                  <td>
                    {profile.runs.length === 0 ? (
                      <span className="text-xs text-slate-500 dark:text-slate-400">No runs yet</span>
                    ) : (
                      profile.runs.map((run) => (
                        <div key={run.id} className="text-xs text-slate-500 dark:text-slate-400">
                          {new Date(run.dueDate).toLocaleDateString("en-IN")} · {run.runStatus}
                          {run.generatedPurchaseInvoiceId || run.failureReason
                            ? ` — ${run.generatedPurchaseInvoiceId || run.failureReason}`
                            : ""}
                        </div>
                      ))
                    )}
                  </td>
                  <td>
                    <div className="flex flex-wrap items-center gap-2">
                      {canProcessOccurrences ? (
                        <>
                          <AccountingAction
                            variant="secondary"
                            disabled={isPending && busyAction === `generate-expense-${profile.id}`}
                            onClick={() =>
                              runAction(`generate-expense-${profile.id}`, async () => {
                                const result = await generateRecurringExpenseOccurrenceAction(profile.id);
                                if (!result.ok) throw new Error(result.error);
                                toast.success("Draft purchase invoice generated");
                              })
                            }
                          >
                            Generate
                          </AccountingAction>
                          <AccountingAction
                            variant="secondary"
                            disabled={isPending && busyAction === `skip-expense-${profile.id}`}
                            onClick={() =>
                              runAction(`skip-expense-${profile.id}`, async () => {
                                const result = await skipRecurringExpenseOccurrenceAction(profile.id);
                                if (!result.ok) throw new Error(result.error);
                                toast.success("Recurring bill occurrence skipped");
                              })
                            }
                          >
                            Skip
                          </AccountingAction>
                        </>
                      ) : null}
                      {canManageTemplates ? (
                        profile.isActive ? (
                          <AccountingAction
                            variant="secondary"
                            disabled={isPending && busyAction === `pause-expense-${profile.id}`}
                            onClick={() =>
                              runAction(`pause-expense-${profile.id}`, async () => {
                                const result = await pauseRecurringExpenseProfileAction(profile.id);
                                if (!result.ok) throw new Error(result.error);
                                toast.success("Recurring bill profile paused");
                              })
                            }
                          >
                            Pause
                          </AccountingAction>
                        ) : (
                          <AccountingAction
                            variant="secondary"
                            disabled={isPending && busyAction === `resume-expense-${profile.id}`}
                            onClick={() =>
                              runAction(`resume-expense-${profile.id}`, async () => {
                                const result = await resumeRecurringExpenseProfileAction(profile.id);
                                if (!result.ok) throw new Error(result.error);
                                toast.success("Recurring bill profile resumed");
                              })
                            }
                          >
                            Resume
                          </AccountingAction>
                        )
                      ) : null}
                      {canManageTemplates ? (
                        <AccountingAction
                          variant="destructive"
                          disabled={isPending && busyAction === `cancel-expense-${profile.id}`}
                          onClick={() =>
                            runAction(`cancel-expense-${profile.id}`, async () => {
                              const result = await cancelRecurringExpenseProfileAction(profile.id);
                              if (!result.ok) throw new Error(result.error);
                              toast.success("Recurring bill profile cancelled");
                            })
                          }
                        >
                          Cancel
                        </AccountingAction>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </AccountingTable>
        {profiles.length > 0 ? (
          <ListPagination
            page={currentPage}
            totalPages={totalPages}
            totalItems={profiles.length}
            rowsPerPage={rowsPerPage}
            onPageChange={setPage}
            onRowsPerPageChange={(value) => {
              setRowsPerPage(value);
              setPage(1);
            }}
            itemLabel="profiles"
          />
        ) : null}
      </AccountingSection>
    </div>
  );
}
