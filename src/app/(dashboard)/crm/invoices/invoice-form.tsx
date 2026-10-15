"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { toast } from "@/modules/notifications/client";
import {
  createInvoiceAction,
  updateInvoiceAction,
} from "@/modules/crm/actions";
import { Save, Plus, Trash2, FileText, Building } from "lucide-react";
import { MOCK_ITEMS } from "@/lib/items/mock-data";

interface Option {
  id: string;
  name: string;
}

interface InvoiceItem {
  productName: string;
  qty: number;
  rate: number;
  taxPercent: number;
  currency: string;
  exchangeRate: number;
}

interface InvoiceFormProps {
  initialData?: any;
  accounts: Option[];
  contacts: { id: string; name: string; accountId?: string | null }[];
  vendors: Option[];
  employees: Option[];
  products?: { id: string; name: string; price: number; taxPercent: number }[];
  bankAccounts?: { id: string; accountName: string; accountCode: string }[];
  nextNumbers?: Record<string, string>;
  defaultType?: string;
  redirectPath?: string;
  allowedTypes?: string[];
}

const fieldClass =
  "w-full px-3.5 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-3 focus:ring-indigo-100 dark:focus:ring-indigo-900/40 focus:border-indigo-300 dark:focus:border-indigo-700 disabled:opacity-50";
const cellFieldClass =
  "w-full px-2 py-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-300 dark:focus:border-indigo-700 disabled:opacity-50";
const microLabelClass =
  "block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1.5";
const sectionHeadingClass =
  "text-xs font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-2";

