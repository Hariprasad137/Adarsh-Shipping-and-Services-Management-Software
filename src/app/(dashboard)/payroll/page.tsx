import Link from "next/link";
import { redirect } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  CalendarCheck2,
  CheckCircle2,
  ListChecks,
  ShieldCheck,
  Users,
  Wallet,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { getSession } from "@/lib/auth";
import { getPayrollModuleSnapshot, formatPayrollMoney, formatPayrollDate } from "@/modules/payroll/service";
import { listOffCyclePayrollBatches } from "@/modules/hrms/off-cycle-payroll";
import { listTerminationPayrollBatches } from "@/modules/hrms/termination-payroll";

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
  actions,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">{title}</h2>
        {description ? (
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{description}</p>
        ) : null}
      </div>
      {actions ? <div>{actions}</div> : null}
    </header>
  );
}

function Badge({
  variant = "neutral",
  children,
}: {
  variant?: "neutral" | "warning";
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide",
        variant === "warning"
          ? "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400"
          : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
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
      className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-300"
    >
      {children}
    </div>
  );
}

const primaryButtonClass =
  "inline-flex items-center rounded-lg bg-(--frappe-primary) px-3.5 py-2 text-sm font-medium text-white shadow-sm hover:bg-(--frappe-primary-hover)";
const secondaryButtonClass =
  "inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800";
const tileClass = "rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-4";

