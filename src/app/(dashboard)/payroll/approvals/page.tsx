import { redirect } from "next/navigation";
import Link from "next/link";
import { FileClock, FileWarning, ReceiptText, TrendingUp } from "lucide-react";
import { getSession } from "@/lib/auth";
import { listSalaryRevisionSummaries } from "@/modules/hrms/salary-revisions";
import { listReimbursementClaims } from "@/modules/hrms/on-duty";
import { formatPayrollMoney, formatPayrollDate } from "@/modules/payroll/service";
import { RevisionDecisionControl } from "@/modules/payroll/components/revision-decision-control";
import { listPendingDeclarations, countEmployeesYetToSubmit } from "@/modules/payroll/investment-declaration-actions";
import { PoiDecisionControl } from "@/modules/payroll/components/poi-decision-control";

function Panel({ className = "", ...props }: React.HTMLAttributes<HTMLElement>) {
  return (
    <section
      className={`rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4 ${className}`}
      {...props}
    />
  );
}

function SectionHeading({
  index,
  title,
  description,
}: {
  index?: string;
  title: React.ReactNode;
  description?: React.ReactNode;
}) {
  return (
    <header>
      <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
        {index ? <span className="mr-2 text-(--frappe-primary)">{index}</span> : null}
        {title}
      </h2>
      {description ? (
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{description}</p>
      ) : null}
    </header>
  );
}

function Metric({
  icon,
  label,
  value,
  detail,
}: {
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
  detail: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2">
      <div className="flex items-center gap-2 text-sm font-medium text-slate-500 dark:text-slate-400">
        <span className="text-(--frappe-primary)">{icon}</span>
        {label}
      </div>
      <p className="text-2xl font-semibold text-slate-900 dark:text-slate-100">{value}</p>
      <p className="text-xs text-slate-500 dark:text-slate-400">{detail}</p>
    </div>
  );
}

const tableHeadClass =
  "text-left text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400 px-3 py-2 bg-slate-50 dark:bg-slate-800/40";
const tableCellClass =
  "px-3 py-2.5 text-sm text-slate-700 dark:text-slate-300 border-t border-slate-200/90 dark:border-slate-800 align-top";
const secondaryButtonClass =
  "inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800";

