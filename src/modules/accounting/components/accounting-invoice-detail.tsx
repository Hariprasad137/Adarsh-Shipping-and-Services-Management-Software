"use client";

/* eslint-disable @typescript-eslint/no-explicit-any */

import { Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ReactNode, useState } from "react";
import { toast } from "@/modules/notifications/client";
import {
  submitPurchaseInvoiceAction,
  submitSalesInvoiceAction,
} from "@/modules/accounting/actions";
import {
  addDecimalStrings,
  compareDecimalStrings,
  formatAccountingMoney,
} from "@/modules/accounting/operational-helpers";

const cardClass =
  "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs";
const tableHeadClass =
  "text-left text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400 px-3 py-2 bg-slate-50 dark:bg-slate-800/40";
const tableCellClass =
  "px-3 py-2.5 text-sm text-slate-700 dark:text-slate-300 border-t border-slate-200/90 dark:border-slate-800 align-top";

function Section({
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
    <section className={`${cardClass} p-5 space-y-4`}>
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
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {description}
            </p>
          ) : null}
        </div>
        {actions}
      </div>
      {children}
    </section>
  );
}

function Detail({ label, value }: { label: ReactNode; value: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 text-sm">
      <dt className="text-slate-500 dark:text-slate-400">{label}</dt>
      <dd className="text-right font-medium text-slate-900 dark:text-slate-100">
        {value ?? "—"}
      </dd>
    </div>
  );
}

