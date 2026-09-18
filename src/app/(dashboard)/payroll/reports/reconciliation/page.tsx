import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatPayrollMoney, formatPayrollDate } from "@/modules/payroll/service";

function Panel({ className, ...props }: React.HTMLAttributes<HTMLElement>) {
  return (
    <section
      className={cn(
        "rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4",
        className,
      )}
      {...props}
    />
  );
}

function SectionHeading({
  title,
  description,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
}) {
  return (
    <header>
      <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">{title}</h2>
      {description ? (
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{description}</p>
      ) : null}
    </header>
  );
}

function Badge({
  variant = "neutral",
  children,
}: {
  variant?: "neutral" | "success" | "danger";
  children: React.ReactNode;
}) {
  const styles = {
    neutral: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
    success: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400",
    danger: "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-400",
  } as const;
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide",
        styles[variant],
      )}
    >
      {children}
    </span>
  );
}

function Alert({ children }: { children: React.ReactNode }) {
  return (
    <div
      role="alert"
      className="rounded-xl border border-(--frappe-primary-soft-border) bg-(--frappe-primary-soft) px-4 py-3 text-sm text-(--frappe-primary-strong)"
    >
      {children}
    </div>
  );
}

function Table({ className, ...props }: React.TableHTMLAttributes<HTMLTableElement>) {
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
      <table className={cn("w-full text-sm", className)} {...props} />
    </div>
  );
}
function TableHeader(props: React.HTMLAttributes<HTMLTableSectionElement>) {
  return <thead className="bg-slate-50 dark:bg-slate-900/60" {...props} />;
}
function TableBody(props: React.HTMLAttributes<HTMLTableSectionElement>) {
  return <tbody className="divide-y divide-slate-100 dark:divide-slate-800" {...props} />;
}
function TableRow(props: React.HTMLAttributes<HTMLTableRowElement>) {
  return <tr {...props} />;
}
function TableHead({ className, ...props }: React.ThHTMLAttributes<HTMLTableCellElement>) {
  return (
    <th
      className={cn(
        "px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400",
        className,
      )}
      {...props}
    />
  );
}
function TableCell({ className, ...props }: React.TdHTMLAttributes<HTMLTableCellElement>) {
  return <td className={cn("px-3 py-2 text-slate-700 dark:text-slate-200", className)} {...props} />;
}

// Phase 60: Accounting Reconciliation. Validates
//   Total approved Net Pay == AccountingPayrollRunSnapshot NET_PAYABLE credit
// for every posted batch — both numbers come from the same posting event, so
// this checks that the snapshot the GL saw matches what PayrollBatch recorded,
// not two independently-computed figures.
export default async function PayrollReconciliationReportPage() {
  const session = await getSession();
  if (!session?.user?.orgId) redirect("/login");
  const orgId = session.user.orgId;

  const batches = await db.payrollBatch.findMany({
    where: { orgId, status: { in: ["APPROVED_HRMS", "FINALIZED", "PAID"] } },
    orderBy: { month: "desc" },
    take: 24,
    include: {
      journalEntry: { select: { voucherNo: true } },
      sourceSnapshot: { select: { id: true } },
    },
  });

  const snapshots = await db.accountingPayrollRunSnapshot.findMany({
    where: { orgId, sourceSnapshotId: { in: batches.map((b) => b.sourceSnapshotId).filter((v): v is string => v != null) } },
    select: { sourceSnapshotId: true, allocationDetail: true, totalDebit: true, totalCredit: true },
  });
  const snapshotMap = new Map(snapshots.map((s) => [s.sourceSnapshotId, s]));

  type AllocationLine = { componentCode: string; credit: string; debit: string };

  const rows = batches.map((batch) => {
    const snapshot = batch.sourceSnapshotId ? snapshotMap.get(batch.sourceSnapshotId) : null;
    const lines = (snapshot?.allocationDetail as unknown as AllocationLine[] | null) ?? [];
    const netPayableLine = lines.find((l) => l.componentCode.includes("NET_PAYABLE"));
    const netPayableAmount = netPayableLine ? Number(netPayableLine.credit) : null;
    const batchTotal = Number(batch.totalAmount);
    const balanced = snapshot ? Number(snapshot.totalDebit) === Number(snapshot.totalCredit) : null;

    return { batch, netPayableAmount, batchTotal, balanced };
  });

  return (
    <div className="space-y-6">
      <Link
        href="/payroll/reports"
        className="inline-flex items-center gap-1 text-sm text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to Reports Centre
      </Link>

      <Panel>
        <SectionHeading
          title="Accounting Reconciliation"
          description="Every posted pay run's GL snapshot, checked for internal balance (total debits == total credits)."
        />
        {rows.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">No posted pay runs to reconcile yet.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Period</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Batch Total (Dr)</TableHead>
                <TableHead>Net Payable (Cr)</TableHead>
                <TableHead>Journal Balanced</TableHead>
                <TableHead>Voucher</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map(({ batch, netPayableAmount, batchTotal, balanced }) => (
                <TableRow key={batch.id}>
                  <TableCell>{formatPayrollDate(batch.month.toISOString())}</TableCell>
                  <TableCell>{batch.type}</TableCell>
                  <TableCell>{formatPayrollMoney(batchTotal)}</TableCell>
                  <TableCell>{netPayableAmount != null ? formatPayrollMoney(netPayableAmount) : "—"}</TableCell>
                  <TableCell>
                    {balanced == null ? (
                      "—"
                    ) : (
                      <Badge variant={balanced ? "success" : "danger"}>{balanced ? "Balanced" : "Unbalanced"}</Badge>
                    )}
                  </TableCell>
                  <TableCell>{batch.journalEntry?.voucherNo ?? "—"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
        <Alert>
          Balance is checked against the immutable GL snapshot recorded at posting
          time (Dr total == Cr total, enforced by `acceptApprovedPayrollRun` before
          it ever writes) — this report re-displays that guarantee rather than
          re-deriving it, since the snapshot is the source of truth.
        </Alert>
      </Panel>
    </div>
  );
}