// Phase 14/23/24: Zoho's Approvals area covers Proof of Investment,
// Reimbursements, and Salary Revision. Salary Revision and Reimbursements
// already have real backing data in HRMS — this page aggregates them rather
// than duplicating a second approval engine (docs/payroll/MONOLITH_PAYROLL_INTEGRATION_MAP.md).
// Proof of Investment has no backing model yet, so it is shown as a real
// "not implemented" status rather than fake rows.
export default async function PayrollApprovalsPage() {
  const session = await getSession();
  if (!session?.user?.orgId) redirect("/login");
  const orgId = session.user.orgId;

  const [salaryRevisions, pendingReimbursements, pendingDeclarations, yetToSubmit] = await Promise.all([
    listSalaryRevisionSummaries(orgId),
    listReimbursementClaims(orgId, "PENDING"),
    listPendingDeclarations(orgId),
    countEmployeesYetToSubmit(orgId),
  ]);

  const pendingRevisions = salaryRevisions.filter(
    (summary) => summary.latestRevision?.status === "PENDING",
  );

  return (
    <div className="space-y-6">
      <section
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
        aria-label="Payroll approvals metrics"
      >
        <Metric
          icon={<TrendingUp className="size-4" aria-hidden="true" />}
          label="Salary revisions pending"
          value={pendingRevisions.length}
          detail="Awaiting approval before the next payroll run"
        />
        <Metric
          icon={<ReceiptText className="size-4" aria-hidden="true" />}
          label="Reimbursements pending"
          value={pendingReimbursements.length}
          detail="Fuel/expense claims awaiting approval"
        />
        <Metric
          icon={<FileWarning className="size-4" aria-hidden="true" />}
          label="POI reviews pending"
          value={pendingDeclarations.reduce((sum, d) => sum + d.pendingLines, 0)}
          detail={`${yetToSubmit} employee(s) yet to submit`}
        />
        <Metric
          icon={<FileClock className="size-4" aria-hidden="true" />}
          label="Total open items"
          value={pendingRevisions.length + pendingReimbursements.length + pendingDeclarations.length}
          detail="Combined queue across all approval types"
        />
      </section>

      <Panel>
        <SectionHeading
          index="01"
          title="Salary Revision"
          description="Reuses the existing HRMS salary-revision engine. Approve/reject from the employee's compensation record."
        />
        {pendingRevisions.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">No salary revisions pending approval.</p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200/90 dark:border-slate-800">
            <table className="w-full min-w-[780px] border-collapse text-sm">
              <thead>
                <tr>
                  <th className={tableHeadClass}>Employee</th>
                  <th className={tableHeadClass}>Current CTC</th>
                  <th className={tableHeadClass}>Revised CTC</th>
                  <th className={tableHeadClass}>Effective from</th>
                  <th className={tableHeadClass}>Reason</th>
                  <th className={tableHeadClass}>Action</th>
                </tr>
              </thead>
              <tbody>
                {pendingRevisions.map((summary) => (
                  <tr key={summary.userId}>
                    <td className={tableCellClass}>
                      <div className="font-semibold text-slate-900 dark:text-slate-100">{summary.employeeName}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">#{summary.employeeNumber}</div>
                    </td>
                    <td className={tableCellClass}>{formatPayrollMoney(summary.currentCtcAnnual ?? 0)}</td>
                    <td className={tableCellClass}>
                      {formatPayrollMoney(summary.latestRevision?.revisedCtcAnnual ?? 0)}
                    </td>
                    <td className={tableCellClass}>{summary.latestRevision?.effectiveLabel ?? "—"}</td>
                    <td className={tableCellClass}>{summary.latestRevision?.reason ?? "—"}</td>
                    <td className={tableCellClass}>
                      {summary.latestRevision ? (
                        <RevisionDecisionControl employeeId={summary.userId} revisionId={summary.latestRevision.id} />
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Panel>
        <SectionHeading
          index="02"
          title="Reimbursements"
          description="Reuses the existing fuel/expense reimbursement claims. Approve/reject from the on-duty reimbursement admin view."
        />
        {pendingReimbursements.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">No reimbursement claims pending approval.</p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200/90 dark:border-slate-800">
            <table className="w-full min-w-[640px] border-collapse text-sm">
              <thead>
                <tr>
                  <th className={tableHeadClass}>Employee</th>
                  <th className={tableHeadClass}>Distance</th>
                  <th className={tableHeadClass}>Amount</th>
                  <th className={tableHeadClass}>Submitted</th>
                  <th className={tableHeadClass}>Action</th>
                </tr>
              </thead>
              <tbody>
                {pendingReimbursements.map((claim) => (
                  <tr key={claim.id}>
                    <td className={tableCellClass}>
                      <div className="font-semibold text-slate-900 dark:text-slate-100">{claim.user.name}</div>
                    </td>
                    <td className={tableCellClass}>{claim.distanceKm.toFixed(1)} km</td>
                    <td className={tableCellClass}>{formatPayrollMoney(claim.amount)}</td>
                    <td className={tableCellClass}>{formatPayrollDate(claim.createdAt.toISOString())}</td>
                    <td className={tableCellClass}>
                      <Link className={secondaryButtonClass} href="/hrms/on-duty">
                        Review
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Panel>
        <SectionHeading
          index="03"
          title="Proof of Investments"
          description={`${yetToSubmit} employee(s) yet to submit POI. Employee self-service submission is not built yet — declarations are currently entered on the employee's behalf.`}
        />
        {pendingDeclarations.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">No declarations awaiting review.</p>
        ) : (
          <div className="space-y-4">
            {pendingDeclarations.map((declaration) => (
              <div key={declaration.id} className="rounded-xl border border-slate-200 dark:border-slate-800 p-3">
                <div className="mb-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {declaration.employeeName} · #{declaration.employeeNumber}
                </div>
                <div className="overflow-x-auto rounded-xl border border-slate-200/90 dark:border-slate-800">
                  <table className="w-full min-w-[560px] border-collapse text-sm">
                    <thead>
                      <tr>
                        <th className={tableHeadClass}>Category</th>
                        <th className={tableHeadClass}>Declared</th>
                        <th className={tableHeadClass}>Status</th>
                        <th className={tableHeadClass}>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {declaration.lines.map((line) => (
                        <tr key={line.id}>
                          <td className={tableCellClass}>{line.category}</td>
                          <td className={tableCellClass}>{formatPayrollMoney(line.declaredAmount)}</td>
                          <td className={tableCellClass}>{line.status}</td>
                          <td className={tableCellClass}>
                            {line.status === "PENDING" ? (
                              <PoiDecisionControl lineId={line.id} declaredAmount={line.declaredAmount} />
                            ) : null}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        )}
      </Panel>
    </div>
  );
}
