"use client";

import { ChevronDown, Info, Loader2, Plus, Trash2, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
  useState,
} from "react";
import { toast } from "@/modules/notifications/client";
import { cn } from "@/lib/utils";
import {
  createJournalEntryAction,
  updateJournalEntryAction,
} from "@/modules/accounting/actions";
import {
  addDecimalStrings,
  compareDecimalStrings,
  formatAccountingMoney,
  normalizeDecimalString,
} from "@/modules/accounting/operational-helpers";

const cardClass =
  "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs";
const fieldClass =
  "w-full rounded-lg border border-slate-200/90 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 disabled:opacity-60 disabled:cursor-not-allowed";
const JOURNAL_LINE_COLS =
  "grid-cols-1 lg:grid-cols-[minmax(14rem,1.45fr)_minmax(14rem,1.45fr)_minmax(12rem,1fr)_minmax(8rem,0.65fr)_minmax(8rem,0.65fr)_minmax(8rem,auto)]";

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
  htmlFor,
  label,
  required,
}: {
  children: ReactNode;
  className?: string;
  htmlFor?: string;
  label?: ReactNode;
  required?: boolean;
}) {
  return (
    <div className={cn("space-y-1", className)}>
      {label ? (
        <label htmlFor={htmlFor} className="text-xs font-medium text-slate-600 dark:text-slate-400">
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
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "destructive";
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
        "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap disabled:opacity-60 disabled:cursor-not-allowed",
        tone,
        className,
      )}
      {...props}
    />
  );
}

function AccountingCheckbox({
  checked,
  label,
  onChange,
}: {
  checked: boolean;
  label: ReactNode;
  onChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
}) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <input
        type="checkbox"
        checked={checked}
        onChange={onChange}
        className="accent-(--frappe-primary)"
      />
      {label}
    </label>
  );
}

function AccountingAlert({
  children,
  variant = "info",
}: {
  children: ReactNode;
  variant?: "danger" | "info" | "success" | "warning";
}) {
  const tone: Record<string, string> = {
    danger:
      "border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-500/10 dark:text-red-400",
    info: "border-(--frappe-primary-soft-border) bg-(--frappe-primary-soft) text-(--frappe-primary-strong)",
    success:
      "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-500/10 dark:text-emerald-400",
    warning:
      "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/60 dark:bg-amber-500/10 dark:text-amber-400",
  };
  return (
    <div
      role="alert"
      className={cn("rounded-xl border px-4 py-3 text-sm", tone[variant] ?? tone.info)}
    >
      {children}
    </div>
  );
}

interface NewJVClientProps {
  accounts: Array<{
    id: string;
    accountCode: string;
    accountName: string;
    allowJournalContact: boolean;
  }>;
  branches: Array<{ id: string; name: string }>;
  contacts: Array<{
    id: string;
    label: string;
    type: "CUSTOMER" | "SUPPLIER" | "EMPLOYEE";
  }>;
  initialDraft?: {
    id: string;
    branchId: string;
    postingDate: string;
    remarks: string;
    lines: JournalLine[];
  } | null;
}

type JournalLine = {
  accountId: string;
  debit: string;
  credit: string;
  remarks: string;
  partyKey: string;
};

const emptyLine = (): JournalLine => ({
  accountId: "",
  debit: "",
  credit: "",
  remarks: "",
  partyKey: "",
});

