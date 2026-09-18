import Link from "next/link";
import { Plus } from "lucide-react";

import {
  CanonicalPaymentRegister,
  LegacyAccountingDraftRegister,
} from "@/modules/accounting/components/accounting-operational-views";
import { requireAccountingRouteAccess } from "@/modules/accounting/operational-auth";
import {
  listCanonicalAccountingPayments,
  listLegacyAccountingDrafts,
} from "@/modules/accounting/operational-queries";

const cardClass =
  "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs";

function Section({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className={`${cardClass} p-5 space-y-4`}>
      <div className="space-y-1">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-(--frappe-primary)">
          {eyebrow}
        </p>
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          {title}
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          {description}
        </p>
      </div>
      {children}
    </section>
  );
}

export default async function AccountingPaymentsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const { caps, orgId } = await requireAccountingRouteAccess(
    "/accounting/payments",
  );
  const { page } = await searchParams;
  const [payments, drafts] = await Promise.all([
    listCanonicalAccountingPayments(orgId, {
      page: Number(page) || 1,
    }),
    listLegacyAccountingDrafts(orgId, "PAYMENT", {
      page: 1,
      pageSize: 10,
    }),
  ]);
  return (
    <div className="space-y-4">
      {caps["accounting.payment.create"] ? (
        <div className="flex justify-end">
          <Link
            href="/accounting/payment-entries/new"
            className="inline-flex items-center gap-1.5 rounded-lg bg-(--frappe-primary) px-3.5 py-2 text-sm font-medium text-white shadow-sm hover:bg-(--frappe-primary-hover)"
          >
            <Plus aria-hidden="true" size={16} />
            <span className="whitespace-nowrap">New payment</span>
          </Link>
        </div>
      ) : null}
      <Section
        eyebrow="Compatibility drafts"
        title="Draft payments"
        description="Saved payment vouchers stay editable here until you submit them for independent approval."
      >
        <LegacyAccountingDraftRegister
          data={drafts}
          detailPath="/accounting/payment-entries"
        />
      </Section>
      <Section
        eyebrow="Canonical register"
        title="Receipts and payments"
        description="Accounting posting, allocation, and reversal state. External bank execution is deliberately not inferred."
      >
        <CanonicalPaymentRegister
          basePath="/accounting/payments"
          data={payments}
        />
      </Section>
    </div>
  );
}
