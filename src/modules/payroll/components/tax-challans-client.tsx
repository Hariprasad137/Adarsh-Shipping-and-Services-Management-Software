"use client";

import * as React from "react";
import { toast } from "@/modules/notifications/client";
import { useRouter } from "next/navigation";
import { Modal } from "@/components/ui/modal";
import { PeopleControlInput } from "@/modules/people/components";
import { associateChallanAction, recordTaxChallanAction } from "@/modules/payroll/tax-challan-actions";

const selectClass =
  "w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 text-sm px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-500/20";
const btnSecondarySm =
  "py-1.5 px-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-xs rounded-lg transition-all disabled:opacity-60";
const btnSecondary =
  "py-2 px-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-sm rounded-xl transition-all disabled:opacity-60";
const btnPrimary =
  "py-2 px-4 bg-gradient-to-r from-indigo-600 via-indigo-700 to-indigo-600 hover:from-indigo-700 hover:to-indigo-800 text-white font-semibold text-sm rounded-xl shadow-lg shadow-indigo-600/25 transition-all active:scale-[0.99] disabled:opacity-60";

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
  actions,
}: {
  index?: string;
  title: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-3">
      <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
        {index ? <span className="mr-2 text-(--frappe-primary)">{index}</span> : null}
        {title}
      </h2>
      {actions ? <div>{actions}</div> : null}
    </header>
  );
}

type Challan = {
  id: string;
  challanNumber: string;
  amount: number;
  paymentDate: string;
  reference: string | null;
  associatedAmount: number;
  unassociatedAmount: number;
  isFullyAssociated: boolean;
};

type LiabilityOption = { month: string; label: string; outstanding: number };

function formatMoney(value: number) {
  return `₹${value.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(value));
}

export function TaxChallansClient({
  challans,
  liabilityOptions,
}: {
  challans: Challan[];
  liabilityOptions: LiabilityOption[];
}) {
  const router = useRouter();
  const [recordOpen, setRecordOpen] = React.useState(false);
  const [associateChallanId, setAssociateChallanId] = React.useState<string | null>(null);
  const [amount, setAmount] = React.useState("");
  const [paymentDate, setPaymentDate] = React.useState(() => new Date().toISOString().slice(0, 10));
  const [reference, setReference] = React.useState("");
  const [associateMonth, setAssociateMonth] = React.useState(liabilityOptions[0]?.month ?? "");
  const [associateAmount, setAssociateAmount] = React.useState("");
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const unassociated = challans.filter((c) => !c.isFullyAssociated);
  const associated = challans.filter((c) => c.isFullyAssociated);

  const handleRecord = async () => {
    setIsSubmitting(true);
    try {
      const response = await recordTaxChallanAction({ amount: Number(amount), paymentDate, reference });
      if (!response.ok) {
        toast.error(response.error);
        return;
      }
      toast.success("Challan recorded");
      setRecordOpen(false);
      setAmount("");
      router.refresh();
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAssociate = async () => {
    if (!associateChallanId) return;
    setIsSubmitting(true);
    try {
      const response = await associateChallanAction({
        challanId: associateChallanId,
        liabilityMonth: associateMonth,
        amount: Number(associateAmount),
      });
      if (!response.ok) {
        toast.error(response.error);
        return;
      }
      toast.success("Challan associated");
      setAssociateChallanId(null);
      setAssociateAmount("");
      router.refresh();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <Panel>
        <SectionHeading
          index="01"
          title="Unassociated"
          actions={
            <button type="button" onClick={() => setRecordOpen(true)} className={btnPrimary}>
              Record Challan
            </button>
          }
        />
        {unassociated.length === 0 ? (
          <>
            <p className="text-sm text-slate-500 dark:text-slate-400">You have no unassociated Challans as of now.</p>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Your Challans will be displayed here if you have payment amount that hasn&apos;t been
              associated to TDS liabilities. Record a new Challan and associate its payment amount to
              TDS liabilities.
            </p>
          </>
        ) : (
          <ul className="space-y-2">
            {unassociated.map((c) => (
              <li key={c.id} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-3 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-slate-900 dark:text-slate-100">{c.challanNumber} · {formatDate(c.paymentDate)}</span>
                  <span className="text-slate-900 dark:text-slate-100">{formatMoney(c.amount)} (unassociated {formatMoney(c.unassociatedAmount)})</span>
                  <button
                    type="button"
                    onClick={() => {
                      setAssociateChallanId(c.id);
                      setAssociateAmount(String(c.unassociatedAmount));
                    }}
                    disabled={liabilityOptions.length === 0}
                    className={btnSecondarySm}
                  >
                    Associate
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel>
        <SectionHeading index="02" title="Associated" />
        {associated.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">There are no fully associated challans.</p>
        ) : (
          <ul className="space-y-2">
            {associated.map((c) => (
              <li key={c.id} className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-3 text-sm">
                <span className="font-semibold text-slate-900 dark:text-slate-100">{c.challanNumber} · {formatDate(c.paymentDate)}</span>
                <span className="text-slate-900 dark:text-slate-100">{formatMoney(c.amount)}</span>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Modal open={recordOpen} title="Record Challan" onClose={() => setRecordOpen(false)}>
        <div className="space-y-4">
          <label className="block space-y-1 text-sm">
            <span className="font-medium text-slate-900 dark:text-slate-100">Amount</span>
            <PeopleControlInput type="number" value={amount} onChange={(e) => setAmount(e.target.value)} />
          </label>
          <label className="block space-y-1 text-sm">
            <span className="font-medium text-slate-900 dark:text-slate-100">Payment date</span>
            <PeopleControlInput type="date" value={paymentDate} onChange={(e) => setPaymentDate(e.target.value)} />
          </label>
          <label className="block space-y-1 text-sm">
            <span className="font-medium text-slate-900 dark:text-slate-100">Reference (BSR code / CIN)</span>
            <PeopleControlInput value={reference} onChange={(e) => setReference(e.target.value)} />
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setRecordOpen(false)} className={btnSecondary}>
              Cancel
            </button>
            <button type="button" onClick={() => void handleRecord()} disabled={isSubmitting || !(Number(amount) > 0)} className={btnPrimary}>
              {isSubmitting ? "Saving…" : "Save"}
            </button>
          </div>
        </div>
      </Modal>

      <Modal open={associateChallanId != null} title="Associate Challan" onClose={() => setAssociateChallanId(null)}>
        <div className="space-y-4">
          <label className="block space-y-1 text-sm">
            <span className="font-medium text-slate-900 dark:text-slate-100">Liability period</span>
            <select value={associateMonth} onChange={(e) => setAssociateMonth(e.target.value)} className={selectClass}>
              {liabilityOptions.map((opt) => (
                <option key={opt.month} value={opt.month}>
                  {opt.label} (outstanding {formatMoney(opt.outstanding)})
                </option>
              ))}
            </select>
          </label>
          <label className="block space-y-1 text-sm">
            <span className="font-medium text-slate-900 dark:text-slate-100">Amount to associate</span>
            <PeopleControlInput type="number" value={associateAmount} onChange={(e) => setAssociateAmount(e.target.value)} />
          </label>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setAssociateChallanId(null)} className={btnSecondary}>
              Cancel
            </button>
            <button type="button" onClick={() => void handleAssociate()} disabled={isSubmitting || !(Number(associateAmount) > 0)} className={btnPrimary}>
              {isSubmitting ? "Saving…" : "Associate"}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
