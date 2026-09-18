import Link from "next/link";
import { BriefcaseBusiness, CreditCard, HandCoins } from "lucide-react";
import type { ReactNode } from "react";

import {
  type AccountingWorkflowCardItem,
  AccountingWorkflowCards,
} from "@/modules/accounting/components/accounting-workflow-cards";
import { can } from "@/lib/rbac";
import { requireAccountingRouteAccess } from "@/modules/accounting/operational-auth";
import { formatAccountingMoney } from "@/modules/accounting/operational-helpers";
import { listAllExpenses } from "@/modules/cha/service";
import { listReimbursementClaims } from "@/modules/hrms/on-duty";

const cardClass =
  "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs";
const linkClass =
  "inline-flex items-center rounded-lg border border-slate-200/90 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800";

function AccountingSection({
  actions,
  children,
  description,
  eyebrow,
  title,
}: {
  actions?: ReactNode;
  children: ReactNode;
  description: string;
  eyebrow: string;
  title: string;
}) {
  return (
    <section className={`${cardClass} p-5 space-y-4`}>
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-(--frappe-primary)">
            {eyebrow}
          </p>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">{title}</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">{description}</p>
        </div>
        {actions}
      </div>
      {children}
    </section>
  );
}

function AccountingTable({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200/90 dark:border-slate-800">
      <table
        className={
          "w-full min-w-[960px] border-collapse text-sm " +
          "[&_thead_th]:bg-slate-50 [&_thead_th]:px-3 [&_thead_th]:py-2 [&_thead_th]:text-left [&_thead_th]:text-xs [&_thead_th]:font-medium [&_thead_th]:uppercase [&_thead_th]:tracking-wide [&_thead_th]:text-slate-500 " +
          "dark:[&_thead_th]:bg-slate-800/40 dark:[&_thead_th]:text-slate-400 " +
          "[&_tbody_td]:border-t [&_tbody_td]:border-slate-200/90 [&_tbody_td]:px-3 [&_tbody_td]:py-2.5 [&_tbody_td]:align-top [&_tbody_td]:text-slate-700 " +
          "dark:[&_tbody_td]:border-slate-800 dark:[&_tbody_td]:text-slate-300"
        }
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
    normalized.includes("APPROVED") || normalized.includes("READY")
      ? "success"
      : normalized.includes("REJECT") || normalized.includes("CANCEL")
        ? "danger"
        : "warning";
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${badgeTones[tone]}`}>
      {normalized.replaceAll("_", " ")}
    </span>
  );
}

function formatDate(value: Date | string | null | undefined) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-IN");
}

function sumAmounts(values: number[]) {
  return values.reduce((total, value) => total + value, 0);
}

function getExpenseRequestAmount(request: {
  lines: Array<{ amount: number | string | { toString(): string } }>;
}) {
  return sumAmounts(
    request.lines.map((line) => Number(line.amount?.toString?.() ?? line.amount ?? 0)),
  );
}

function getExpenseRequestRequiredDate(request: {
  lines: Array<{ requiredDate: Date | string | null }>;
}) {
  const requiredDates = request.lines
    .map((line) => (line.requiredDate ? new Date(line.requiredDate) : null))
    .filter((value): value is Date => Boolean(value))
    .sort((left, right) => left.getTime() - right.getTime());
  return requiredDates[0] ?? null;
}

function getExpenseRequestCategory(request: {
  lines: Array<{ category: string | null }>;
}) {
  return request.lines[0]?.category || "Operational expense";
}

export default async function AccountingExpensesPage() {
  const { caps, orgId, userId } = await requireAccountingRouteAccess(
    "/accounting/expenses",
  );

  const [chaExpenseAccess, hrmsReimbursementAccess, expenseRequests, reimbursementClaims] =
    await Promise.all([
      Promise.all([
        can(userId, "cha.expense.manage"),
        can(userId, "cha.expense.pay"),
      ]).then(([canManage, canPay]) => canManage || canPay),
      can(userId, "hrms.salary.read"),
      listAllExpenses(orgId, {}, { userId, canViewAll: true }),
      listReimbursementClaims(orgId),
    ]);

  const readyOperationalExpenses = expenseRequests
    .filter((request) =>
      ["APPROVED", "READY_FOR_DISBURSEMENT"].includes(request.status),
    )
    .slice(0, 12);
  const approvedReimbursements = reimbursementClaims
    .filter((claim) => claim.status === "APPROVED")
    .slice(0, 12);

  const readyOperationalAmount = sumAmounts(
    readyOperationalExpenses.map((request) => getExpenseRequestAmount(request)),
  );
  const approvedReimbursementAmount = sumAmounts(
    approvedReimbursements.map((claim) => Number(claim.amount ?? 0)),
  );

  const workflows: AccountingWorkflowCardItem[] = [
    caps["accounting.payment.read"]
      ? {
          href: "/accounting/vendor-payments",
          title: "Vendor Payments",
          description:
            "Review canonical supplier disbursements and payment lineage alongside upstream expense queues.",
          icon: CreditCard,
        }
      : null,
    chaExpenseAccess
      ? {
          href: "/expense",
          title: "Operational Expenses",
          description:
            "Open the CHA expense workflow to review, approve, and register live operational disbursements.",
          icon: BriefcaseBusiness,
        }
      : null,
    hrmsReimbursementAccess
      ? {
          href: "/hrms/reimbursement",
          title: "Fuel Reimbursements",
          description:
            "Open the HRMS reimbursement workflow to approve or mark paid employee fuel claims.",
          icon: HandCoins,
        }
      : null,
  ].filter((value): value is AccountingWorkflowCardItem => value !== null);

  return (
    <div className="space-y-4">
      <div className="flex gap-2 justify-end">
        {chaExpenseAccess ? (
          <Link href="/expense" className={linkClass}>
            Open expense workspace
          </Link>
        ) : null}
        {hrmsReimbursementAccess ? (
          <Link href="/hrms/reimbursement" className={linkClass}>
            Open reimbursement workspace
          </Link>
        ) : null}
      </div>

      <div
        role="alert"
        className="rounded-xl border border-(--frappe-primary-soft-border) bg-(--frappe-primary-soft) px-4 py-3 text-sm text-(--frappe-primary-strong)"
      >
        This workspace centralizes payable-ready operational expenses and
        employee reimbursements for Finance visibility. Direct canonical
        Accounting payment creation is not implied here because the upstream
        source flows do not yet resolve into customer or supplier subledger
        parties automatically.
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className={`${cardClass} p-4 space-y-1`}>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Operational payouts
          </p>
          <p className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            {readyOperationalExpenses.length.toLocaleString("en-IN")}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            CHA expense requests approved or ready for disbursement
          </p>
        </div>
        <div className={`${cardClass} p-4 space-y-1`}>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Operational amount
          </p>
          <p className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            {formatAccountingMoney(readyOperationalAmount.toFixed(2), "INR", 2)}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Pending disbursement across the current operational expense queue
          </p>
        </div>
        <div className={`${cardClass} p-4 space-y-1`}>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Approved reimbursements
          </p>
          <p className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            {approvedReimbursements.length.toLocaleString("en-IN")}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            HR fuel claims approved and still awaiting payment marking
          </p>
        </div>
        <div className={`${cardClass} p-4 space-y-1`}>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Reimbursement amount
          </p>
          <p className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            {formatAccountingMoney(approvedReimbursementAmount.toFixed(2), "INR", 2)}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Approved employee reimbursement liability awaiting payout
          </p>
        </div>
      </div>

      <AccountingSection
        eyebrow="Payment connectors"
        title="Expense settlement workspaces"
        description="Use the live upstream modules for approval, payout registration, and supporting-proof review until direct canonical settlement mapping exists."
      >
        <AccountingWorkflowCards items={workflows} />
      </AccountingSection>
      <AccountingSection
        eyebrow="Operational expenses"
        title="CHA payouts ready for disbursement"
        description="Approved or payout-ready operational expense requests that Accounts may still need to process in the source expense workflow."
      >
        <AccountingTable>
          <thead>
            <tr>
              <th>Request</th>
              <th>Requester</th>
              <th>Job / purpose</th>
              <th>Required date</th>
              <th>Amount</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {readyOperationalExpenses.length === 0 ? (
              <AccountingEmptyTableRow colSpan={7}>
                No operational expense requests are currently waiting for payout.
              </AccountingEmptyTableRow>
            ) : (
              readyOperationalExpenses.map((request) => (
                <tr key={request.id}>
                  <td>
                    <div>
                      <strong className="text-slate-900 dark:text-slate-100">
                        {request.job?.jobNumber ?? "Direct expense"}
                      </strong>
                      <small className="block text-xs text-slate-500 dark:text-slate-400">
                        {getExpenseRequestCategory(request)}
                      </small>
                    </div>
                  </td>
                  <td>{request.requestedBy?.name ?? "Unknown"}</td>
                  <td>
                    <div>
                      <strong className="text-slate-900 dark:text-slate-100">
                        {request.job?.customer?.name ?? "Non-job expense"}
                      </strong>
                      <small className="block text-xs text-slate-500 dark:text-slate-400">
                        {request.directPurpose || "No purpose recorded"}
                      </small>
                    </div>
                  </td>
                  <td>{formatDate(getExpenseRequestRequiredDate(request))}</td>
                  <td className="font-mono tabular-nums">
                    {formatAccountingMoney(
                      getExpenseRequestAmount(request).toFixed(2),
                      "INR",
                      2,
                    )}
                  </td>
                  <td>
                    <AccountingStatus status={request.status} />
                  </td>
                  <td>
                    {chaExpenseAccess ? (
                      <Link
                        href={`/expense?search=${encodeURIComponent(request.job?.jobNumber ?? request.requestedBy?.name ?? "")}`}
                        className={linkClass}
                      >
                        Open source
                      </Link>
                    ) : "Source access required"}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </AccountingTable>
      </AccountingSection>
      <AccountingSection
        eyebrow="Employee claims"
        title="Approved reimbursements awaiting payment"
        description="HR fuel reimbursement claims that are already approved and still need payout processing or payment confirmation in HRMS."
      >
        <AccountingTable>
          <thead>
            <tr>
              <th>Employee</th>
              <th>Trip / purpose</th>
              <th>Distance</th>
              <th>Approved on</th>
              <th>Amount</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {approvedReimbursements.length === 0 ? (
              <AccountingEmptyTableRow colSpan={7}>
                No approved reimbursements are currently waiting for payout.
              </AccountingEmptyTableRow>
            ) : (
              approvedReimbursements.map((claim) => (
                <tr key={claim.id}>
                  <td>{claim.user.name}</td>
                  <td>
                    <div>
                      <strong className="text-slate-900 dark:text-slate-100">
                        {claim.onDutyRequest.purpose || "On-duty trip reimbursement"}
                      </strong>
                      <small className="block text-xs text-slate-500 dark:text-slate-400">
                        {formatDate(claim.onDutyRequest.fromDate)} to{" "}
                        {formatDate(claim.onDutyRequest.toDate)}
                      </small>
                    </div>
                  </td>
                  <td>{claim.distanceKm.toLocaleString("en-IN")} km</td>
                  <td>{formatDate(claim.approvedAt)}</td>
                  <td className="font-mono tabular-nums">
                    {formatAccountingMoney(claim.amount.toFixed(2), "INR", 2)}
                  </td>
                  <td>
                    <AccountingStatus status={claim.status} />
                  </td>
                  <td>
                    {hrmsReimbursementAccess ? (
                      <Link href="/hrms/reimbursement" className={linkClass}>
                        Open source
                      </Link>
                    ) : "Source access required"}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </AccountingTable>
      </AccountingSection>
      <AccountingSection
        eyebrow="Current boundary"
        title="Why this route does not post payments directly"
        description="The live expense and reimbursement modules still own approval, payout evidence, and party identity. Accounting can review the queue here, but canonical disbursement creation should only be added after the source flows resolve payable party mappings and settlement metadata explicitly."
      >
        <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-3 [&>div>dt]:text-xs [&>div>dt]:font-medium [&>div>dt]:text-slate-500 dark:[&>div>dt]:text-slate-400 [&>div>dd]:text-sm [&>div>dd]:text-slate-900 dark:[&>div>dd]:text-slate-100 [&>div>dd]:mt-0.5">
          <div>
            <dt>CHA expenses</dt>
            <dd>
              Operational payouts still complete through the CHA expense workflow,
              including proofs and manager or Accounts routing.
            </dd>
          </div>
          <div>
            <dt>HR reimbursements</dt>
            <dd>
              Fuel claims still complete through the HR reimbursement workflow,
              including reimbursement-rate policy and paid-state updates.
            </dd>
          </div>
          <div>
            <dt>Next parity step</dt>
            <dd>
              Add canonical payable-party and settlement mapping if these source
              flows need one-click Accounting payment creation later.
            </dd>
          </div>
        </dl>
      </AccountingSection>
    </div>
  );
}
