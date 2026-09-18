"use client";

const fieldClass =
  "w-full rounded-lg border border-slate-200/90 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100";

export type AccountingNoteKind =
  | "sales-credit"
  | "sales-debit"
  | "purchase-credit"
  | "purchase-debit";

const salesCreditNoteReasons = [
  "Sales Return",
  "Post-Sale Discount",
  "Deficiency in Service",
  "Correction in Invoice",
  "Change in POS",
  "Finalization of Provisional Assessment",
  "Others",
];

export const purchaseCreditNoteReasons = [
  "Additional Vendor Charges or Underbilling",
  "Price or Rate Increase",
  "Quantity Received but Not Billed",
  "Freight, Handling or Other Vendor Charges",
  "Tax Short Charged by Vendor",
  "Reversal of Purchase Return or Debit Note",
  "Interest or Late Payment Charges",
  "Purchase Invoice Correction",
  "Others",
];

export const salesDebitNoteReasons = [
  "Additional Charges or Underbilling",
  "Price or Rate Increase",
  "Quantity Undercharged",
  "Freight, Handling or Other Recoverable Charges",
  "Tax Short Charged",
  "Interest or Late Payment Charges",
  "Invoice Correction",
  "Others",
];

export const purchaseDebitNoteReasons = [
  "Purchase Return",
  "Quantity Shortage or Short Supply",
  "Damaged or Rejected Goods",
  "Quality Deficiency",
  "Vendor Overbilling or Rate Difference",
  "Post-Purchase Discount or Rebate",
  "Tax Overcharged or Tax Correction",
  "Deficiency in Service",
  "Others",
];

export function noteReasonsFor(kind: AccountingNoteKind) {
  if (kind === "sales-debit") return salesDebitNoteReasons;
  if (kind === "purchase-credit") return purchaseCreditNoteReasons;
  if (kind === "purchase-debit") return purchaseDebitNoteReasons;
  return salesCreditNoteReasons;
}

export function AccountingNoteReasonSelect({
  kind,
  onChange,
  value,
}: {
  kind: AccountingNoteKind;
  onChange: (reason: string) => void;
  value: string;
}) {
  return (
    <div className="space-y-1">
      <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
        Reason for note
      </label>
      <select
        className={fieldClass}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="">Select reason</option>
        {noteReasonsFor(kind).map((reason) => (
          <option key={reason} value={reason}>
            {reason}
          </option>
        ))}
      </select>
    </div>
  );
}