export function InvoiceForm({
  initialData,
  accounts,
  contacts,
  vendors,
  employees,
  products = [],
  bankAccounts = [],
  nextNumbers = {},
  defaultType = "QUOTE",
  redirectPath = "/crm/invoices",
  allowedTypes,
}: InvoiceFormProps) {
  const router = useRouter();
  const isEdit = !!initialData;

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [invoiceNumber, setInvoiceNumber] = useState(
    initialData?.invoiceNumber || "",
  );
  const [type, setType] = useState(initialData?.type || defaultType);
  const [discount, setDiscount] = useState<number>(initialData?.discount || 0);

  const [accountId, setAccountId] = useState(initialData?.accountId || "");
  const [issueDate, setIssueDate] = useState(
    initialData?.date
      ? new Date(initialData.date).toISOString().split("T")[0]
      : new Date().toISOString().split("T")[0],
  );
  const [dueDateState, setDueDateState] = useState(
    initialData?.dueDate
      ? new Date(initialData.dueDate).toISOString().split("T")[0]
      : "",
  );

  // Line items state
  const [items, setItems] = useState<InvoiceItem[]>(
    initialData?.items?.map((item: any) => ({
      productName: item.productName,
      qty: item.qty,
      rate: item.rate,
      taxPercent: item.taxPercent || 18,
      currency: item.currency || "INR",
      exchangeRate: item.exchangeRate || 1,
    })) || [
      {
        productName: "",
        qty: 1,
        rate: 0,
        taxPercent: 18,
        currency: "INR",
        exchangeRate: 1,
      },
    ],
  );

  useEffect(() => {
    if (!isEdit && nextNumbers && nextNumbers[type]) {
      setInvoiceNumber(nextNumbers[type]);
    }
  }, [type, isEdit, nextNumbers]);

  const handleAddItem = () => {
    setItems((prev) => [
      ...prev,
      {
        productName: "",
        qty: 1,
        rate: 0,
        taxPercent: 18,
        currency: "INR",
        exchangeRate: 1,
      },
    ]);
  };

  const handleRemoveItem = (index: number) => {
    if (items.length === 1) {
      toast.warning("At least one line item is required");
      return;
    }
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  const handleItemChange = (
    index: number,
    field: keyof InvoiceItem,
    value: any,
  ) => {
    if (field === "productName" && value === "__ADD_NEW__") {
      router.push("/crm/items/new");
      return;
    }

    setItems((prev) =>
      prev.map((item, i) => {
        if (i !== index) return item;
        const updated = {
          ...item,
          [field]:
            field === "productName" || field === "currency"
              ? value
              : parseFloat(value) || 0,
        };

        if (field === "currency" && value === "INR") {
          updated.exchangeRate = 1;
        }

        if (field === "productName") {
          const q = value.trim().toLowerCase();
          const prodMatch = products.find((p) => p.name.toLowerCase() === q);
          if (prodMatch) {
            updated.rate = prodMatch.price;
            updated.taxPercent = prodMatch.taxPercent;
          } else {
            const itemMatch = MOCK_ITEMS.find(
              (i) => i.name.toLowerCase() === q,
            );
            if (itemMatch) {
              updated.rate = itemMatch.rate;
            }
          }
        }
        return updated;
      }),
    );
  };

  // Real-time calculations
  const totals = React.useMemo(() => {
    const subtotal = items.reduce(
      (sum, item) => sum + item.qty * item.rate * item.exchangeRate,
      0,
    );
    const tax = items.reduce(
      (sum, item) =>
        sum +
        item.qty * item.rate * item.exchangeRate * (item.taxPercent / 100),
      0,
    );
    const total = subtotal + tax - discount;
    return { subtotal, tax, total };
  }, [items, discount]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!invoiceNumber.trim()) {
      toast.error("Invoice / Quote Number is required");
      return;
    }

    const hasEmptyProduct = items.some((item) => !item.productName.trim());
    if (hasEmptyProduct) {
      toast.error("All line items must have a Product Name");
      return;
    }

    setIsSubmitting(true);
    const fd = new FormData(e.currentTarget);
    fd.append("type", type);
    fd.append("discount", discount.toString());

    // Explicitly add accountId since it is controlled
    fd.append("accountId", accountId);

    const res = isEdit
      ? await updateInvoiceAction(initialData.id, fd, JSON.stringify(items))
      : await createInvoiceAction(fd, JSON.stringify(items));

    setIsSubmitting(false);

    if (res.ok) {
      toast.success(
        isEdit ? "Record updated successfully" : "Record created successfully",
      );
      router.push(redirectPath);
    } else {
      toast.error(res.error);
    }
  };

  const invoiceTypes =
    allowedTypes && allowedTypes.length > 0
      ? allowedTypes
      : ["QUOTE", "INVOICE", "DEBIT_NOTE", "SALES_ORDER", "PURCHASE_ORDER"];

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-8 max-w-5xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-6 shadow-xs"
    >
      {/* ─── SECTION: BASIC INFO ────────────────────────────────────────── */}
      <div className="space-y-4">
        <h3 className={sectionHeadingClass}>
          <FileText className="size-4 text-indigo-600 dark:text-indigo-400" />
          <span>Basic Document Information</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className={microLabelClass}>Document Type *</label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              disabled={isEdit || invoiceTypes.length === 1}
              className={fieldClass}
            >
              {invoiceTypes.map((t) => (
                <option key={t} value={t}>
                  {t.replace("_", " ")}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={microLabelClass}>Document Number *</label>
            <input
              type="text"
              name="invoiceNumber"
              value={invoiceNumber}
              onChange={(e) => setInvoiceNumber(e.target.value)}
              placeholder="e.g. QT-1001 or INV-2026-001"
              disabled={isEdit}
              className={`${fieldClass} font-semibold`}
              required
            />
          </div>
          <div>
            <label className={microLabelClass}>Issue Date *</label>
            <input
              type="date"
              name="date"
              value={issueDate}
              onChange={(e) => setIssueDate(e.target.value)}
              className={fieldClass}
              required
            />
          </div>
          <div>
            <label className={microLabelClass}>Bank Details</label>
            <select
              name="bankDetails"
              defaultValue={initialData?.bankDetails || ""}
              className={fieldClass}
            >
              <option value="">Select Bank Account...</option>
              {bankAccounts.map((acc) => (
                <option
                  key={acc.id}
                  value={`${acc.accountName} (A/C: ${acc.accountCode})`}
                >
                  {acc.accountName} ({acc.accountCode})
                </option>
              ))}
            </select>
          </div>
          {type === "INVOICE" || type === "DEBIT_NOTE" ? (
            <input
              type="hidden"
              name="dueDate"
              value={
                new Date(
                  new Date(issueDate).getTime() + 30 * 24 * 60 * 60 * 1000,
                )
                  .toISOString()
                  .split("T")[0]
              }
            />
          ) : (
            <div>
              <label className={microLabelClass}>Due Date</label>
              <input
                type="date"
                name="dueDate"
                value={dueDateState}
                onChange={(e) => setDueDateState(e.target.value)}
                className={fieldClass}
              />
            </div>
          )}
        </div>
      </div>

      {/* ─── SECTION: RELATED PARTIES ───────────────────────────────────── */}
      <div className="space-y-4">
        <h3 className={sectionHeadingClass}>
          <Building className="size-4 text-indigo-600 dark:text-indigo-400" />
          <span>Related Parties & Ownership</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className={microLabelClass}>Customer (Account)</label>
            <select
              name="accountId"
              value={accountId}
              onChange={(e) => setAccountId(e.target.value)}
              className={fieldClass}
            >
              <option value="">Link Account</option>
              {accounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={microLabelClass}>Contact Person</label>
            <select
              name="contactId"
              defaultValue={initialData?.contactId || ""}
              className={fieldClass}
            >
              <option value="">Link Contact</option>
              {contacts
                .filter((c) => !accountId || c.accountId === accountId)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
            </select>
          </div>
          {type === "PURCHASE_ORDER" && (
            <div>
              <label className={microLabelClass}>Vendor (Suppliers)</label>
              <select
                name="vendorId"
                defaultValue={initialData?.vendorId || ""}
                className={fieldClass}
              >
                <option value="">Link Vendor</option>
                {vendors.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name}
                  </option>
                ))}
              </select>
            </div>
          )}
          <input
            type="hidden"
            name="status"
            value={initialData?.status || "DRAFT"}
          />
          <div>
            <label className={microLabelClass}>Document Owner *</label>
            <select
              name="ownerId"
              defaultValue={initialData?.ownerId || ""}
              className={fieldClass}
              required
            >
              <option value="">Select Owner</option>
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* ─── DYNAMIC LINE ITEM EDITOR ─── */}
      <div className="space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
          <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider flex items-center gap-2">
            <span>Line Items (Freight, Local Handling, CHA services)</span>
          </h3>
          {/* eslint-disable-next-line no-restricted-syntax -- Stitch-driven rebuild, plain Tailwind control by design. */}
          <button
            type="button"
            onClick={handleAddItem}
            className="flex items-center gap-1 px-3 py-1.5 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-xs font-bold text-indigo-600 dark:text-indigo-400 rounded-lg cursor-pointer"
          >
            <Plus className="size-3.5" />
            <span>Add Item Row</span>
          </button>
        </div>

        <div className="overflow-x-auto border border-slate-200/90 dark:border-slate-800 rounded-lg">
          <table className="w-full text-left text-xs text-slate-500 dark:text-slate-400 border-collapse whitespace-nowrap">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 font-bold text-slate-500 dark:text-slate-400">
                <th className="px-4 py-3 min-w-[200px] whitespace-nowrap">
                  Product / Service Name *
                </th>
                <th className="px-4 py-3 w-24 whitespace-nowrap">Currency</th>
                <th className="px-4 py-3 w-28 whitespace-nowrap">
                  Exchange Rate
                </th>
                <th className="px-4 py-3 w-20 whitespace-nowrap">Qty</th>
                <th className="px-4 py-3 w-28 whitespace-nowrap">Rate</th>
                <th className="px-4 py-3 w-28 whitespace-nowrap">
                  GST Tax (%)
                </th>
                <th className="px-4 py-3 w-32 whitespace-nowrap text-right">
                  Amount (INR)
                </th>
                <th className="px-4 py-3 w-12 whitespace-nowrap text-center" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {items.map((item, index) => {
                const itemAmount =
                  item.qty *
                  item.rate *
                  item.exchangeRate *
                  (1 + item.taxPercent / 100);

                return (
                  <tr
                    key={index}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40"
                  >
                    <td className="px-4 py-2 whitespace-nowrap">
                      <input
                        type="text"
                        value={item.productName}
                        list="products-datalist"
                        onChange={(e) =>
                          handleItemChange(index, "productName", e.target.value)
                        }
                        placeholder="e.g. Customs CHA filing, Local transport..."
                        className={`${cellFieldClass} font-semibold`}
                        required
                      />
                    </td>
                    <td className="px-4 py-2 whitespace-nowrap">
                      <select
                        value={item.currency}
                        onChange={(e) =>
                          handleItemChange(index, "currency", e.target.value)
                        }
                        className={`${cellFieldClass} font-semibold`}
                      >
                        <option value="INR">INR</option>
                        <option value="USD">USD</option>
                        <option value="EUR">EUR</option>
                        <option value="SGD">SGD</option>
                      </select>
                    </td>
                    <td className="px-4 py-2 whitespace-nowrap">
                      <input
                        type="number"
                        min="0"
                        step="any"
                        value={item.exchangeRate}
                        disabled={item.currency === "INR"}
                        onChange={(e) =>
                          handleItemChange(
                            index,
                            "exchangeRate",
                            e.target.value,
                          )
                        }
                        className={`${cellFieldClass} font-semibold`}
                        required
                      />
                    </td>
                    <td className="px-4 py-2 whitespace-nowrap">
                      <input
                        type="number"
                        min="1"
                        step="any"
                        value={item.qty}
                        onChange={(e) =>
                          handleItemChange(index, "qty", e.target.value)
                        }
                        className={`${cellFieldClass} font-semibold`}
                        required
                      />
                    </td>
                    <td className="px-4 py-2 whitespace-nowrap">
                      <input
                        type="number"
                        min="0"
                        step="any"
                        value={item.rate}
                        onChange={(e) =>
                          handleItemChange(index, "rate", e.target.value)
                        }
                        className={`${cellFieldClass} font-semibold`}
                        required
                      />
                    </td>
                    <td className="px-4 py-2 whitespace-nowrap">
                      <select
                        value={item.taxPercent}
                        onChange={(e) =>
                          handleItemChange(index, "taxPercent", e.target.value)
                        }
                        className={`${cellFieldClass} font-semibold`}
                      >
                        <option value="0">0% Exemption</option>
                        <option value="5">5% Service</option>
                        <option value="12">12% Service</option>
                        <option value="18">18% Standard GST</option>
                        <option value="28">28% High Slab</option>
                      </select>
                    </td>
                    <td className="px-4 py-2 whitespace-nowrap text-right font-bold text-slate-900 dark:text-slate-100 text-sm">
                      ₹
                      {itemAmount.toLocaleString("en-IN", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </td>
                    <td className="px-4 py-2 whitespace-nowrap text-center">
                      {/* eslint-disable-next-line no-restricted-syntax -- Stitch-driven rebuild, plain Tailwind control by design. */}
                      <button
                        type="button"
                        onClick={() => handleRemoveItem(index)}
                        className="p-1 text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 rounded hover:bg-rose-50 dark:hover:bg-rose-500/10 cursor-pointer"
                        title="Delete Row"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* ─── REAL-TIME FINANCIAL TOTALS ─── */}
      <div className="flex flex-col md:flex-row md:justify-between items-start gap-6 pt-4 border-t border-slate-100 dark:border-slate-800">
        {/* Left side: Notes & Discount */}
        <div className="w-full md:w-1/2 space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
              Customer Notes
            </label>
            <textarea
              name="manualNotes"
              defaultValue={
                initialData?.manualNotes || "Thanks for your business."
              }
              placeholder="Type any manual notes here..."
              rows={3}
              className={fieldClass}
            />
          </div>

          <div className="w-64 space-y-1.5">
            <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
              Applied Flat Discount (INR)
            </label>
            <div className="relative">
              <div className="absolute left-3 top-1.5 text-slate-500 dark:text-slate-400 font-bold text-sm">
                ₹
              </div>
              <input
                type="number"
                min="0"
                value={discount}
                onChange={(e) =>
                  setDiscount(Math.max(0, parseFloat(e.target.value) || 0))
                }
                placeholder="e.g. 500"
                className={`${fieldClass} pl-8`}
              />
            </div>
          </div>
        </div>

        {/* Right side: Totals Summary */}
        <div className="w-full md:w-80 bg-slate-50 dark:bg-slate-800/40 p-4 rounded-xl border border-slate-200/90 dark:border-slate-800 space-y-2.5 text-slate-500 dark:text-slate-400">
          <div className="flex justify-between text-xs font-semibold">
            <span>Subtotal</span>
            <span>
              ₹
              {totals.subtotal.toLocaleString("en-IN", {
                minimumFractionDigits: 2,
              })}
            </span>
          </div>
          <div className="flex justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>Estimated GST Tax</span>
            <span>
              + ₹
              {totals.tax.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
            </span>
          </div>
          <div className="flex justify-between text-xs font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800 pb-2">
            <span>Discount</span>
            <span>
              - ₹
              {discount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
            </span>
          </div>
          <div className="flex justify-between text-base font-black text-slate-900 dark:text-slate-100 pt-1">
            <span>Grand Total</span>
            <span className="text-indigo-600 dark:text-indigo-400">
              ₹
              {totals.total.toLocaleString("en-IN", {
                minimumFractionDigits: 2,
              })}
            </span>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex justify-end gap-3.5 pt-4">
        {/* eslint-disable-next-line no-restricted-syntax -- Stitch-driven rebuild, plain Tailwind control by design. */}
        <button
          type="button"
          onClick={() => router.back()}
          className="px-5 py-2 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-semibold cursor-pointer transition-all active:scale-[0.99]"
        >
          Cancel
        </button>
        {/* eslint-disable-next-line no-restricted-syntax -- Stitch-driven rebuild, plain Tailwind control by design. */}
        <button
          type="submit"
          disabled={isSubmitting}
          className="flex items-center gap-2 px-6 py-2 bg-gradient-to-r from-indigo-600 via-indigo-700 to-indigo-600 hover:from-indigo-700 hover:to-indigo-800 text-white rounded-xl text-sm font-bold shadow-lg shadow-indigo-600/25 transition-all active:scale-[0.99] disabled:opacity-60 cursor-pointer"
        >
          <Save className="size-4.5" />
          <span>
            {isSubmitting
              ? "Generating Sheet..."
              : isEdit
                ? "Update Document"
                : "Save Document"}
          </span>
        </button>
      </div>

      {/* Autocomplete Datalist — combines Products catalog + Items master */}
      <datalist id="products-datalist">
        {products.map((p) => (
          <option key={`prod-${p.id}`} value={p.name} />
        ))}
        {MOCK_ITEMS.filter(
          (mi) =>
            !products.some(
              (p) => p.name.toLowerCase() === mi.name.toLowerCase(),
            ),
        ).map((mi) => (
          <option key={`item-${mi.id}`} value={mi.name} />
        ))}
        <option value="__ADD_NEW__">+ Add New Item...</option>
      </datalist>
    </form>
  );
}