export function NewJVClient({
  accounts,
  branches,
  contacts,
  initialDraft = null,
}: NewJVClientProps) {
  const router = useRouter();
  const [isSaving, setIsSaving] = useState(false);
  const [branchId, setBranchId] = useState(initialDraft?.branchId ?? "");
  const [postingDate, setPostingDate] = useState(
    initialDraft?.postingDate ?? new Date().toISOString().split("T")[0],
  );
  const [reverseJournalDate, setReverseJournalDate] = useState("");
  const [publishReverseOnlyOnDate, setPublishReverseOnlyOnDate] =
    useState(false);
  const [referenceNumber, setReferenceNumber] = useState("");
  const [remarks, setRemarks] = useState(initialDraft?.remarks ?? "");
  const [reportingMethod, setReportingMethod] = useState("ACCRUAL_AND_CASH");
  const [currencyCode, setCurrencyCode] = useState("INR");
  const [lines, setLines] = useState<JournalLine[]>(
    initialDraft?.lines?.length ? initialDraft.lines : [emptyLine(), emptyLine()],
  );

  function decimalOrZero(value: string) {
    try {
      return normalizeDecimalString(value || "0", { maxScale: 8 });
    } catch {
      return "0";
    }
  }

  const totalDebit = addDecimalStrings(
    ...lines.map((line) => decimalOrZero(line.debit)),
  );
  const totalCredit = addDecimalStrings(
    ...lines.map((line) => decimalOrZero(line.credit)),
  );
  const isBalanced =
    compareDecimalStrings(totalDebit, "0") > 0 &&
    compareDecimalStrings(totalDebit, totalCredit) === 0;
  const difference = Math.abs(
    Number(totalDebit || "0") - Number(totalCredit || "0"),
  ).toFixed(2);

  function accountById(accountId: string) {
    return accounts.find((account) => account.id === accountId) ?? null;
  }

  function lineAllowsContact(line: JournalLine) {
    return Boolean(accountById(line.accountId)?.allowJournalContact);
  }

  function lineRequiresContact(line: JournalLine) {
    return lineAllowsContact(line);
  }

  function updateLine(index: number, field: keyof JournalLine, value: string) {
    setLines((current) =>
      current.map((line, lineIndex) => {
        if (lineIndex !== index) return line;
        const next = { ...line, [field]: value };
        if (field === "debit" && value !== "" && value !== "0") next.credit = "";
        if (field === "credit" && value !== "" && value !== "0") next.debit = "";
        if (field === "accountId") {
          const selected = accounts.find((account) => account.id === value);
          if (!selected?.allowJournalContact) {
            next.partyKey = "";
          }
        }
        return next;
      }),
    );
  }

  function removeLine(index: number) {
    if (lines.length <= 2) {
      toast.error("At least two journal lines are required");
      return;
    }
    setLines((current) => current.filter((_, lineIndex) => lineIndex !== index));
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (lines.some((line) => !line.accountId)) {
      toast.error("Please select an account for every line");
      return;
    }
    if (
      lines.some(
        (line) => lineRequiresContact(line) && !line.partyKey,
      )
    ) {
      toast.error(
        "Contact is mandatory for every ledger line that has manual-journal contact enabled.",
      );
      return;
    }

    let normalizedLines: JournalLine[];
    try {
      normalizedLines = lines.map((line) => ({
        ...line,
        debit: normalizeDecimalString(line.debit || "0", { maxScale: 8 }),
        credit: normalizeDecimalString(line.credit || "0", { maxScale: 8 }),
      }));
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Enter valid journal amounts",
      );
      return;
    }

    if (!isBalanced) {
      toast.error("Debit and credit totals must match and be greater than zero");
      return;
    }

    const payload = {
      postingDate: new Date(postingDate),
      remarks: remarks || null,
      branchId: branchId || null,
      lines: normalizedLines.map((line) => {
        const [partyType, partyId] = line.partyKey
          ? line.partyKey.split("::")
          : [null, null];
        return {
          accountId: line.accountId,
          debit: line.debit || "0",
          credit: line.credit || "0",
          partyType,
          partyId,
          remarks: line.remarks || null,
        };
      }),
    };

    setIsSaving(true);
    try {
      const result = initialDraft
        ? await updateJournalEntryAction(initialDraft.id, payload)
        : await createJournalEntryAction(payload);
      if (result.ok) {
        toast.success(
          initialDraft
            ? "Journal draft updated"
            : "Journal draft saved for separate approval",
        );
        router.push(
          initialDraft
            ? `/accounting/journal-entries/${result.data.id}`
            : "/accounting/journal-entries",
        );
        router.refresh();
      } else {
        toast.error(result.error);
      }
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : initialDraft
            ? "Failed to update journal draft"
            : "Failed to create journal entry",
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form className="space-y-6" onSubmit={handleSubmit}>
      <AccountingSection
        eyebrow="Voucher setup"
        title={initialDraft ? "Edit journal draft" : "New journal"}
        description="Prepare the manual journal in the requested operational layout. Draft creation still persists the currently supported header and line fields only."
        actions={
          <button
            className="text-(--frappe-primary) hover:underline text-sm bg-transparent border-0 p-0 cursor-pointer"
            type="button"
            onClick={() =>
              toast.info("Journal templates are not connected to this draft flow yet")
            }
          >
            Choose Template
          </button>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <AccountingField label="Location" htmlFor="jv-branch">
            <AccountingSelect
              id="jv-branch"
              value={branchId}
              onChange={(event) => setBranchId(event.target.value)}
            >
              <option value="">Organisation-wide</option>
              {branches.map((branch) => (
                <option key={branch.id} value={branch.id}>
                  {branch.name}
                </option>
              ))}
            </AccountingSelect>
          </AccountingField>

          <AccountingField label="Date" htmlFor="jv-date" required>
            <AccountingInput
              type="date"
              id="jv-date"
              required
              value={postingDate}
              onChange={(event) => setPostingDate(event.target.value)}
            />
          </AccountingField>

          <AccountingField
            label="Reverse Journal Date"
            htmlFor="jv-reverse-date"
          >
            <AccountingInput
              type="date"
              id="jv-reverse-date"
              value={reverseJournalDate}
              onChange={(event) => setReverseJournalDate(event.target.value)}
            />
          </AccountingField>

          <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
            <AccountingCheckbox
              checked={publishReverseOnlyOnDate}
              onChange={(event) =>
                setPublishReverseOnlyOnDate(event.target.checked)
              }
              label="Publish reverse journal only on the reverse journal date"
            />
            <Info aria-hidden="true" size={14} />
          </div>

          <AccountingField label="Journal #" htmlFor="jv-number" required>
            <AccountingInput
              id="jv-number"
              value="Generated on save"
              readOnly
              aria-readonly="true"
            />
          </AccountingField>

          <AccountingField label="Reference #" htmlFor="jv-reference">
            <AccountingInput
              id="jv-reference"
              value={referenceNumber}
              onChange={(event) => setReferenceNumber(event.target.value)}
            />
          </AccountingField>

          <AccountingField
            className="sm:col-span-3"
            label="Notes"
            htmlFor="jv-remarks"
            required
          >
            <AccountingTextarea
              id="jv-remarks"
              rows={4}
              maxLength={500}
              placeholder="Max. 500 characters"
              value={remarks}
              onChange={(event) => setRemarks(event.target.value)}
            />
          </AccountingField>

          <div className="sm:col-span-2 space-y-2">
            <label>Reporting Method</label>
            <div>
              {[
                ["ACCRUAL_AND_CASH", "Accrual and Cash"],
                ["ACCRUAL_ONLY", "Accrual Only"],
                ["CASH_ONLY", "Cash Only"],
              ].map(([value, label]) => (
                <label key={value} className="inline-flex items-center gap-1.5 text-sm text-slate-700 dark:text-slate-300">
                  <input
                    checked={reportingMethod === value}
                    name="reportingMethod"
                    type="radio"
                    value={value}
                    onChange={(event) => setReportingMethod(event.target.value)}
                  />
                  <span>{label}</span>
                </label>
              ))}
              <Info aria-hidden="true" size={14} />
            </div>
          </div>

          <AccountingField label="Currency" htmlFor="jv-currency">
            <AccountingSelect
              id="jv-currency"
              value={currencyCode}
              onChange={(event) => setCurrencyCode(event.target.value)}
            >
              <option value="INR">INR- Indian Rupee</option>
            </AccountingSelect>
          </AccountingField>
        </div>
      </AccountingSection>

      <AccountingSection
        eyebrow="Line distribution"
        title="Debit and credit lines"
        description="Contact is enabled only for ledgers marked in ledger master with manual-journal contact support."
        actions={
          <AccountingAction
            type="button"
            variant="secondary"
            onClick={() => setLines((current) => [...current, emptyLine()])}
          >
            <Plus aria-hidden="true" size={16} />
            Add New Row
          </AccountingAction>
        }
      >
        <div className="grid gap-3">
          <div className={cn("hidden lg:grid gap-3 px-1 text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400", JOURNAL_LINE_COLS)} aria-hidden="true">
            <span>Account</span>
            <span>Description</span>
            <span>Contact (INR)</span>
            <span>Debits</span>
            <span>Credits</span>
            <span />
          </div>
          {lines.map((line, index) => {
            const contactEnabled = lineAllowsContact(line);
            return (
              <div className={cn("grid gap-3 items-start p-4 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/30", JOURNAL_LINE_COLS)} key={index}>
                <AccountingField label="Account">
                  <AccountingSelect
                    required
                    value={line.accountId}
                    onChange={(event) =>
                      updateLine(index, "accountId", event.target.value)
                    }
                  >
                    <option value="">Select an account</option>
                    {accounts.map((account) => (
                      <option key={account.id} value={account.id}>
                        [{account.accountCode}] {account.accountName}
                      </option>
                    ))}
                  </AccountingSelect>
                </AccountingField>

                <AccountingField label="Description">
                  <AccountingTextarea
                    rows={2}
                    value={line.remarks}
                    placeholder="Description"
                    onChange={(event) =>
                      updateLine(index, "remarks", event.target.value)
                    }
                  />
                </AccountingField>

                <AccountingField label="Contact (INR)">
                  <AccountingSelect
                    disabled={!contactEnabled}
                    required={lineRequiresContact(line)}
                    value={line.partyKey}
                    onChange={(event) =>
                      updateLine(index, "partyKey", event.target.value)
                    }
                  >
                    <option value="">
                      {contactEnabled
                        ? "Select Contact"
                        : "Enable in ledger master"}
                    </option>
                    {contacts.map((contact) => (
                      <option
                        key={`${contact.type}-${contact.id}`}
                        value={`${contact.type}::${contact.id}`}
                      >
                        {contact.label} ({contact.type})
                      </option>
                    ))}
                  </AccountingSelect>
                </AccountingField>

                <AccountingField label="Debits">
                  <AccountingInput
                    type="number"
                    min="0"
                    step="0.01"
                    value={line.debit}
                    onChange={(event) =>
                      updateLine(index, "debit", event.target.value)
                    }
                  />
                </AccountingField>

                <AccountingField label="Credits">
                  <AccountingInput
                    type="number"
                    min="0"
                    step="0.01"
                    value={line.credit}
                    onChange={(event) =>
                      updateLine(index, "credit", event.target.value)
                    }
                  />
                </AccountingField>

                <div className="flex items-end">
                  <AccountingAction
                    aria-label={`Remove journal line ${index + 1}`}
                    type="button"
                    variant="destructive"
                    onClick={() => removeLine(index)}
                  >
                    <Trash2 aria-hidden="true" size={16} />
                    Remove
                  </AccountingAction>
                </div>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(20rem,40%)] gap-5 items-end mt-4">
          <div className="grid gap-2 content-start">
            <label>Attachments</label>
            <button
              className="inline-flex items-center gap-2 w-fit px-4 py-3 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 text-sm text-slate-700 dark:text-slate-300 hover:border-(--frappe-primary) cursor-pointer"
              type="button"
              onClick={() =>
                toast.info("Attachment upload is not connected for manual journals yet")
              }
            >
              <Upload aria-hidden="true" size={16} />
              Upload File
              <ChevronDown aria-hidden="true" size={16} />
            </button>
            <p>You can upload a maximum of 5 files, 10MB each</p>
          </div>

          <div className="grid w-full max-w-[35rem] ml-auto mt-4 rounded-lg border border-slate-200/90 dark:border-slate-800 divide-y divide-slate-200/90 dark:divide-slate-800 overflow-hidden">
            <div className="grid grid-cols-[minmax(0,1fr)_auto_auto] gap-3 items-center p-4 bg-slate-50/60 dark:bg-slate-800/30">
              <span className="text-slate-500 dark:text-slate-400">Sub Total</span>
              <strong className="font-mono tabular-nums text-right font-semibold text-slate-900 dark:text-slate-100">{formatAccountingMoney(totalDebit, currencyCode)}</strong>
              <strong className="font-mono tabular-nums text-right font-semibold text-slate-900 dark:text-slate-100">{formatAccountingMoney(totalCredit, currencyCode)}</strong>
            </div>
            <div className="grid grid-cols-[minmax(0,1fr)_auto_auto] gap-3 items-center p-4 bg-slate-50/60 dark:bg-slate-800/30">
              <span className="text-slate-500 dark:text-slate-400">Total (₹)</span>
              <strong className="font-mono tabular-nums text-right font-semibold text-base text-slate-900 dark:text-slate-100">{formatAccountingMoney(totalDebit, currencyCode)}</strong>
              <strong className="font-mono tabular-nums text-right font-semibold text-base text-slate-900 dark:text-slate-100">{formatAccountingMoney(totalCredit, currencyCode)}</strong>
            </div>
            <div className="grid grid-cols-[minmax(0,1fr)_auto_auto] gap-3 items-center p-4 bg-slate-50/60 dark:bg-slate-800/30">
              <span className="text-slate-500 dark:text-slate-400">Difference</span>
              <strong
                className={cn(
                  "font-mono tabular-nums text-right font-semibold col-start-3",
                  isBalanced ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400",
                )}
              >
                {isBalanced
                  ? "0.00"
                  : formatAccountingMoney(difference, currencyCode)}
              </strong>
            </div>
          </div>
        </div>
      </AccountingSection>

      <AccountingAlert variant={isBalanced ? "success" : "warning"}>
        {isBalanced
          ? "The manual journal is balanced and can be saved as a draft for independent approval."
          : "The manual journal cannot be saved until debit and credit totals match exactly."}
        {lines.some((line) => lineRequiresContact(line) && !line.partyKey)
          ? " Contact-enabled ledgers also require a selected contact before save or posting."
          : ""}
      </AccountingAlert>

      <div className="flex flex-wrap gap-3 pt-3">
        <AccountingAction
          disabled={isSaving}
          type="button"
          onClick={() =>
            toast.info("Publish-after-save is not connected for manual journals yet")
          }
        >
          {isSaving ? (
            <Loader2 aria-hidden="true" className="animate-spin" size={16} />
          ) : null}
          Save and Publish
        </AccountingAction>
        <AccountingAction disabled={isSaving} type="submit" variant="secondary">
          {isSaving ? (
            <Loader2 aria-hidden="true" className="animate-spin" size={16} />
          ) : null}
          {initialDraft ? "Save draft changes" : "Save as Draft"}
        </AccountingAction>
        <AccountingAction
          type="button"
          variant="secondary"
          onClick={() => router.push("/accounting/journal-entries")}
        >
          Cancel
        </AccountingAction>
      </div>
    </form>
  );
}
