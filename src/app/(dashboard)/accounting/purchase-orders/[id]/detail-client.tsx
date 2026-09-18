"use client";

/* eslint-disable @typescript-eslint/no-explicit-any */

import { Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ReactNode, useMemo, useState } from "react";
import { toast } from "@/modules/notifications/client";
import { cn } from "@/lib/utils";

import { convertPurchaseOrderToPurchaseInvoiceAction } from "@/modules/accounting/purchase-order-actions";
import { formatAccountingMoney } from "@/modules/accounting/operational-helpers";

const cardClass =
  "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs";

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

function AccountingAction({
  children,
  disabled,
  onClick,
}: {
  children: ReactNode;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="inline-flex items-center gap-1.5 rounded-lg bg-(--frappe-primary) px-3 py-1.5 text-xs font-medium text-white whitespace-nowrap hover:bg-(--frappe-primary-hover) disabled:opacity-60 disabled:cursor-not-allowed"
    >
      {children}
    </button>
  );
}

function AccountingActionLink({ children, href }: { children: ReactNode; href: string }) {
  return (
    <Link
      href={href}
      className="inline-flex items-center rounded-lg border border-slate-200/90 dark:border-slate-700 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
    >
      {children}
    </Link>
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

function AccountingDetailList({ children }: { children: ReactNode }) {
  return (
    <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-3 [&>div>dt]:text-xs [&>div>dt]:font-medium [&>div>dt]:text-slate-500 dark:[&>div>dt]:text-slate-400 [&>div>dd]:text-sm [&>div>dd]:text-slate-900 dark:[&>div>dd]:text-slate-100 [&>div>dd]:mt-0.5">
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

function AccountingTable({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200/90 dark:border-slate-800">
      <table
        className={cn(
          "w-full min-w-[720px] border-collapse text-sm",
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
    normalized.includes("APPROVED") || normalized.includes("POSTED") || normalized.includes("PAID")
      ? "success"
      : normalized.includes("CANCEL") || normalized.includes("REJECT")
        ? "danger"
        : normalized.includes("DRAFT") || normalized.includes("PENDING")
          ? "warning"
          : "neutral";
  return (
    <span className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium", badgeTones[tone])}>
      {normalized.replaceAll("_", " ")}
    </span>
  );
}

function formatDate(value: string | null | undefined) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-IN");
}

export function PurchaseOrderDetailClient({
  purchaseOrder,
}: {
  purchaseOrder: any;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const totals = useMemo(() => {
    const subtotal = purchaseOrder.items.reduce(
      (sum: number, item: any) =>
        sum + Number(item.qty) * Number(item.rate) * Number(item.exchangeRate ?? 1),
      0,
    );
    const tax = purchaseOrder.items.reduce(
      (sum: number, item: any) =>
        sum +
        Number(item.qty) *
          Number(item.rate) *
          Number(item.exchangeRate ?? 1) *
          (Number(item.taxPercent ?? 0) / 100),
      0,
    );
    return { subtotal, tax };
  }, [purchaseOrder.items]);

  async function convertToPurchaseInvoice() {
    setBusy(true);
    try {
      const result = await convertPurchaseOrderToPurchaseInvoiceAction(
        purchaseOrder.id,
      );
      if (!result.ok) {
        throw new Error(result.error);
      }
      toast.success("Draft purchase invoice created");
      router.push(`/accounting/purchase-invoices/${result.data.id}`);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Purchase order could not be converted";
      if (
        message === "PURCHASE_ORDER_MIXED_TAX_RATES_NOT_SUPPORTED_FOR_CONVERSION"
      ) {
        toast.error(
          "This purchase order has mixed tax rates. Create the purchase invoice manually for now.",
        );
      } else if (message.startsWith("PURCHASE_ORDER_ALREADY_CONVERTED:")) {
        const [, invoiceId] = message.split(":");
        toast.error("A draft or active bill already exists for this purchase order.");
        if (invoiceId) {
          router.push(`/accounting/purchase-invoices/${invoiceId}`);
        }
      } else {
        toast.error(message);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <AccountingMetrics>
        <AccountingMetric
          label="Subtotal"
          value={formatAccountingMoney(totals.subtotal.toFixed(2), "INR", 4)}
        />
        <AccountingMetric
          label="Estimated GST"
          value={formatAccountingMoney(totals.tax.toFixed(2), "INR", 4)}
        />
        <AccountingMetric
          label="Grand total"
          value={formatAccountingMoney(
            Number(purchaseOrder.total).toFixed(2),
            "INR",
            4,
          )}
        />
        <AccountingMetric
          label="Linked bills"
          value={String(purchaseOrder.linkedPurchaseInvoices.length)}
        />
      </AccountingMetrics>

      <AccountingSection
        eyebrow="Purchase control"
        title="Purchase order summary"
        description="Supplier, commercial terms, workflow status, and Accounting handoff readiness."
        actions={
          <div className="flex items-center gap-2">
            <AccountingStatus
              status={`${purchaseOrder.status} / ${purchaseOrder.approvalStatus}`}
            />
            <AccountingAction
              disabled={busy}
              onClick={() => void convertToPurchaseInvoice()}
            >
              {busy ? (
                <Loader2 aria-hidden="true" className="animate-spin" size={16} />
              ) : null}
              Convert to draft bill
            </AccountingAction>
          </div>
        }
      >
        <AccountingDetailList>
          <AccountingDetail label="Supplier" value={purchaseOrder.vendor?.name || "—"} />
          <AccountingDetail label="Customer account" value={purchaseOrder.account?.name || "—"} />
          <AccountingDetail label="Issue date" value={formatDate(purchaseOrder.date)} />
          <AccountingDetail label="Due / delivery date" value={formatDate(purchaseOrder.dueDate)} />
          <AccountingDetail label="Terms" value={purchaseOrder.terms || "—"} />
          <AccountingDetail label="Owner" value={purchaseOrder.owner?.name || "—"} />
          <AccountingDetail label="Supplier email" value={purchaseOrder.vendor?.email || "—"} />
          <AccountingDetail label="Supplier phone" value={purchaseOrder.vendor?.phone || "—"} />
          <AccountingDetail
            label="Notes"
            value={purchaseOrder.manualNotes || "No notes recorded"}
          />
        </AccountingDetailList>
      </AccountingSection>

      <AccountingSection
        eyebrow="Line items"
        title="Ordered goods and services"
        description="Commercial lines that can be turned into a draft purchase invoice when tax treatment is uniform."
      >
        <AccountingTable>
          <thead>
            <tr>
              <th>Item</th>
              <th>Qty</th>
              <th>Rate</th>
              <th>Currency</th>
              <th>GST</th>
              <th>Amount</th>
            </tr>
          </thead>
          <tbody>
            {purchaseOrder.items.length === 0 ? (
              <AccountingEmptyTableRow colSpan={6}>
                No purchase-order items are recorded.
              </AccountingEmptyTableRow>
            ) : (
              purchaseOrder.items.map((item: any) => (
                <tr key={item.id}>
                  <td>{item.productName}</td>
                  <td>{Number(item.qty).toLocaleString("en-IN")}</td>
                  <td className="font-mono tabular-nums">
                    {formatAccountingMoney(Number(item.rate).toFixed(2), item.currency || "INR", 4)}
                  </td>
                  <td>{item.currency || "INR"}</td>
                  <td>{Number(item.taxPercent ?? 0).toLocaleString("en-IN")} %</td>
                  <td className="font-mono tabular-nums">
                    {formatAccountingMoney(Number(item.amount).toFixed(2), "INR", 4)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </AccountingTable>
      </AccountingSection>

      <AccountingSection
        eyebrow="Linked bills"
        title="Purchase invoice lineage"
        description="Any existing supplier bills already created from this purchase order."
      >
        <AccountingTable>
          <thead>
            <tr>
              <th>Invoice</th>
              <th>Created</th>
              <th>Status</th>
              <th>Total</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {purchaseOrder.linkedPurchaseInvoices.length === 0 ? (
              <AccountingEmptyTableRow colSpan={5}>
                No purchase invoices have been created from this purchase order yet.
              </AccountingEmptyTableRow>
            ) : (
              purchaseOrder.linkedPurchaseInvoices.map((invoice: any) => (
                <tr key={invoice.id}>
                  <td>{invoice.invoiceNumber}</td>
                  <td>{formatDate(invoice.createdAt)}</td>
                  <td>
                    <AccountingStatus status={invoice.status} />
                  </td>
                  <td className="font-mono tabular-nums">
                    {formatAccountingMoney(invoice.grandTotal, "INR", 4)}
                  </td>
                  <td>
                    <AccountingActionLink
                      href={`/accounting/purchase-invoices/${invoice.id}`}
                    >
                      Review bill
                    </AccountingActionLink>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </AccountingTable>
      </AccountingSection>
    </div>
  );
}
