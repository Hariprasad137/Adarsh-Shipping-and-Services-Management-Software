"use client";

import { FileCheck2, Loader2, Plus, Search, Send, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  type ButtonHTMLAttributes,
  type FormEvent,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
  useEffect,
  useMemo,
  useState,
} from "react";
import { toast } from "@/modules/notifications/client";
import {
  convertQuotationToInvoiceAction,
  createCustomerNoteAction,
  createQuotationAction,
  submitCustomerNoteAction,
  updateQuotationAction,
} from "@/modules/accounting/actions";
import { cn } from "@/lib/utils";
import {
  WorkspaceDialogLayer,
  type WorkspaceDialogSize,
} from "@/components/layout/workspace-dialog";
import { AccountingNoteReasonSelect, AccountingOptionalInvoiceLink } from "@/components/monolith";
import { fetchAccountingItems } from "@/lib/items/accounting-item-client";
import type { ItemListItem } from "@/lib/items/types";
import { ListPagination, paginate } from "@/components/data-display/list-pagination";
import { QuotationDetailClient } from "./[id]/quotation-detail-client";

const cardClass =
  "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs";
const fieldClass =
  "w-full rounded-lg border border-slate-200/90 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 disabled:opacity-60 disabled:cursor-not-allowed";

function AccountingSection({
  actions,
  children,
  className,
  description,
  eyebrow,
  title,
}: {
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  description?: ReactNode;
  eyebrow?: string;
  title?: ReactNode;
}) {
  return (
    <section className={cn(cardClass, "p-5 space-y-4", className)}>
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          {eyebrow ? (
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-(--frappe-primary)">
              {eyebrow}
            </p>
          ) : null}
          {title ? (
            <div className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {title}
            </div>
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

function AccountingField({
  children,
  className,
  label,
  required,
}: {
  children: ReactNode;
  className?: string;
  label?: ReactNode;
  required?: boolean;
}) {
  return (
    <div className={cn("space-y-1", className)}>
      {label ? (
        <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
          {label}
          {required ? <span aria-hidden="true"> *</span> : null}
        </label>
      ) : null}
      {children}
    </div>
  );
}

function AccountingInput({
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(fieldClass, className)} {...props} />;
}

function AccountingTextarea({
  className,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(fieldClass, className)} {...props} />;
}

function AccountingSelect({
  children,
  className,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cn(fieldClass, className)} {...props}>
      {children}
    </select>
  );
}

function AccountingAction({
  className,
  variant = "secondary",
  size = "default",
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "destructive";
  size?: "default" | "compact";
}) {
  const tone =
    variant === "primary"
      ? "bg-(--frappe-primary) text-white hover:bg-(--frappe-primary-hover)"
      : variant === "destructive"
        ? "bg-red-600 text-white hover:bg-red-700"
        : "border border-slate-200/90 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800";
  return (
    <button
      type={type}
      className={cn(
        "inline-flex items-center justify-center gap-1.5 rounded-lg font-medium whitespace-nowrap disabled:opacity-60 disabled:cursor-not-allowed",
        size === "compact" ? "p-1.5" : "px-3 py-1.5 text-xs",
        tone,
        className,
      )}
      {...props}
    />
  );
}

function AccountingTable({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200/90 dark:border-slate-800">
      <table
        className={cn(
          "w-full min-w-[780px] border-collapse text-sm",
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

function AccountingEmptyTableRow({
  children,
  colSpan,
}: {
  children: ReactNode;
  colSpan: number;
}) {
  return (
    <tr>
      <td colSpan={colSpan} className="!border-t-0">
        <div className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
          {children}
        </div>
      </td>
    </tr>
  );
}

function AccountingDraftEditLink({
  children,
  className,
  href,
}: {
  children: ReactNode;
  className?: string;
  href: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center rounded-lg border border-slate-200/90 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800",
        className,
      )}
    >
      <span className="whitespace-nowrap">{children}</span>
    </Link>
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

function AccountingStatus({ status }: { status: string | null | undefined }) {
  const normalized = (status ?? "UNKNOWN").toUpperCase();
  const tone =
    normalized.includes("PAID") ||
    normalized.includes("POSTED") ||
    normalized.includes("ACCEPTED") ||
    normalized.includes("CONVERTED") ||
    normalized.includes("APPROVED")
      ? "success"
      : normalized.includes("CANCEL") ||
          normalized.includes("REJECT") ||
          normalized.includes("EXPIRED")
        ? "danger"
        : normalized.includes("DRAFT") || normalized.includes("PENDING")
          ? "warning"
          : "neutral";
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
        badgeTones[tone],
      )}
    >
      {normalized.replaceAll("_", " ")}
    </span>
  );
}

function AccountingDialog({
  children,
  description,
  footer,
  onClose,
  open,
  size,
  title,
}: {
  children: ReactNode;
  description?: ReactNode;
  footer?: ReactNode;
  onClose: () => void;
  open: boolean;
  size?: WorkspaceDialogSize;
  title: ReactNode;
}) {
  return (
    <WorkspaceDialogLayer open={open} onClose={onClose} size={size}>
      <div className="flex max-h-[85vh] flex-col">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200/90 dark:border-slate-800 px-6 py-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              {title}
            </h2>
            {description ? (
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                {description}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded-lg p-1.5 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X aria-hidden="true" size={18} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
        {footer ? (
          <div className="flex items-center justify-end gap-2 border-t border-slate-200/90 dark:border-slate-800 px-6 py-4">
            {footer}
          </div>
        ) : null}
      </div>
    </WorkspaceDialogLayer>
  );
}

function AccountingMetrics({ children }: { children: ReactNode }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
      {children}
    </div>
  );
}

function AccountingMetric({
  label,
  value,
  detail,
}: {
  label: ReactNode;
  value: ReactNode;
  detail?: ReactNode;
}) {
  return (
    <div className={cn(cardClass, "p-4 space-y-1")}>
      <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</p>
      <p className="text-lg font-semibold text-slate-900 dark:text-slate-100">{value}</p>
      {detail ? (
        <p className="text-xs text-slate-500 dark:text-slate-400">{detail}</p>
      ) : null}
    </div>
  );
}

function AccountingToolbar({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-end justify-between gap-3",
        className,
      )}
    >
      {children}
    </div>
  );
}

interface Quotation {
  id: string;
  quotationNumber: string;
  customerName: string;
  postingDate: Date;
  validUntil: Date;
  rowVersion: number;
  taxableAmount: number;
  taxAmount: number;
  grandTotal: number;
  status: string;
  sendStatus?: string | null;
  remarks: string | null;
}

interface CustomerNote {
  id: string;
  noteNumber: string;
  noteType: string;
  customerName: string;
  postingDate: Date;
  taxableAmount: number;
  taxAmount: number;
  grandTotal: number;
  status: string;
  reason: string | null;
}

interface Customer {
  id: string;
  name: string;
  gstin: string | null;
  billingAddress: string | null;
}

interface Invoice {
  id: string;
  invoiceNumber: string;
  grandTotal: number;
  postingDate: Date;
}

type PaymentTerm = {
  id: string;
  name: string;
  dueDays: number;
};

type FormItem = { itemName: string; qty: number; rate: number; taxRate: number };
type EditableQuotationDraft = {
  id: string;
  customerId: string;
  validUntil: string;
  terms: string;
  remarks: string;
  rowVersion: number;
  items: FormItem[];
};
const emptyItem = (): FormItem => ({ itemName: "", qty: 1, rate: 0, taxRate: 0 });
const money = (value: number) => `₹${value.toLocaleString("en-IN", { minimumFractionDigits: 2 })}`;
const DEFAULT_PAYMENT_TERMS: PaymentTerm[] = [
  { id: "due-on-receipt", name: "Due on Receipt", dueDays: 0 },
  { id: "net-15", name: "Net 15", dueDays: 15 },
  { id: "net-30", name: "Net 30", dueDays: 30 },
];
const defaultQuotationValidity = (() => {
  const date = new Date();
  date.setDate(date.getDate() + 30);
  return date.toISOString().slice(0, 10);
})();

function formatDateLabel(value: Date | string) {
  return new Date(value).toLocaleDateString("en-IN");
}

function LineEditor({
  catalogueItems,
  items,
  onChange,
}: {
  catalogueItems: ItemListItem[];
  items: FormItem[];
  onChange: (items: FormItem[]) => void;
}) {
  function update(index: number, field: keyof FormItem, value: string) {
    onChange(items.map((item, itemIndex) => {
      if (itemIndex !== index) return item;
      const next = {
        ...item,
        [field]: field === "itemName" ? value : Number(value),
      };
      if (field === "itemName") {
        const matchedItem = catalogueItems.find(
          (candidate) => candidate.name.toLowerCase() === value.trim().toLowerCase(),
        );
        if (matchedItem) {
          next.rate = matchedItem.rate;
          next.taxRate =
            matchedItem.taxPreference === "Taxable"
              ? Number(matchedItem.taxRate || 18)
              : 0;
        }
      }
      return next;
    }));
  }
  return (
    <AccountingSection
      eyebrow="Lines"
      title="Services and charges"
      actions={<AccountingAction type="button" variant="secondary" onClick={() => onChange([...items, emptyItem()])}><Plus aria-hidden="true" /> Add line</AccountingAction>}
    >
      <AccountingTable>
        <thead><tr><th>Description</th><th>Quantity</th><th>Rate</th><th>GST rate</th><th>Total</th><th>Action</th></tr></thead>
        <tbody>{items.map((item, index) => (
          <tr key={index}>
            <td><AccountingInput aria-label={`Description ${index + 1}`} required list={catalogueItems.length ? "accounting-quotation-items" : undefined} value={item.itemName} onChange={(event) => update(index, "itemName", event.target.value)} /></td>
            <td><AccountingInput aria-label={`Quantity ${index + 1}`} type="number" min="0.0001" step="any" required value={item.qty} onChange={(event) => update(index, "qty", event.target.value)} /></td>
            <td><AccountingInput aria-label={`Rate ${index + 1}`} type="number" min="0" step="0.01" required value={item.rate} onChange={(event) => update(index, "rate", event.target.value)} /></td>
            <td><AccountingSelect aria-label={`GST ${index + 1}`} value={item.taxRate} onChange={(event) => update(index, "taxRate", event.target.value)}><option value="0">0%</option><option value="5">5%</option><option value="12">12%</option><option value="18">18%</option><option value="28">28%</option></AccountingSelect></td>
            <td className="font-mono tabular-nums text-right">{money(item.qty * item.rate * (1 + item.taxRate / 100))}</td>
            <td><AccountingAction type="button" variant="destructive" size="compact" aria-label={`Remove line ${index + 1}`} onClick={() => items.length === 1 ? toast.warning("At least one line is required") : onChange(items.filter((_, itemIndex) => itemIndex !== index))}><Trash2 aria-hidden="true" /></AccountingAction></td>
          </tr>
        ))}</tbody>
      </AccountingTable>
      {catalogueItems.length ? (
        <datalist id="accounting-quotation-items">
          {catalogueItems.map((item) => (
            <option key={item.id} value={item.name}>
              {item.taxPreference === "Taxable"
                ? `${item.name} · GST ${item.taxRate || 18}%`
                : `${item.name} · non-taxable`}
            </option>
          ))}
        </datalist>
      ) : null}
    </AccountingSection>
  );
}

export function QuotationsClient({
  initialQuotations,
  initialNotes,
  customers,
  invoices,
  initialEditDraft,
  paymentTerms,
  activeTab,
  selectedQuotationId,
  selectedQuotation,
  quotationCaps,
}: {
  initialQuotations: Quotation[];
  initialNotes: CustomerNote[];
  customers: Customer[];
  invoices: Invoice[];
  initialEditDraft: EditableQuotationDraft | null;
  paymentTerms: PaymentTerm[];
  activeTab: "quotations" | "notes";
  selectedQuotationId: string | null;
  selectedQuotation: Record<string, unknown> | null;
  quotationCaps: {
    canEdit: boolean;
    canSubmit: boolean;
    canApprove: boolean;
    canSend: boolean;
    canDecide: boolean;
    canCancel: boolean;
    canConvert: boolean;
    canConvertToSalesOrder: boolean;
    canCreate: boolean;
  };
}) {
  const router = useRouter();
  const availablePaymentTerms = paymentTerms.length
    ? paymentTerms
    : DEFAULT_PAYMENT_TERMS;
  const [quotations, setQuotations] = useState(initialQuotations);
  const [notes, setNotes] = useState(initialNotes);
  const [quotationOpen, setQuotationOpen] = useState(Boolean(initialEditDraft));
  const [noteOpen, setNoteOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [quotationCustomer, setQuotationCustomer] = useState(
    initialEditDraft?.customerId ?? "",
  );
  const [quotationTerms, setQuotationTerms] = useState(
    initialEditDraft?.terms || availablePaymentTerms[0]?.name || "Due on Receipt",
  );
  const [validUntil, setValidUntil] = useState(
    initialEditDraft?.validUntil ?? defaultQuotationValidity,
  );
  const [quotationRemarks, setQuotationRemarks] = useState(
    initialEditDraft?.remarks ?? "",
  );
  const [quotationItems, setQuotationItems] = useState<FormItem[]>(
    initialEditDraft?.items.length ? initialEditDraft.items : [emptyItem()],
  );
  const [catalogueItems, setCatalogueItems] = useState<ItemListItem[]>([]);
  const [noteType, setNoteType] = useState<"CREDIT" | "DEBIT">("CREDIT");
  const [noteCustomer, setNoteCustomer] = useState("");
  const [noteInvoice, setNoteInvoice] = useState("");
  const [noteReason, setNoteReason] = useState("");
  const [noteRemarks, setNoteRemarks] = useState("");
  const [noteItems, setNoteItems] = useState<FormItem[]>([emptyItem()]);
  const [editingQuotationId, setEditingQuotationId] = useState<string | null>(
    initialEditDraft?.id ?? null,
  );
  const [quotationPage, setQuotationPage] = useState(1);
  const [quotationRowsPerPage, setQuotationRowsPerPage] = useState(25);
  const [notePage, setNotePage] = useState(1);
  const [noteRowsPerPage, setNoteRowsPerPage] = useState(25);

  useEffect(() => {
    void fetchAccountingItems({ activeOnly: true, limit: 500 })
      .then((items) => setCatalogueItems(items))
      .catch(() => setCatalogueItems([]));
  }, []);

  function resetQuotationDraftForm() {
    setEditingQuotationId(null);
    setQuotationCustomer("");
    setQuotationTerms(availablePaymentTerms[0]?.name || "Due on Receipt");
    setValidUntil(defaultQuotationValidity);
    setQuotationRemarks("");
    setQuotationItems([emptyItem()]);
  }

  function closeQuotationDialog() {
    if (busy) return;
    setQuotationOpen(false);
    resetQuotationDraftForm();
    if (initialEditDraft) {
      router.push("/accounting/quotations");
      router.refresh();
    }
  }

  async function createQuotation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!quotationCustomer) return toast.error("Select a customer");
    if (quotationItems.some((item) => !item.itemName.trim() || item.qty <= 0 || item.rate < 0)) return toast.error("Complete every quotation line");
    setBusy(true);
    try {
      const payload = {
        customerId: quotationCustomer,
        validUntil,
        terms: quotationTerms || null,
        remarks: quotationRemarks,
        items: quotationItems,
      };
      const result = editingQuotationId
        ? await updateQuotationAction(editingQuotationId, payload)
        : await createQuotationAction(payload);
      if (!result.ok) {
        return toast.error(
          result.error ||
            (editingQuotationId
              ? "Quotation draft could not be updated"
              : "Quotation could not be created"),
        );
      }
      const selectedCustomer =
        customers.find((customer) => customer.id === quotationCustomer) || null;
      const nextRow = {
        id: result.data.id,
        quotationNumber: result.data.quotationNumber,
        customerName: selectedCustomer?.name || "Unknown Customer",
        postingDate: result.data.postingDate,
        validUntil: result.data.validUntil,
        rowVersion: Number(result.data.rowVersion ?? 1),
        taxableAmount: Number(result.data.subTotal ?? 0),
        taxAmount: Number(result.data.taxAmount ?? 0),
        grandTotal: Number(result.data.grandTotal ?? 0),
        status: result.data.status,
        sendStatus: result.data.sendStatus ?? null,
        remarks: result.data.remarks ?? null,
      };
      setQuotations((current) =>
        editingQuotationId
          ? current.map((record) =>
              record.id === editingQuotationId ? nextRow : record,
            )
          : [nextRow, ...current],
      );
      resetQuotationDraftForm();
      setQuotationOpen(false);
      if (initialEditDraft) {
        router.push("/accounting/quotations");
        router.refresh();
      }
      toast.success(editingQuotationId ? "Quotation draft updated" : "Quotation prepared");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : editingQuotationId
            ? "Quotation draft could not be updated"
            : "Quotation could not be created",
      );
    } finally {
      setBusy(false);
    }
  }

  async function createNote(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!noteCustomer) return toast.error("Select a customer");
    if (noteItems.some((item) => !item.itemName.trim() || item.qty <= 0 || item.rate < 0)) return toast.error("Complete every adjustment line");
    setBusy(true);
    try {
      const result = await createCustomerNoteAction({
        noteType,
        customerId: noteCustomer,
        originalInvoiceId: noteInvoice || undefined,
        reason: noteReason,
        remarks: noteRemarks,
        items: noteItems,
      });
      if (!result.ok) return toast.error(result.error || "Adjustment note could not be created");
      setNotes((current) => [result.data, ...current]);
      setNoteCustomer("");
      setNoteInvoice("");
      setNoteReason("");
      setNoteRemarks("");
      setNoteItems([emptyItem()]);
      setNoteOpen(false);
      toast.success(`${noteType === "CREDIT" ? "Credit" : "Debit"} note saved as draft`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Adjustment note could not be created");
    } finally {
      setBusy(false);
    }
  }

  async function convert(id: string) {
    if (!window.confirm("Convert this quotation into a sales invoice?")) return;
    const result = await convertQuotationToInvoiceAction(id);
    if (!result.ok) return toast.error(result.error || "Quotation could not be converted");
    setQuotations((current) => current.map((record) => record.id === id ? { ...record, status: "CONVERTED" } : record));
    toast.success("Sales invoice created from quotation");
  }

  async function submitNote(id: string) {
    if (!window.confirm("Submit this note and post its general-ledger entries?")) return;
    const result = await submitCustomerNoteAction(id);
    if (!result.ok) return toast.error(result.error || "Adjustment note could not be submitted");
    setNotes((current) => current.map((record) => record.id === id ? { ...record, status: "SUBMITTED" } : record));
    toast.success("Adjustment note posted");
  }

  const openQuotationValue = quotations.filter((record) => record.status !== "CONVERTED").reduce((sum, record) => sum + record.grandTotal, 0);
  const draftNotes = notes.filter((record) => record.status === "DRAFT").length;
  const filteredQuotations = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();
    return quotations.filter((record) => {
      const matchesSearch =
        !normalizedSearch ||
        record.quotationNumber.toLowerCase().includes(normalizedSearch) ||
        record.customerName.toLowerCase().includes(normalizedSearch) ||
        (record.remarks || "").toLowerCase().includes(normalizedSearch);
      const matchesStatus =
        statusFilter === "ALL" || record.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [quotations, searchTerm, statusFilter]);
  const quotationStatusOptions = Array.from(
    new Set(quotations.map((record) => record.status)),
  );
  const selectedQuotationSummary =
    quotations.find((record) => record.id === selectedQuotationId) || null;
  const {
    totalPages: quotationTotalPages,
    currentPage: quotationCurrentPage,
    paginated: paginatedQuotations,
  } = paginate(filteredQuotations, quotationPage, quotationRowsPerPage);
  const {
    totalPages: noteTotalPages,
    currentPage: noteCurrentPage,
    paginated: paginatedNotes,
  } = paginate(notes, notePage, noteRowsPerPage);

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-4">
        <p className="text-sm text-slate-500 dark:text-slate-400 max-w-2xl">
          Manage quotations in a cleaner register-first workspace, while keeping note creation, approval, dispatch, and conversion connected to the live accounting flow.
        </p>
        <AccountingAction
          type="button"
          variant="primary"
          onClick={() => {
            if (activeTab === "quotations") {
              resetQuotationDraftForm();
              setQuotationOpen(true);
              return;
            }
            setNoteOpen(true);
          }}
        >
          <Plus aria-hidden="true" size={14} /> {activeTab === "quotations" ? "New quotation" : "New note"}
        </AccountingAction>
      </div>
      <AccountingMetrics>
        <AccountingMetric label="Quotations" value={quotations.length} detail="Prepared customer offers" />
        <AccountingMetric label="Open value" value={money(openQuotationValue)} detail="Not yet converted" />
        <AccountingMetric label="Customer notes" value={notes.length} detail="Credit and debit notes" />
        <AccountingMetric label="Draft notes" value={draftNotes} detail="Awaiting ledger posting" />
      </AccountingMetrics>
      <AccountingToolbar>
        <div className="flex gap-2">
          <Link
            className={cn(
              "inline-flex items-center rounded-lg px-3.5 py-2 text-sm font-medium",
              activeTab === "quotations"
                ? "bg-(--frappe-primary) text-white shadow-sm"
                : "border border-slate-200/90 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800",
            )}
            href={selectedQuotationId ? `/accounting/quotations?quote=${selectedQuotationId}` : "/accounting/quotations"}
          >
            Quotations ({quotations.length})
          </Link>
          <Link
            className={cn(
              "inline-flex items-center rounded-lg px-3.5 py-2 text-sm font-medium",
              activeTab === "notes"
                ? "bg-(--frappe-primary) text-white shadow-sm"
                : "border border-slate-200/90 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800",
            )}
            href="/accounting/quotations?tab=notes"
          >
            Credit / debit notes ({notes.length})
          </Link>
        </div>
        {activeTab === "quotations" ? (
          <div className="flex flex-wrap items-end gap-3">
            <AccountingField label="Search quotations">
              <div className="relative">
                <Search aria-hidden="true" size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <AccountingInput
                  aria-label="Search quotations"
                  placeholder="Search by quote, customer, or remarks"
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                  className="pl-8"
                />
              </div>
            </AccountingField>
            <AccountingField label="Status">
              <AccountingSelect
                aria-label="Filter quotations by status"
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
              >
                <option value="ALL">All statuses</option>
                {quotationStatusOptions.map((status) => (
                  <option key={status} value={status}>
                    {status.replaceAll("_", " ")}
                  </option>
                ))}
              </AccountingSelect>
            </AccountingField>
          </div>
        ) : null}
      </AccountingToolbar>
      {activeTab === "quotations" ? (
        <section className="grid grid-cols-1 lg:grid-cols-[360px_minmax(0,1fr)] gap-4 items-start" aria-label="Quotation workspace">
          <AccountingSection
            eyebrow="Register"
            title="All quotations"
            description={`${filteredQuotations.length} quotation${filteredQuotations.length === 1 ? "" : "s"} visible in the current filter.`}
          >
            <div className="space-y-2" role="list">
              {filteredQuotations.length ? paginatedQuotations.map((record) => {
                const isSelected = record.id === selectedQuotationId;
                return (
                  <Link
                    key={record.id}
                    className={cn(
                      "block rounded-xl border px-3.5 py-3 space-y-1.5 transition-colors",
                      isSelected
                        ? "border-(--frappe-primary) bg-(--frappe-primary-soft)"
                        : "border-slate-200/90 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50",
                    )}
                    href={`/accounting/quotations?quote=${record.id}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{record.customerName}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{record.quotationNumber}</p>
                      </div>
                      <span className="font-mono tabular-nums text-right text-sm font-medium text-slate-900 dark:text-slate-100">{money(record.grandTotal)}</span>
                    </div>
                    <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                      <span>{formatDateLabel(record.postingDate)}</span>
                      <span>Valid until {formatDateLabel(record.validUntil)}</span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <AccountingStatus status={record.status} />
                      <span className="text-xs text-slate-500 dark:text-slate-400 truncate">{record.remarks || record.sendStatus || "Ready for next action"}</span>
                    </div>
                  </Link>
                );
              }) : (
                <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 px-4 py-8 text-center space-y-1">
                  <p className="text-sm font-medium text-slate-700 dark:text-slate-300">No quotations match the current filters.</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Try a different status or search term, or create a new quotation.</p>
                </div>
              )}
            </div>
            {filteredQuotations.length ? (
              <ListPagination
                page={quotationCurrentPage}
                totalPages={quotationTotalPages}
                totalItems={filteredQuotations.length}
                rowsPerPage={quotationRowsPerPage}
                onPageChange={setQuotationPage}
                onRowsPerPageChange={(value) => {
                  setQuotationRowsPerPage(value);
                  setQuotationPage(1);
                }}
                itemLabel="quotations"
              />
            ) : null}
          </AccountingSection>

          <div className="space-y-4 min-w-0">
            {selectedQuotation && selectedQuotationSummary ? (
              <>
                <AccountingSection
                  eyebrow="Selected quotation"
                  title={
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="font-semibold text-slate-900 dark:text-slate-100">{selectedQuotationSummary.quotationNumber}</p>
                        <p className="text-sm font-normal text-slate-500 dark:text-slate-400">{selectedQuotationSummary.customerName}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-slate-500 dark:text-slate-400">Total</p>
                        <p className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">{money(selectedQuotationSummary.grandTotal)}</p>
                      </div>
                    </div>
                  }
                  description="Important commercial controls stay in view, and every action still uses the existing accounting workflow."
                  actions={
                    <div className="flex flex-wrap items-center gap-2">
                      <AccountingStatus status={selectedQuotationSummary.status} />
                      {selectedQuotationSummary.sendStatus ? (
                        <AccountingStatus status={selectedQuotationSummary.sendStatus} />
                      ) : null}
                      <Link
                        className="inline-flex items-center rounded-lg border border-slate-200/90 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                        href={`/accounting/quotations/${selectedQuotationSummary.id}`}
                      >
                        Full page
                      </Link>
                      {selectedQuotationSummary.status === "DRAFT" ? (
                        <AccountingDraftEditLink
                          href={`/accounting/quotations?edit=${selectedQuotationSummary.id}&quote=${selectedQuotationSummary.id}`}
                        >
                          Edit draft
                        </AccountingDraftEditLink>
                      ) : null}
                      {["ACCEPTED", "PARTIALLY_CONVERTED"].includes(selectedQuotationSummary.status) ? (
                        <AccountingAction
                          type="button"
                          size="compact"
                          onClick={() => void convert(selectedQuotationSummary.id)}
                        >
                          <FileCheck2 aria-hidden="true" /> Quick convert
                        </AccountingAction>
                      ) : null}
                    </div>
                  }
                >
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">Posting date</p>
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{formatDateLabel(selectedQuotationSummary.postingDate)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">Valid until</p>
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{formatDateLabel(selectedQuotationSummary.validUntil)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">Taxable value</p>
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{money(selectedQuotationSummary.taxableAmount)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">GST</p>
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{money(selectedQuotationSummary.taxAmount)}</p>
                    </div>
                  </div>
                </AccountingSection>
                <QuotationDetailClient
                  caps={quotationCaps}
                  quotation={selectedQuotation}
                  embedded
                  workspaceHrefBase="/accounting/quotations"
                />
              </>
            ) : (
              <AccountingSection
                eyebrow="Quotation detail"
                title="Select a quotation"
                description="Choose a quotation from the register to review totals, approval status, dispatch, and conversion options."
              >
                <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 px-4 py-8 text-center space-y-1">
                  <p className="text-sm font-medium text-slate-700 dark:text-slate-300">No quotation is currently selected.</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Pick one from the list on the left to open its commercial detail view.</p>
                </div>
              </AccountingSection>
            )}
          </div>
        </section>
      ) : (
        <AccountingSection eyebrow="Customer adjustments" title="Credit and debit notes" description="Review commercial adjustments and control when they post to the ledger.">
          <AccountingTable>
            <thead><tr><th>Note</th><th>Type</th><th>Customer</th><th>Posting date</th><th>Taxable</th><th>GST</th><th>Total</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>{notes.length ? paginatedNotes.map((record) => (
              <tr key={record.id}>
                <td><strong>{record.noteNumber}</strong><span className="block text-xs text-slate-500 dark:text-slate-400">{record.reason || "No reason recorded"}</span></td>
                <td>{record.noteType}</td>
                <td>{record.customerName}</td>
                <td>{new Date(record.postingDate).toLocaleDateString("en-IN")}</td>
                <td className="font-mono tabular-nums text-right">{money(record.taxableAmount)}</td>
                <td className="font-mono tabular-nums text-right">{money(record.taxAmount)}</td>
                <td className="font-mono tabular-nums text-right">{money(record.grandTotal)}</td>
                <td><AccountingStatus status={record.status} /></td>
                <td>{record.status === "DRAFT" ? <AccountingAction type="button" size="compact" onClick={() => void submitNote(record.id)}><Send aria-hidden="true" /> Submit</AccountingAction> : "—"}</td>
              </tr>
            )) : <AccountingEmptyTableRow colSpan={9}>No customer adjustment notes have been created.</AccountingEmptyTableRow>}</tbody>
          </AccountingTable>
          {notes.length ? (
            <ListPagination
              page={noteCurrentPage}
              totalPages={noteTotalPages}
              totalItems={notes.length}
              rowsPerPage={noteRowsPerPage}
              onPageChange={setNotePage}
              onRowsPerPageChange={(value) => {
                setNoteRowsPerPage(value);
                setNotePage(1);
              }}
              itemLabel="notes"
            />
          ) : null}
        </AccountingSection>
      )}

      <AccountingDialog
        open={quotationOpen}
        onClose={closeQuotationDialog}
        title={editingQuotationId ? "Edit quotation draft" : "Prepare quotation"}
        description={
          editingQuotationId
            ? "Update the current draft without leaving the quotations workspace."
            : "Create a priced customer offer with a controlled validity date."
        }
        size="wide"
        footer={<><AccountingAction type="button" variant="secondary" disabled={busy} onClick={closeQuotationDialog}>Cancel</AccountingAction><AccountingAction type="submit" form="accounting-quotation-form" disabled={busy}>{busy ? <Loader2 className="animate-spin" aria-hidden="true" /> : null} {editingQuotationId ? "Save draft changes" : "Prepare quotation"}</AccountingAction></>}
      >
        <form id="accounting-quotation-form" className="space-y-4" onSubmit={createQuotation}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <AccountingField label="Customer" required><AccountingSelect required value={quotationCustomer} onChange={(event) => setQuotationCustomer(event.target.value)}><option value="">Select customer</option>{customers.map((customer) => <option key={customer.id} value={customer.id}>{customer.name}{customer.gstin ? ` · ${customer.gstin}` : ""}</option>)}</AccountingSelect></AccountingField>
            <AccountingField label="Valid until" required><AccountingInput type="date" required value={validUntil} onChange={(event) => setValidUntil(event.target.value)} /></AccountingField>
            <AccountingField label="Terms"><AccountingSelect value={quotationTerms} onChange={(event) => setQuotationTerms(event.target.value)}>{availablePaymentTerms.map((term) => <option key={term.id} value={term.name}>{term.name}</option>)}</AccountingSelect></AccountingField>
            <AccountingField label="Remarks" className="sm:col-span-2"><AccountingTextarea value={quotationRemarks} onChange={(event) => setQuotationRemarks(event.target.value)} /></AccountingField>
          </div>
          <LineEditor catalogueItems={catalogueItems} items={quotationItems} onChange={setQuotationItems} />
        </form>
      </AccountingDialog>

      <AccountingDialog
        open={noteOpen}
        onClose={() => !busy && setNoteOpen(false)}
        title="Create customer adjustment"
        description="Prepare a credit or debit note and optionally link it to an original invoice."
        size="wide"
        footer={<><AccountingAction type="button" variant="secondary" disabled={busy} onClick={() => setNoteOpen(false)}>Cancel</AccountingAction><AccountingAction type="submit" form="accounting-note-form" disabled={busy}>{busy ? <Loader2 className="animate-spin" aria-hidden="true" /> : null} Save draft note</AccountingAction></>}
      >
        <form id="accounting-note-form" className="space-y-4" onSubmit={createNote}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <AccountingField label="Note type" required>
              <AccountingSelect
                value={noteType}
                onChange={(event) => {
                  setNoteType(event.target.value as "CREDIT" | "DEBIT");
                  setNoteReason("");
                }}
              >
                <option value="CREDIT">Credit note</option>
                <option value="DEBIT">Debit note</option>
              </AccountingSelect>
            </AccountingField>
            <AccountingField label="Customer" required><AccountingSelect required value={noteCustomer} onChange={(event) => setNoteCustomer(event.target.value)}><option value="">Select customer</option>{customers.map((customer) => <option key={customer.id} value={customer.id}>{customer.name}</option>)}</AccountingSelect></AccountingField>
            <AccountingOptionalInvoiceLink
              value={noteInvoice}
              onChange={setNoteInvoice}
              options={invoices.map((invoice) => ({
                id: invoice.id,
                label: `${invoice.invoiceNumber} · ${money(invoice.grandTotal)}`,
              }))}
            />
            {noteType === "DEBIT" ? (
              <AccountingNoteReasonSelect
                kind="sales-debit"
                value={noteReason}
                onChange={setNoteReason}
              />
            ) : (
              <AccountingField label="Reason"><AccountingInput value={noteReason} onChange={(event) => setNoteReason(event.target.value)} /></AccountingField>
            )}
            <AccountingField label="Remarks" className="sm:col-span-2"><AccountingTextarea value={noteRemarks} onChange={(event) => setNoteRemarks(event.target.value)} /></AccountingField>
          </div>
          <LineEditor catalogueItems={catalogueItems} items={noteItems} onChange={setNoteItems} />
        </form>
      </AccountingDialog>
    </div>
  );
}
