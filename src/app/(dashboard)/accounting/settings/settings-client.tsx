"use client";

/* eslint-disable @typescript-eslint/no-explicit-any */

import { Loader2, RefreshCw, Save } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  type ButtonHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  useState,
} from "react";
import { toast } from "@/modules/notifications/client";
import { cn } from "@/lib/utils";
import {
  initializeCOAAction,
  updateAccountingSettingsAction,
} from "@/modules/accounting/actions";

const cardClass =
  "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs";
const fieldClass =
  "w-full rounded-lg border border-slate-200/90 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 disabled:opacity-60 disabled:cursor-not-allowed";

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

function AccountingField({ children, label }: { children: ReactNode; label?: ReactNode }) {
  return (
    <div className="space-y-1">
      {label ? (
        <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
          {label}
        </label>
      ) : null}
      {children}
    </div>
  );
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
    <div role="alert" className={cn("rounded-xl border px-4 py-3 text-sm", tone[variant] ?? tone.info)}>
      {children}
    </div>
  );
}

type Account = {
  id: string;
  accountCode: string;
  accountName: string;
  accountType: string;
};

const mappingSections = [
  {
    index: "01",
    title: "Liquidity and cash defaults",
    description: "Accounts used for default cash and bank movement.",
    fields: [
      ["defaultBankAccountId", "Default bank account", ["BANK", "CASH"]],
      ["defaultCashAccountId", "Default cash account", ["CASH", "BANK"]],
    ],
  },
  {
    index: "02",
    title: "Customer billing and vendor payables",
    description: "Control accounts used by sales, purchases, tax, and rounding.",
    fields: [
      ["defaultReceivableAccountId", "Accounts receivable", ["RECEIVABLE"]],
      ["defaultPayableAccountId", "Accounts payable", ["PAYABLE"]],
      ["defaultSalesAccountId", "Default sales account", ["SALES"]],
      [
        "defaultPurchaseAccountId",
        "Default purchase account",
        ["PURCHASE", "EXPENSE"],
      ],
      ["defaultTaxAccountId", "Default tax account", ["TAX"]],
      ["defaultRoundOffAccountId", "Default round-off account", ["ROUND_OFF"]],
    ],
  },
  {
    index: "03",
    title: "HRMS payroll mappings",
    description: "Expense and payable accounts used for payroll posting.",
    fields: [
      ["defaultSalaryExpenseAccountId", "Salary expense account", ["EXPENSE"]],
      ["defaultSalaryPayableAccountId", "Salary payable account", ["PAYABLE"]],
      ["epfPayableAccountId", "EPF payable account (optional)", ["PAYABLE"]],
      ["esiPayableAccountId", "ESI payable account (optional)", ["PAYABLE"]],
      ["professionalTaxPayableAccountId", "Professional Tax payable account (optional)", ["PAYABLE"]],
      ["tdsPayableAccountId", "TDS payable account (optional)", ["PAYABLE"]],
      ["employeeLoanReceivableAccountId", "Employee loan receivable account (optional)", ["RECEIVABLE"]],
      ["lwfPayableAccountId", "LWF payable account (optional)", ["PAYABLE"]],
      ["bonusPayableAccountId", "Statutory Bonus payable account (optional)", ["PAYABLE"]],
    ],
  },
  {
    index: "04",
    title: "Asset depreciation mappings",
    description: "Accounts used for periodic depreciation and accumulated value.",
    fields: [
      [
        "defaultDepreciationExpenseAccountId",
        "Depreciation expense account",
        ["EXPENSE"],
      ],
      [
        "defaultAccumulatedDepreciationAccountId",
        "Accumulated depreciation account",
        ["DEPRECIATION"],
      ],
    ],
  },
] as const;

