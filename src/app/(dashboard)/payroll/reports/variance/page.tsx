import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";
import { getSession } from "@/lib/auth";
import { getPayrollWorkspaceData } from "@/modules/hrms/payroll";
import { formatPayrollMoney } from "@/modules/payroll/service";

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

function Badge({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center rounded-full bg-amber-50 dark:bg-amber-500/10 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-amber-700 dark:text-amber-400">
      {children}
    </span>
  );
}

const tileClass = "rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-3 text-sm";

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

function prevMonth(date: Date) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() - 1, 1));
}

// Phase 61: real variance/anomaly review comparing the current period's
// computed rows against the previous period's, both from the same live
// calculation engine — no separate/duplicate calc path.
export default async function PayrollVarianceReportPage() {
  const session = await getSession();
  if (!session?.user?.orgId) redirect("/login");
  const orgId = session.user.orgId;

  const now = new Date();
  const [current, previous] = await Promise.all([
    getPayrollWorkspaceData(orgId, now),
    getPayrollWorkspaceData(orgId, prevMonth(now)),
  ]);
  const previousByEmployee = new Map(previous.rows.map((r) => [r.employeeId, r]));

  type Flag = { employee: string; issue: string };
  const flags: Flag[] = [];

  for (const row of current.rows) {
    if (row.netPay < 0) flags.push({ employee: row.employeeName, issue: "Negative net pay" });
    if (row.grossEarnings > 0 && row.netPay === 0) flags.push({ employee: row.employeeName, issue: "Zero net pay despite gross earnings" });
    if (row.otHours > 0 && row.otAmount === 0) flags.push({ employee: row.employeeName, issue: "OT hours logged with zero OT amount" });

    const prev = previousByEmployee.get(row.employeeId);
    if (prev && prev.netPay > 0) {
      const changePct = ((row.netPay - prev.netPay) / prev.netPay) * 100;
      if (Math.abs(changePct) >= 25) {
        flags.push({
          employee: row.employeeName,
          issue: `Net pay changed ${changePct > 0 ? "+" : ""}${changePct.toFixed(1)}% vs previous period`,
        });
      }
    }
  }

  const totalChangePct =
    previous.summary.netPayroll > 0
      ? ((current.summary.netPayroll - previous.summary.netPayroll) / previous.summary.netPayroll) * 100
      : null;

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
          title="Payroll Variance & Anomaly Review"
          description={`${current.period.label} vs ${previous.period.label}`}
        />
        <div className="grid gap-3 sm:grid-cols-3">
          <div className={tileClass}>
            <div className="text-xs text-slate-500 dark:text-slate-400">Net Payroll (current)</div>
            <div className="font-semibold text-slate-900 dark:text-slate-100">{formatPayrollMoney(current.summary.netPayroll)}</div>
          </div>
          <div className={tileClass}>
            <div className="text-xs text-slate-500 dark:text-slate-400">Net Payroll (previous)</div>
            <div className="font-semibold text-slate-900 dark:text-slate-100">{formatPayrollMoney(previous.summary.netPayroll)}</div>
          </div>
          <div className={tileClass}>
            <div className="text-xs text-slate-500 dark:text-slate-400">Change</div>
            <div className="font-semibold text-slate-900 dark:text-slate-100">
              {totalChangePct != null ? `${totalChangePct > 0 ? "+" : ""}${totalChangePct.toFixed(1)}%` : "—"}
            </div>
          </div>
        </div>
      </Panel>

      <Panel>
        <SectionHeading
          title="Flags"
          description="Negative pay, zero net despite earnings, OT inconsistency, and >=25% period-over-period swings."
        />
        {flags.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">No anomalies detected this period.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Employee</TableHead>
                <TableHead>Flag</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {flags.map((flag, index) => (
                <TableRow key={index}>
                  <TableCell>{flag.employee}</TableCell>
                  <TableCell>
                    <Badge>
                      <TriangleAlert className="mr-1 inline size-3" aria-hidden="true" />
                      {flag.issue}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Panel>
    </div>
  );
}
