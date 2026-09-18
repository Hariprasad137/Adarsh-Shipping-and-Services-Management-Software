"use client";

/* eslint-disable @typescript-eslint/no-explicit-any */

import { Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "@/modules/notifications/client";
import { submitPaymentEntryAction } from "@/modules/accounting/actions";
import { formatAccountingMoney } from "@/modules/accounting/operational-helpers";

const cardClass =
  "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs";
const tableHeadClass =
  "text-left text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400 px-3 py-2 bg-slate-50 dark:bg-slate-800/40";
const tableCellClass =
  "px-3 py-2.5 text-sm text-slate-700 dark:text-slate-300 border-t border-slate-200/90 dark:border-slate-800 align-top";

function Section({
  eyebrow,
  title,
  description,
  actions,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className={`${cardClass} p-5 space-y-4`}>
      <div className="flex items-start justify-between gap-4 flex-wrap">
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
        {actions}
      </div>
      {children}
    </section>
  );
}

function Detail({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 text-sm">
      <dt className="text-slate-500 dark:text-slate-400">{label}</dt>
      <dd className="text-right font-medium text-slate-900 dark:text-slate-100">
        {value ?? "—"}
      </dd>
    </div>
  );
}

const badgeTones: Record<string, string> = {
  success:
    "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400",
  danger: "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-400",
  warning:
    "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400",
  neutral: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
};

function StatusBadge({ status }: { status: string | null | undefined }) {
  const normalized = (status ?? "UNKNOWN").toUpperCase();
  const tone =
    normalized.includes("PAID") || normalized.includes("POSTED")
      ? "success"
      : normalized.includes("CANCEL") || normalized.includes("REJECT")
        ? "danger"
        : normalized.includes("DRAFT")
          ? "warning"
          : "neutral";
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${badgeTones[tone]}`}
    >
      {normalized.replaceAll("_", " ")}
    </span>
  );
}

export function PaymentEntryDetailClient({ payment }: { payment: any }) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function submitPayment() {
    if (
      !confirm(
        "Submit this payment for independent approval? The draft will become immutable.",
      )
    )
      return;
    setIsSubmitting(true);
    try {
      const result = await submitPaymentEntryAction(payment.id);
      if (result.ok) {
        toast.success("Payment submitted for approval");
        router.push(`/accounting/payments/${result.data.id}`);
        router.refresh();
      } else toast.error(result.error);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to submit payment",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="space-y-4">
      <Section
        eyebrow="Payment control"
        title="Transaction summary"
        description="Party, ledger direction, amount, reference, and posting state."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={payment.status} />
            {payment.status === "DRAFT" ? (
              <button
                type="button"
                disabled={isSubmitting}
                onClick={submitPayment}
                className="inline-flex items-center gap-1.5 rounded-lg bg-(--frappe-primary) px-3 py-1.5 text-xs font-medium text-white hover:bg-(--frappe-primary-hover) disabled:opacity-60"
              >
                {isSubmitting ? (
                  <Loader2 aria-hidden="true" className="animate-spin" size={16} />
                ) : null}
                Submit for approval
              </button>
            ) : null}
          </div>
        }
      >
        <dl className="grid grid-cols-1 gap-3">
          <Detail label="Payment type" value={payment.paymentType} />
          <Detail
            label="Party"
            value={`${payment.partyName} (${payment.partyType})`}
          />
          <Detail
            label="Paid from"
            value={`${payment.paidFrom?.accountCode} — ${payment.paidFrom?.accountName}`}
          />
          <Detail
            label="Paid to"
            value={`${payment.paidTo?.accountCode} — ${payment.paidTo?.accountName}`}
          />
          <Detail
            label="Posting date"
            value={new Date(payment.postingDate).toLocaleDateString("en-IN")}
          />
          <Detail label="Reference number" value={payment.referenceNo || "—"} />
          <Detail
            label="Payment amount"
            value={formatAccountingMoney(payment.amount, "INR", 4)}
          />
          <Detail
            label="Remarks"
            value={payment.remarks || "No description provided"}
          />
        </dl>
      </Section>

      <Section
        eyebrow="Settlement"
        title="Invoice allocations"
        description="Documents whose outstanding balances are affected by this payment."
      >
        <div className="overflow-x-auto rounded-xl border border-slate-200/90 dark:border-slate-800">
          <table className="w-full min-w-[720px] border-collapse text-sm">
            <thead>
              <tr>
                <th className={tableHeadClass}>Invoice number</th>
                <th className={tableHeadClass}>Posting date</th>
                <th className={tableHeadClass}>Grand total</th>
                <th className={tableHeadClass}>Allocated amount</th>
                <th className={tableHeadClass}>Action</th>
              </tr>
            </thead>
            <tbody>
              {payment.allocations.length === 0 ? (
                <tr>
                  <td colSpan={5} className="!border-t-0">
                    <div className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                      This is an on-account payment with no document allocations.
                    </div>
                  </td>
                </tr>
              ) : (
                payment.allocations.map((allocation: any) => {
                  const invoice =
                    allocation.salesInvoice || allocation.purchaseInvoice;
                  const href = allocation.salesInvoice
                    ? `/accounting/sales-invoices/${invoice.id}`
                    : `/accounting/purchase-invoices/${invoice.id}`;
                  return (
                    <tr key={allocation.id}>
                      <td className={tableCellClass}>{invoice.invoiceNumber}</td>
                      <td className={tableCellClass}>
                        {new Date(invoice.postingDate).toLocaleDateString("en-IN")}
                      </td>
                      <td className={`${tableCellClass} font-mono tabular-nums text-right`}>
                        {formatAccountingMoney(invoice.grandTotal, "INR", 4)}
                      </td>
                      <td className={`${tableCellClass} font-mono tabular-nums text-right`}>
                        {formatAccountingMoney(allocation.allocatedAmount, "INR", 4)}
                      </td>
                      <td className={tableCellClass}>
                        <Link
                          href={href}
                          className="inline-flex items-center rounded-lg border border-slate-200/90 dark:border-slate-700 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                        >
                          Invoice details
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Section>
    </div>
  );
}