export function SettingsClient({
  accounts,
  initialSettings,
}: {
  initialSettings: any;
  accounts: Account[];
}) {
  const router = useRouter();
  const [isSaving, setIsSaving] = useState(false);
  const [isInitialising, setIsInitialising] = useState(false);
  const [formData, setFormData] = useState({
    defaultReceivableAccountId:
      initialSettings?.defaultReceivableAccountId || "",
    defaultPayableAccountId: initialSettings?.defaultPayableAccountId || "",
    defaultCashAccountId: initialSettings?.defaultCashAccountId || "",
    defaultBankAccountId: initialSettings?.defaultBankAccountId || "",
    defaultSalesAccountId: initialSettings?.defaultSalesAccountId || "",
    defaultPurchaseAccountId: initialSettings?.defaultPurchaseAccountId || "",
    defaultTaxAccountId: initialSettings?.defaultTaxAccountId || "",
    defaultRoundOffAccountId: initialSettings?.defaultRoundOffAccountId || "",
    defaultSalaryExpenseAccountId:
      initialSettings?.defaultSalaryExpenseAccountId || "",
    defaultSalaryPayableAccountId:
      initialSettings?.defaultSalaryPayableAccountId || "",
    epfPayableAccountId: initialSettings?.epfPayableAccountId || "",
    esiPayableAccountId: initialSettings?.esiPayableAccountId || "",
    professionalTaxPayableAccountId:
      initialSettings?.professionalTaxPayableAccountId || "",
    tdsPayableAccountId: initialSettings?.tdsPayableAccountId || "",
    employeeLoanReceivableAccountId:
      initialSettings?.employeeLoanReceivableAccountId || "",
    lwfPayableAccountId: initialSettings?.lwfPayableAccountId || "",
    bonusPayableAccountId: initialSettings?.bonusPayableAccountId || "",
    defaultDepreciationExpenseAccountId:
      initialSettings?.defaultDepreciationExpenseAccountId || "",
    defaultAccumulatedDepreciationAccountId:
      initialSettings?.defaultAccumulatedDepreciationAccountId || "",
  });

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setIsSaving(true);
    try {
      const result = await updateAccountingSettingsAction(formData);
      if (result.ok) {
        toast.success("Accounting settings updated");
        router.refresh();
      } else toast.error(result.error);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to save settings",
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function initialiseChart() {
    if (
      !confirm(
        "Ensure every standard account exists in the chart of accounts?",
      )
    )
      return;
    setIsInitialising(true);
    try {
      const result = await initializeCOAAction();
      if (result.ok) {
        toast.success("Chart of accounts initialised");
        router.refresh();
      } else toast.error(result.error);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to initialise chart of accounts",
      );
    } finally {
      setIsInitialising(false);
    }
  }

  return (
    <div className="space-y-4">
      <form className="space-y-4" onSubmit={save}>
        {mappingSections.map((section) => (
          <AccountingSection
            eyebrow={section.index}
            title={section.title}
            description={section.description}
            key={section.title}
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {section.fields.map(([field, label, types]) => (
                <AccountingField label={label} key={field}>
                  <AccountingSelect
                    value={formData[field]}
                    onChange={(event) =>
                      setFormData((current) => ({
                        ...current,
                        [field]: event.target.value,
                      }))
                    }
                  >
                    <option value="">Select account</option>
                    {accounts
                      .filter((account) =>
                        (types as readonly string[]).includes(account.accountType),
                      )
                      .map((account) => (
                        <option key={account.id} value={account.id}>
                          {account.accountCode} — {account.accountName}
                        </option>
                      ))}
                  </AccountingSelect>
                </AccountingField>
              ))}
            </div>
          </AccountingSection>
        ))}
        <div className="flex items-center gap-2">
          <AccountingAction disabled={isSaving} type="submit" variant="primary">
            {isSaving ? (
              <Loader2 aria-hidden="true" className="animate-spin" size={16} />
            ) : (
              <Save aria-hidden="true" size={16} />
            )}
            {isSaving ? "Saving…" : "Save mappings"}
          </AccountingAction>
        </div>
      </form>

      <AccountingSection
        eyebrow="Controlled maintenance"
        title="Standard chart initialisation"
        description="Create any missing standard Asset, Liability, Equity, Income, and Expense accounts without removing existing ledgers."
        actions={
          <AccountingAction
            disabled={isInitialising}
            onClick={initialiseChart}
            variant="destructive"
          >
            {isInitialising ? (
              <Loader2 aria-hidden="true" className="animate-spin" size={16} />
            ) : (
              <RefreshCw aria-hidden="true" size={16} />
            )}
            Seed standard accounts
          </AccountingAction>
        }
      >
        <AccountingAlert variant="warning">
          This operation is additive. Existing posting accounts and balances are
          retained.
        </AccountingAlert>
      </AccountingSection>
    </div>
  );
}
