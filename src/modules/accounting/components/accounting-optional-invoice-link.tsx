"use client";

import { Link2 } from "lucide-react";
import { useId, useState } from "react";

const fieldClass =
  "w-full rounded-lg border border-slate-200/90 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 disabled:opacity-60";

export interface AccountingInvoiceLinkOption {
  id: string;
  label: string;
}

export function AccountingOptionalInvoiceLink({
  disabled = false,
  onChange,
  options,
  value,
}: {
  disabled?: boolean;
  onChange: (invoiceId: string) => void;
  options: AccountingInvoiceLinkOption[];
  value: string;
}) {
  const selectId = useId();
  const [isChoosingInvoice, setIsChoosingInvoice] = useState(Boolean(value));

  return (
    <div className="space-y-1">
      <label
        htmlFor={isChoosingInvoice ? selectId : undefined}
        className="text-xs font-medium text-slate-600 dark:text-slate-400"
      >
        Original invoice (optional)
      </label>
      {isChoosingInvoice ? (
        <select
          className={fieldClass}
          aria-label="Choose original invoice"
          disabled={disabled}
          id={selectId}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        >
          <option value="">
            {options.length > 0 ? "Choose invoice" : "No eligible invoices available"}
          </option>
          {options.map((option) => (
            <option key={option.id} value={option.id}>
              {option.label}
            </option>
          ))}
        </select>
      ) : (
        <button
          type="button"
          disabled={disabled}
          onClick={() => setIsChoosingInvoice(true)}
          className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200/90 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-60"
        >
          <Link2 aria-hidden="true" size={14} />
          Link with invoice
        </button>
      )}
    </div>
  );
}