function MetricTile({ label, value }: { label: ReactNode; value: ReactNode }) {
  return (
    <div className={`${cardClass} p-4 space-y-1`}>
      <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</p>
      <p className="text-lg font-semibold text-slate-900 dark:text-slate-100">{value}</p>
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
    normalized.includes("PAID") || normalized.includes("POSTED") || normalized.includes("APPROVED")
      ? "success"
      : normalized.includes("CANCEL") || normalized.includes("REJECT")
        ? "danger"
        : normalized.includes("DRAFT") || normalized.includes("PENDING")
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

export function AccountingInvoiceDetail({
  invoice,
  kind,
}: {
  invoice: any;
  kind: "sales" | "purchase";
}) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const party = kind === "sales" ? invoice.customer : invoice.supplier;
  const subtotal = addDecimalStrings(
    ...invoice.items.map((item: any) => item.amount),
  );

  async function submitInvoice() {
    if (
      !confirm(
        `Submit this ${kind} invoice for independent approval? The draft will become immutable.`,
      )
    )
      return;
    setIsSubmitting(true);
    try {
      const result =
        kind === "sales"
          ? await submitSalesInvoiceAction(invoice.id)
          : await submitPurchaseInvoiceAction(invoice.id);
      if (result.ok) {
        toast.success("Invoice submitted for approval");
        router.push(`/accounting/documents/${result.data.id}`);
        router.refresh();
      } else toast.error(result.error);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to submit invoice",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="space-y-4">
      <Section
        eyebrow="Invoice control"
        title={`${kind === "sales" ? "Customer" : "Supplier"} profile`}
        description="Counterparty, dates, narration, balance, and posting state."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={invoice.status} />
            {invoice.status === "DRAFT" ? (
              <button
                type="button"
                disabled={isSubmitting}
                onClick={submitInvoice}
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
          <Detail
            label={kind === "sales" ? "Customer" : "Supplier"}
            value={party?.name || "—"}
          />
          <Detail
            label="Address"
            value={
              kind === "sales"
                ? party?.billingAddress || "No billing address"
                : party?.address || "No address provided"
            }
          />
          <Detail
            label="Posting date"
            value={new Date(invoice.postingDate).toLocaleDateString("en-IN")}
          />
          <Detail
            label="Due date"
            value={new Date(invoice.dueDate).toLocaleDateString("en-IN")}
          />
          <Detail label="Remarks" value={invoice.remarks || "No description provided"} />
          {kind === "sales" && invoice.deal ? (
            <Detail
              label="Linked CRM deal"
              value={
                <Link
                  href={`/crm/deals/${invoice.deal.id}`}
                  className="inline-flex items-center rounded-lg border border-slate-200/90 dark:border-slate-700 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  {invoice.deal.name}
                </Link>
              }
            />
          ) : null}
        </dl>
      </Section>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <MetricTile
          label="Grand total"
          value={formatAccountingMoney(invoice.grandTotal, "INR", 4)}
        />
        <MetricTile
          label="Paid amount"
          value={formatAccountingMoney(invoice.paidAmount, "INR", 4)}
        />
        <MetricTile
          label="Outstanding"
          value={formatAccountingMoney(invoice.outstandingAmount, "INR", 4)}
        />
      </div>

      <Section
        eyebrow="Invoice value"
        title="Line items"
        description="The products, services, quantities, and rates included in this document."
      >
        <div className="overflow-x-auto rounded-xl border border-slate-200/90 dark:border-slate-800">
          <table className="w-full min-w-[640px] border-collapse text-sm">
            <thead>
              <tr>
                <th className={tableHeadClass}>Item name</th>
                <th className={tableHeadClass}>Quantity</th>
                <th className={tableHeadClass}>Rate</th>
                <th className={tableHeadClass}>Amount</th>
              </tr>
            </thead>
            <tbody>
              {invoice.items.map((item: any) => (
                <tr key={item.id}>
                  <td className={tableCellClass}>{item.itemName}</td>
                  <td className={`${tableCellClass} font-mono tabular-nums text-right`}>{item.qty}</td>
                  <td className={`${tableCellClass} font-mono tabular-nums text-right`}>
                    {formatAccountingMoney(item.rate, "INR", 4)}
                  </td>
                  <td className={`${tableCellClass} font-mono tabular-nums text-right`}>
                    {formatAccountingMoney(item.amount, "INR", 4)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th className={`${tableCellClass} text-left font-semibold`}>Subtotal</th>
                <td colSpan={2} className={tableCellClass} />
                <td className={`${tableCellClass} font-mono tabular-nums text-right`}>
                  {formatAccountingMoney(subtotal, "INR", 4)}
                </td>
              </tr>
              <tr>
                <th className={`${tableCellClass} text-left font-semibold`}>Discount</th>
                <td colSpan={2} className={tableCellClass} />
                <td className={`${tableCellClass} font-mono tabular-nums text-right`}>
                  {formatAccountingMoney(invoice.discountAmount, "INR", 4)}
                </td>
              </tr>
              <tr>
                <th className={`${tableCellClass} text-left font-semibold`}>Tax</th>
                <td colSpan={2} className={tableCellClass} />
                <td className={`${tableCellClass} font-mono tabular-nums text-right`}>
                  {formatAccountingMoney(invoice.taxAmount, "INR", 4)}
                </td>
              </tr>
              <tr>
                <th className={`${tableCellClass} text-left font-semibold`}>Grand total</th>
                <td colSpan={2} className={tableCellClass} />
                <td className={`${tableCellClass} font-mono tabular-nums text-right font-semibold`}>
                  {formatAccountingMoney(invoice.grandTotal, "INR", 4)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </Section>

      {invoice.payments?.length > 0 ? (
        <Section
          eyebrow="Settlement"
          title="Applied payments"
          description="Payment entries allocated against this invoice."
        >
          <div className="overflow-x-auto rounded-xl border border-slate-200/90 dark:border-slate-800">
            <table className="w-full min-w-[640px] border-collapse text-sm">
              <thead>
                <tr>
                  <th className={tableHeadClass}>Payment reference</th>
                  <th className={tableHeadClass}>Posting date</th>
                  <th className={tableHeadClass}>Allocated amount</th>
                  <th className={tableHeadClass}>Action</th>
                </tr>
              </thead>
              <tbody>
                {invoice.payments.map((payment: any) => (
                  <tr key={payment.id}>
                    <td className={tableCellClass}>
                      {payment.paymentEntry.referenceNo ||
                        `PAY-${payment.paymentEntry.id.slice(-6).toUpperCase()}`}
                    </td>
                    <td className={tableCellClass}>
                      {new Date(payment.paymentEntry.postingDate).toLocaleDateString("en-IN")}
                    </td>
                    <td className={`${tableCellClass} font-mono tabular-nums text-right`}>
                      {formatAccountingMoney(payment.allocatedAmount, "INR", 4)}
                    </td>
                    <td className={tableCellClass}>
                      <Link
                        href={`/accounting/payment-entries/${payment.paymentEntry.id}`}
                        className="inline-flex items-center rounded-lg border border-slate-200/90 dark:border-slate-700 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        Payment details
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
      ) : null}

      {invoice.glEntries?.length > 0 ? (
        <Section
          eyebrow="Posted ledger"
          title="General ledger entries"
          description="Posting and reversal records generated by this invoice."
        >
          <div className="overflow-x-auto rounded-xl border border-slate-200/90 dark:border-slate-800">
            <table className="w-full min-w-[720px] border-collapse text-sm">
              <thead>
                <tr>
                  <th className={tableHeadClass}>Account</th>
                  <th className={tableHeadClass}>Debit</th>
                  <th className={tableHeadClass}>Credit</th>
                  <th className={tableHeadClass}>Remarks</th>
                  <th className={tableHeadClass}>Status</th>
                </tr>
              </thead>
              <tbody>
                {invoice.glEntries.map((entry: any) => (
                  <tr key={entry.id}>
                    <td className={tableCellClass}>
                      <p className="font-medium text-slate-900 dark:text-slate-100">{entry.account.accountName}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{entry.account.accountCode}</p>
                    </td>
                    <td className={`${tableCellClass} font-mono tabular-nums text-right`}>
                      {compareDecimalStrings(entry.debit, "0") > 0
                        ? formatAccountingMoney(entry.debit, "INR", 4)
                        : "—"}
                    </td>
                    <td className={`${tableCellClass} font-mono tabular-nums text-right`}>
                      {compareDecimalStrings(entry.credit, "0") > 0
                        ? formatAccountingMoney(entry.credit, "INR", 4)
                        : "—"}
                    </td>
                    <td className={tableCellClass}>{entry.remarks || "—"}</td>
                    <td className={tableCellClass}>
                      <StatusBadge status={entry.isCancelled ? "CANCELLED" : "POSTED"} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
      ) : null}
    </div>
  );
}
