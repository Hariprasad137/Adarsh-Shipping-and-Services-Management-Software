import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import {
  PeopleTable,
  PeopleTableBody,
  PeopleTableCell,
  PeopleTableHead,
  PeopleTableHeader,
  PeopleTableRow,
} from "@/modules/people/components";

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

function Badge({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center rounded-full bg-emerald-50 dark:bg-emerald-500/10 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
      {children}
    </span>
  );
}

const secondaryButtonClass =
  "inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800";

// Phase 33: reference settings_employer-bank-accounts / settings_direct-deposit
// (docs/payroll/ZOHO_PAYROLL_REFERENCE_MANIFEST.md, pages 00093/00097).
// Employer bank accounts are canonical Accounting data
// (AccountingBankAccount) — read-only here, managed in Accounting. Direct
// Deposits in the reference are third-party bank payout integrations
// (Zoho Payments, ICICI/HSBC/Axis) — not reproduced. The Monolith-native
// alternative is recording the salary payment against a real bank account
// in Accounting once payroll is approved, not a fabricated external transfer.
export default async function PayrollBankingSettingsPage() {
  const session = await getSession();
  if (!session?.user?.orgId) redirect("/login");

  const accounts = await db.accountingBankAccount.findMany({
    where: { orgId: session.user.orgId, isActive: true },
    select: { id: true, name: true, bankName: true, accountNumberMasked: true, ifsc: true, code: true, isPrimary: true },
    orderBy: [{ isPrimary: "desc" }, { name: "asc" }],
  });

  return (
    <div className="space-y-6">
      <Link
        href="/payroll/settings"
        className="inline-flex items-center gap-1 text-sm text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to Settings
      </Link>

      <Panel>
        <SectionHeading
          title="Employer Bank Accounts"
          description="Canonical Accounting bank accounts. Payroll reads these for salary payment — no duplicate master."
          actions={
            <Link className={secondaryButtonClass} href="/accounting/banking">
              Manage in Accounting
            </Link>
          }
        />
        {accounts.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">No bank accounts configured yet.</p>
        ) : (
          <PeopleTable>
            <PeopleTableHeader>
              <PeopleTableRow>
                <PeopleTableHead>Account</PeopleTableHead>
                <PeopleTableHead>Bank Name</PeopleTableHead>
                <PeopleTableHead>Account Number</PeopleTableHead>
                <PeopleTableHead>IFSC</PeopleTableHead>
                <PeopleTableHead>Account Code</PeopleTableHead>
                <PeopleTableHead>Status</PeopleTableHead>
              </PeopleTableRow>
            </PeopleTableHeader>
            <PeopleTableBody>
              {accounts.map((account) => (
                <PeopleTableRow key={account.id}>
                  <PeopleTableCell>{account.name}</PeopleTableCell>
                  <PeopleTableCell>{account.bankName}</PeopleTableCell>
                  <PeopleTableCell>{account.accountNumberMasked}</PeopleTableCell>
                  <PeopleTableCell>{account.ifsc ?? "—"}</PeopleTableCell>
                  <PeopleTableCell>{account.code}</PeopleTableCell>
                  <PeopleTableCell>
                    {account.isPrimary ? <Badge>Primary</Badge> : null}
                  </PeopleTableCell>
                </PeopleTableRow>
              ))}
            </PeopleTableBody>
          </PeopleTable>
        )}
      </Panel>

      <Panel>
        <SectionHeading title="Direct Deposits" />
        <Alert>
          No third-party bank payout integration (Zoho Payments, or a direct
          bank API) exists in this repository. Salary payments are recorded
          against a real bank account in Accounting after payroll approval —
          there is no simulated external transfer.
        </Alert>
        <Link className={secondaryButtonClass} href="/payroll/payments">
          Open Payments
        </Link>
      </Panel>
    </div>
  );
}