// Phase 3, tightened for visual parity with the captured Zoho Payroll home
// dashboard (docs/payroll/ZOHO_PAYROLL_REFERENCE_MANIFEST.md, page 00001):
// Upcoming Payrun + To Do Tasks side by side, then Benefits and Deductions +
// Employee Summary side by side, then Payroll Cost Summary — same section
// order and card shape as the reference, backed by live Monolith data.
export default async function PayrollDashboardPage() {
  const session = await getSession();
  if (!session?.user?.orgId) redirect("/login");
  const orgId = session.user.orgId;

  const [snapshot, offCycleBatches, terminationBatches] = await Promise.all([
    getPayrollModuleSnapshot(orgId, new Date()),
    listOffCyclePayrollBatches(orgId),
    listTerminationPayrollBatches(orgId),
  ]);
  const { workspace, currentMonth } = snapshot;

  const paymentDate = new Date(workspace.period.end);
  const now = new Date();
  const isOverdue = paymentDate < now && !workspace.hasPostedBatch;
  const overdueDays = isOverdue
    ? Math.max(0, Math.floor((now.getTime() - paymentDate.getTime()) / 86_400_000))
    : 0;

  const regularPending = !workspace.hasApprovedBatch && !workspace.hasPostedBatch;
  const otherPendingCount =
    offCycleBatches.filter((b) => b.status !== "PAID").length +
    terminationBatches.filter((b) => b.status !== "PAID").length;
  const totalPending = (regularPending ? 1 : 0) + otherPendingCount;

  const todos = [
    !workspace.settingsConfigured && {
      label: "Configure Accounting defaults (salary expense, payable, bank) before posting payroll.",
      href: "/payroll/settings",
    },
    currentMonth.employeesMissingSalarySetup > 0 && {
      label: `${currentMonth.employeesMissingSalarySetup} employees are missing salary configuration.`,
      href: "/payroll/compensation",
    },
    currentMonth.employeesMissingPaymentSetup > 0 && {
      label: `${currentMonth.employeesMissingPaymentSetup} employees are missing payment setup.`,
      href: "/payroll/employees",
    },
    workspace.summary.reviewEmployees > 0 && {
      label: `${workspace.summary.reviewEmployees} employees have open validation issues for this period.`,
      href: "/payroll/pay-runs",
    },
  ].filter(Boolean) as { label: string; href: string }[];

  const trendMax = Math.max(
    1,
    ...snapshot.costTrend.flatMap((point) => [point.netPay, point.tds, point.benefits, point.deductions]),
  );

  return (
    <div className="space-y-6">
      {!workspace.settingsConfigured ? (
        <Alert>
          Accounting defaults are still incomplete. Payroll can review and approve
          data, but posting needs salary expense, salary payable, and bank defaults.
        </Alert>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.2fr)_minmax(320px,0.8fr)]">
        {/* Upcoming Payrun */}
        <Panel>
          <SectionHeading title="Upcoming Payrun" />
          {regularPending ? (
            <div className={tileClass}>
              <div className="flex flex-wrap items-center gap-3">
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Process Pay Run for <strong>{workspace.period.label}</strong>
                </h3>
                <Badge variant={isOverdue ? "warning" : "neutral"}>
                  {isOverdue ? "PAYMENT DUE" : "DRAFT"}
                </Badge>
              </div>
              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">Employees&apos; Net Pay</div>
                  <div className="mt-1 text-lg font-semibold text-slate-900 dark:text-slate-100">
                    {formatPayrollMoney(workspace.summary.netPayroll)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">Payment Date</div>
                  <div className="mt-1 text-lg font-semibold text-slate-900 dark:text-slate-100">
                    {formatPayrollDate(workspace.period.end)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">No. of Employees</div>
                  <div className="mt-1 text-lg font-semibold text-slate-900 dark:text-slate-100">
                    {workspace.summary.employeesInPayroll}
                  </div>
                </div>
              </div>
              <div className="mt-4 flex items-center justify-between gap-3">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {isOverdue
                    ? `This payment is overdue by ${overdueDays} day${overdueDays === 1 ? "" : "s"}.`
                    : `Please approve this payroll on or before ${formatPayrollDate(workspace.period.end)}.`}
                </p>
                <Link className={primaryButtonClass} href={`/payroll/pay-runs/regular?period=${workspace.period.key}`}>
                  View Details
                </Link>
              </div>
            </div>
          ) : (
            <div className={cn(tileClass, "flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400")}>
              <CheckCircle2 className="size-4 text-emerald-500" aria-hidden="true" />
              {workspace.period.label} payroll is already {workspace.hasPostedBatch ? "posted" : "approved"}.
            </div>
          )}
          {totalPending > 1 ? (
            <Link href="/payroll/pay-runs" className="inline-flex items-center gap-1 text-sm font-medium text-(--frappe-primary-strong) hover:underline">
              View {totalPending - 1} More <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          ) : null}
        </Panel>

        {/* To Do Tasks */}
        <Panel>
          <SectionHeading title="To Do Tasks" />
          {todos.length === 0 ? (
            <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
              <CheckCircle2 className="size-4 text-emerald-500" aria-hidden="true" />
              No open payroll tasks for this period.
            </div>
          ) : (
            <ul className="space-y-3">
              {todos.map((todo) => (
                <li key={todo.label} className="flex items-start gap-3">
                  <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60">
                    <ListChecks className="size-4 text-amber-500" aria-hidden="true" />
                  </span>
                  <div className="text-sm">
                    <p className="text-slate-900 dark:text-slate-100">{todo.label}</p>
                    <Link href={todo.href} className="mt-1 inline-block font-medium text-(--frappe-primary-strong) hover:underline">
                      Resolve
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.2fr)_minmax(320px,0.8fr)]">
        {/* Benefits and Deductions */}
        <Panel>
          <SectionHeading title="Benefits and Deductions" description={workspace.period.label} />
          <div className="grid gap-4 sm:grid-cols-3">
            {[
              { label: "EPF", value: workspace.summary.epfLiability, href: "/payroll/compliance" },
              { label: "ESI", value: workspace.summary.esiLiability, href: "/payroll/compliance" },
              { label: "TDS", value: workspace.summary.tdsLiability, href: "/payroll/taxes-and-forms" },
            ].map((item) => (
              <div key={item.label} className={tileClass}>
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                  <ShieldCheck className="size-4 text-(--frappe-primary)" aria-hidden="true" />
                  {item.label}
                </div>
                <div className="mt-2 text-lg font-semibold text-slate-900 dark:text-slate-100">
                  {formatPayrollMoney(item.value)}
                </div>
                <Link className="mt-2 inline-block text-xs font-medium text-(--frappe-primary-strong)" href={item.href}>
                  View Details
                </Link>
              </div>
            ))}
          </div>
        </Panel>

        {/* Employee Summary */}
        <Panel>
          <SectionHeading title="Employee Summary" />
          <div>
            <div className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Active Employees
            </div>
            <div className="mt-1 text-3xl font-semibold text-slate-900 dark:text-slate-100">
              {currentMonth.activeEmployeeCount}
            </div>
          </div>
          <Link className={secondaryButtonClass} href="/payroll/employees">
            View Employees
          </Link>
        </Panel>
      </div>

      {/* Payroll Cost Summary */}
      <Panel>
        <SectionHeading
          title="Payroll Cost Summary"
          description="Net Pay, Taxes, Benefits, and Deductions over the last 6 months"
        />
        <div className="flex items-end gap-4 overflow-x-auto pb-2" role="img" aria-label="Payroll cost trend, last 6 months">
          {snapshot.costTrend.map((point) => (
            <div key={point.monthKey} className="flex min-w-[64px] flex-col items-center gap-1">
              <div className="flex h-32 items-end gap-0.5">
                <div
                  className="w-2.5 rounded-t bg-(--frappe-primary)"
                  style={{ height: `${Math.max(2, (point.netPay / trendMax) * 100)}%` }}
                  title={`Net pay ${formatPayrollMoney(point.netPay)}`}
                />
                <div
                  className="w-2.5 rounded-t bg-amber-500"
                  style={{ height: `${Math.max(2, (point.tds / trendMax) * 100)}%` }}
                  title={`Taxes ${formatPayrollMoney(point.tds)}`}
                />
                <div
                  className="w-2.5 rounded-t bg-emerald-500"
                  style={{ height: `${Math.max(2, (point.benefits / trendMax) * 100)}%` }}
                  title={`Benefits ${formatPayrollMoney(point.benefits)}`}
                />
                <div
                  className="w-2.5 rounded-t bg-slate-400"
                  style={{ height: `${Math.max(2, (point.deductions / trendMax) * 100)}%` }}
                  title={`Deductions ${formatPayrollMoney(point.deductions)}`}
                />
              </div>
              <span className="text-xs text-slate-500 dark:text-slate-400">{point.label}</span>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap gap-4 text-xs text-slate-500 dark:text-slate-400">
          <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-(--frappe-primary)" /> Net Pay</span>
          <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-amber-500" /> Taxes</span>
          <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-emerald-500" /> Benefits</span>
          <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-slate-400" /> Deductions</span>
        </div>
      </Panel>

      <Panel>
        <SectionHeading
          title="Payroll command center"
          description="Quick access to the areas that mirror the standalone payroll IA from the reference corpus."
          actions={
            <Link className={secondaryButtonClass} href="/payroll/pay-runs">
              Open pay runs
            </Link>
          }
        />
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {[
            {
              href: "/payroll/employees",
              title: "Employees",
              detail: `${snapshot.employees.length} payroll-linked employee profiles`,
              icon: Users,
            },
            {
              href: "/payroll/compensation",
              title: "Compensation",
              detail: `${snapshot.salaryRevisions.length} employees with salary revision history`,
              icon: Wallet,
            },
            {
              href: "/payroll/compliance",
              title: "Compliance",
              detail: `${currentMonth.employeesWithPan} PAN and ${currentMonth.employeesWithUan} UAN-linked employees`,
              icon: ShieldCheck,
            },
            {
              href: "/payroll/reports",
              title: "Reports",
              detail: "Gross-to-net, LOP, OT, and employee payroll register views",
              icon: CalendarCheck2,
            },
          ].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-4 transition-colors hover:border-(--frappe-primary)/40 hover:bg-white dark:hover:bg-slate-900"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    {item.title}
                  </h2>
                  <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">{item.detail}</p>
                </div>
                <ArrowRight className="size-4 text-(--frappe-primary)" aria-hidden="true" />
              </div>
            </Link>
          ))}
        </div>
      </Panel>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.2fr)_minmax(320px,0.8fr)]">
        <Panel>
          <SectionHeading
            title={`Current period health: ${workspace.period.label}`}
            description="This period rolls up live HRMS and attendance signals instead of maintaining a duplicate payroll employee database."
          />
          <div className="space-y-3">
            <div className={tileClass}>
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                <CheckCircle2 className="size-4 text-emerald-500" aria-hidden="true" />
                Ready employees
              </div>
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                {workspace.summary.readyEmployees} employees are clean enough
                for payroll approval in the current period.
              </p>
            </div>
            <div className={tileClass}>
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                <AlertTriangle className="size-4 text-amber-500" aria-hidden="true" />
                Review queue
              </div>
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                {currentMonth.employeesMissingPaymentSetup} employees are missing
                payment setup and {currentMonth.employeesMissingSalarySetup} are
                missing salary configuration.
              </p>
            </div>
            <div className={tileClass}>
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                <Building2 className="size-4 text-(--frappe-primary)" aria-hidden="true" />
                Cross-module ownership
              </div>
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                HRMS owns employees and compensation. Attendance owns punches, leave,
                OT, and LOP contracts. Accounting owns journal posting and banking.
              </p>
            </div>
          </div>
        </Panel>

        <Panel>
          <SectionHeading
            title="Reference-guided rollout"
            description="The local scrape corpus was mined to mirror standalone payroll information architecture without copying competitor code or branding."
          />
          <ul className="space-y-3 text-sm text-slate-500 dark:text-slate-400">
            <li>Pay Runs and off-cycle processing patterns informed the dedicated pay-run route.</li>
            <li>Employee salary details, investments, payslips, and loans informed the standalone employee and payroll domain split.</li>
            <li>Pay schedule, tax/forms, and payroll settings pages informed the settings and compliance areas.</li>
          </ul>
          <div className="flex flex-wrap gap-2">
            <Link className={secondaryButtonClass} href="/payroll/settings">
              Open settings
            </Link>
            <Link className={secondaryButtonClass} href="/payroll/compliance">
              Open compliance
            </Link>
            <Link className={secondaryButtonClass} href="/my-payroll">
              Access My Portal
            </Link>
          </div>
        </Panel>
      </div>
    </div>
  );
}
