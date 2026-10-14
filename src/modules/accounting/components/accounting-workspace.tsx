"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  BookOpenText,
  Boxes,
  BriefcaseBusiness,
  Calculator,
  ChevronRight,
  CircleDollarSign,
  ClipboardCheck,
  CreditCard,
  FileBarChart,
  FileCheck2,
  FilePlus2,
  FileSpreadsheet,
  Landmark,
  LayoutDashboard,
  LoaderCircle,
  NotebookTabs,
  ReceiptText,
  RefreshCcw,
  Repeat2,
  Settings2,
  ShieldAlert,
  ShoppingCart,
  Truck,
  UsersRound,
  WalletCards,
  Workflow,
  type LucideIcon,
} from "lucide-react";
import type {
  ButtonHTMLAttributes,
  HTMLAttributes,
  ReactNode,
  TableHTMLAttributes,
} from "react";
import { createContext, useContext } from "react";
import { cn } from "@/lib/utils";
import { ButtonLink } from "@/components/ui/button";
import {
  WorkspaceAction,
  WorkspaceAlert,
  WorkspaceBadge,
  WorkspaceCheckbox,
  WorkspaceEmptyTableRow,
  WorkspaceField,
  WorkspaceInput,
  WorkspaceMetric,
  WorkspacePage,
  WorkspacePageHeader,
  WorkspacePanel,
  WorkspacePanelHeader,
  WorkspaceSelect,
  WorkspaceState,
  WorkspaceTable,
  WorkspaceTextarea,
} from "@/components/layout/workspace";
import {
  WorkspaceDialog,
  type WorkspaceDialogSize,
} from "@/components/layout/workspace-dialog";
import { formatAccountingMoney } from "@/modules/accounting/operational-helpers";

type AccountingRouteMeta = {
  eyebrow: string;
  title: string;
  description: string;
  icon: LucideIcon;
};

export type AccountingBreadcrumb = {
  href?: string;
  label: string;
};

const exactRouteMeta: Record<string, AccountingRouteMeta> = {
  "/accounting": {
    eyebrow: "Finance operations",
    title: "Accounting",
    description: "Ledgers, documents, banking, and reports.",
    icon: LayoutDashboard,
  },
  "/accounting/access-denied": {
    eyebrow: "Accounting access",
    title: "Access denied",
    description: "You do not have access to this workspace.",
    icon: ShieldAlert,
  },
  "/accounting/approvals": {
    eyebrow: "Maker-checker control",
    title: "Approval inbox",
    description: "Review documents and payments before posting.",
    icon: ClipboardCheck,
  },
  "/accounting/customer-receipts": {
    eyebrow: "Banking",
    title: "Customer receipts",
    description: "Review customer receipts and balances.",
    icon: CircleDollarSign,
  },
  "/accounting/vendor-payments": {
    eyebrow: "Banking",
    title: "Vendor payments",
    description: "Review supplier payments and balances.",
    icon: CreditCard,
  },
  "/accounting/vendor-master": {
    eyebrow: "Accounts payable",
    title: "Vendor master",
    description: "Manage supplier records.",
    icon: Truck,
  },
  "/accounting/vendor-master/new": {
    eyebrow: "Vendor onboarding",
    title: "New vendor",
    description: "Create a new supplier record.",
    icon: FilePlus2,
  },
  "/accounting/payments": {
    eyebrow: "Banking",
    title: "All payments",
    description: "Review all receipts and payments.",
    icon: WalletCards,
  },
  "/accounting/allocations": {
    eyebrow: "Banking",
    title: "Allocations",
    description: "Review payment allocations.",
    icon: Workflow,
  },
  "/accounting/credit-notes": {
    eyebrow: "Accounts receivable",
    title: "Customer credit notes",
    description: "Review customer credit notes.",
    icon: RefreshCcw,
  },
  "/accounting/debit-notes": {
    eyebrow: "Accounts payable",
    title: "Vendor debit notes",
    description: "Review vendor debit notes.",
    icon: RefreshCcw,
  },
  "/accounting/recurring": {
    eyebrow: "Accountant",
    title: "Recurring journals",
    description: "Review recurring journal schedules.",
    icon: Repeat2,
  },
  "/accounting/depreciation": {
    eyebrow: "Accountant",
    title: "Depreciation runs",
    description: "Review depreciation readiness and runs.",
    icon: Calculator,
  },
  "/accounting/partners": {
    eyebrow: "Partnership accounting",
    title: "Partner transactions",
    description: "Review partner-account activity.",
    icon: UsersRound,
  },
  "/accounting/outbox": {
    eyebrow: "Integration operations",
    title: "Accounting outbox",
    description: "Review outbound accounting events.",
    icon: Workflow,
  },
  "/accounting/manual-review": {
    eyebrow: "Integration operations",
    title: "Manual review",
    description: "Resolve failed accounting events.",
    icon: ShieldAlert,
  },
  "/accounting/configuration": {
    eyebrow: "Accounting administration",
    title: "Accounting configuration",
    description: "Manage entities, periods, and policies.",
    icon: Settings2,
  },
  "/accounting/readiness": {
    eyebrow: "Production authorization planning",
    title: "Accounting readiness evidence",
    description: "Review readiness evidence.",
    icon: ShieldAlert,
  },
  "/accounting/accounts": {
    eyebrow: "Accountant",
    title: "Chart of accounts",
    description: "Manage the chart of accounts.",
    icon: NotebookTabs,
  },
  "/accounting/balance-sheet": {
    eyebrow: "Financial statements",
    title: "Balance sheet",
    description: "Review assets, liabilities, and equity.",
    icon: FileBarChart,
  },
  "/accounting/banking": {
    eyebrow: "Banking",
    title: "Banking",
    description: "Review bank and cash accounts.",
    icon: Landmark,
  },
  "/accounting/general-ledger": {
    eyebrow: "Ledger reporting",
    title: "General ledger",
    description: "Review posted ledger entries.",
    icon: BookOpenText,
  },
  "/accounting/invoices-sales": {
    eyebrow: "Commercial documents",
    title: "Sales documents",
    description: "Track customer sales documents.",
    icon: ReceiptText,
  },
  "/accounting/invoices-sales/new": {
    eyebrow: "Commercial documents",
    title: "New sales invoice",
    description: "Create a new sales invoice.",
    icon: FilePlus2,
  },
  "/accounting/items": {
    eyebrow: "Accounting catalogue",
    title: "Items and services",
    description: "Manage items, rates, and tax setup.",
    icon: Boxes,
  },
  "/accounting/items/new": {
    eyebrow: "Accounting catalogue",
    title: "New item",
    description: "Create a new item.",
    icon: FilePlus2,
  },
  "/accounting/jobs": {
    eyebrow: "Job accounting",
    title: "Cargo job costing",
    description: "Review job revenue, cost, and postings.",
    icon: BriefcaseBusiness,
  },
  "/accounting/journal-entries": {
    eyebrow: "Accountant",
    title: "Manual journals",
    description: "Review manual journal entries.",
    icon: BookOpenText,
  },
  "/accounting/bulk-update": {
    eyebrow: "Accountant",
    title: "Bulk update",
    description: "Run bulk accounting maintenance.",
    icon: Settings2,
  },
  "/accounting/currency-adjustments": {
    eyebrow: "Accountant",
    title: "Currency adjustments",
    description: "Review foreign-currency adjustments.",
    icon: Calculator,
  },
  "/accounting/transaction-locking": {
    eyebrow: "Accountant",
    title: "Transaction locking",
    description: "Manage transaction locks.",
    icon: ShieldAlert,
  },
  "/accounting/fixed-assets": {
    eyebrow: "Accountant",
    title: "Fixed assets",
    description: "Review fixed assets and depreciation.",
    icon: Calculator,
  },
  "/accounting/journal-entries/new": {
    eyebrow: "General journal",
    title: "New journal entry",
    description: "Create a new journal entry.",
    icon: FilePlus2,
  },
  "/accounting/payment-entries": {
    eyebrow: "Receipts and payments",
    title: "Payment entries",
    description: "Track receipts, payments, and allocations.",
    icon: WalletCards,
  },
  "/accounting/payment-entries/new": {
    eyebrow: "Receipts and payments",
    title: "New payment entry",
    description: "Create a new payment entry.",
    icon: FilePlus2,
  },
  "/accounting/profit-loss": {
    eyebrow: "Financial statements",
    title: "Profit and loss",
    description: "Review income, expenses, and profit.",
    icon: BarChart3,
  },
  "/accounting/purchase-invoices": {
    eyebrow: "Accounts payable",
    title: "Purchase invoices",
    description: "Track supplier bills and balances.",
    icon: ShoppingCart,
  },
  "/accounting/purchase-invoices/new": {
    eyebrow: "Accounts payable",
    title: "New purchase invoice",
    description: "Create a new purchase invoice.",
    icon: FilePlus2,
  },
  "/accounting/purchase-orders": {
    eyebrow: "Commercial documents",
    title: "Purchase orders",
    description: "Track supplier purchase orders.",
    icon: ShoppingCart,
  },
  "/accounting/purchase-orders/new": {
    eyebrow: "Commercial documents",
    title: "New purchase order",
    description: "Create a new purchase order.",
    icon: FilePlus2,
  },
  "/accounting/quotations": {
    eyebrow: "Commercial pipeline",
    title: "Quotations and customer notes",
    description: "Track quotations and customer notes.",
    icon: FileCheck2,
  },
  "/accounting/reports": {
    eyebrow: "Financial intelligence",
    title: "Accounting reports",
    description: "Run statements, registers, and reports.",
    icon: FileSpreadsheet,
  },
  "/accounting/sales-invoices": {
    eyebrow: "Accounts receivable",
    title: "Sales invoices",
    description: "Track customer invoices and balances.",
    icon: ReceiptText,
  },
  "/accounting/sales-invoices/new": {
    eyebrow: "Accounts receivable",
    title: "New sales invoice",
    description: "Create a new sales invoice.",
    icon: FilePlus2,
  },
  "/accounting/sales-orders": {
    eyebrow: "Commercial documents",
    title: "Sales orders",
    description: "Track customer sales orders.",
    icon: FileCheck2,
  },
  "/accounting/sales-orders/new": {
    eyebrow: "Commercial documents",
    title: "New sales order",
    description: "Create a new sales order.",
    icon: FilePlus2,
  },
  "/accounting/settings": {
    eyebrow: "Accounting administration",
    title: "Accounting settings",
    description: "Manage numbering, ledgers, and GST settings.",
    icon: Settings2,
  },
  "/accounting/trial-balance": {
    eyebrow: "Ledger reporting",
    title: "Trial balance",
    description: "Review debit and credit balances.",
    icon: Calculator,
  },
};

function normalizePathname(pathname: string | null) {
  if (!pathname) return "/";
  const normalized = pathname.replace(/\/+$/, "");
  return normalized || "/";
}

export function getAccountingRouteMeta(
  pathname: string | null,
): AccountingRouteMeta {
  const path = normalizePathname(pathname);
  const exact = exactRouteMeta[path];
  if (exact) return exact;

  if (/^\/accounting\/items\/[^/]+$/.test(path)) {
    return {
      eyebrow: "Accounting catalogue",
      title: "Item details",
      description: "Review item pricing and details.",
      icon: Boxes,
    };
  }

  if (/^\/accounting\/journal-entries\/[^/]+$/.test(path)) {
    return {
      eyebrow: "General journal",
      title: "Journal entry details",
      description: "Review voucher lines and status.",
      icon: BookOpenText,
    };
  }

  if (/^\/accounting\/payment-entries\/[^/]+$/.test(path)) {
    return {
      eyebrow: "Receipts and payments",
      title: "Payment entry details",
      description: "Review payment details and allocations.",
      icon: WalletCards,
    };
  }

  if (/^\/accounting\/payments\/[^/]+$/.test(path)) {
    return {
      eyebrow: "Canonical Accounting payment",
      title: "Payment details",
      description: "Review payment history and status.",
      icon: WalletCards,
    };
  }

  if (/^\/accounting\/documents\/[^/]+$/.test(path)) {
    return {
      eyebrow: "Canonical Accounting document",
      title: "Document review",
      description: "Review document totals and history.",
      icon: ClipboardCheck,
    };
  }

  if (/^\/accounting\/purchase-invoices\/[^/]+$/.test(path)) {
    return {
      eyebrow: "Accounts payable",
      title: "Purchase invoice details",
      description: "Review supplier charges and totals.",
      icon: ShoppingCart,
    };
  }

  if (/^\/accounting\/sales-invoices\/[^/]+$/.test(path)) {
    return {
      eyebrow: "Accounts receivable",
      title: "Sales invoice details",
      description: "Review customer charges and totals.",
      icon: ReceiptText,
    };
  }

  return exactRouteMeta["/accounting"];
}

export function getAccountingBreadcrumbs(
  pathname: string | null,
): AccountingBreadcrumb[] {
  const path = normalizePathname(pathname);
  const current = getAccountingRouteMeta(path);

  if (path === "/accounting") {
    return [{ label: current.title }];
  }

  const breadcrumbs: AccountingBreadcrumb[] = [
    { href: "/accounting", label: "Accounting" },
  ];
  const parentPath = path.split("/").slice(0, -1).join("/");
  const parent = exactRouteMeta[parentPath];

  if (parentPath !== "/accounting" && parent) {
    breadcrumbs.push({ href: parentPath, label: parent.title });
  }

  breadcrumbs.push({ label: current.title });
  return breadcrumbs;
}

export function AccountingWorkspaceFrame({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <WorkspacePage
      className="w-full max-w-400 mx-auto"
      data-workspace-surface="single"
      data-accounting-workspace="true"
    >
      <div className="grid gap-6 min-w-0 *:min-w-0">{children}</div>
    </WorkspacePage>
  );
}

export function AccountingRoutePageHeader({
  actions,
  className,
  description,
  eyebrow,
  icon,
  title,
}: {
  actions?: ReactNode;
  className?: string;
  description?: ReactNode;
  eyebrow?: string;
  icon?: ReactNode;
  title?: ReactNode;
}) {
  const pathname = usePathname();
  const meta = getAccountingRouteMeta(pathname);
  const breadcrumbs = getAccountingBreadcrumbs(pathname);
  const MetaIcon = meta.icon;

  return (
    <>
      <nav className="min-w-0 text-xs font-semibold text-slate-500 dark:text-slate-400" aria-label="Breadcrumb">
        <ol className="flex items-center gap-2 min-w-0 overflow-x-auto">
          {breadcrumbs.map((breadcrumb, index) => {
            const isCurrent = index === breadcrumbs.length - 1;
            return (
              <li
                key={`${breadcrumb.href ?? "current"}-${breadcrumb.label}`}
                className="flex shrink-0 items-center gap-2 whitespace-nowrap"
              >
                {index > 0 ? (
                  <ChevronRight aria-hidden="true" size={14} className="text-slate-300 dark:text-slate-700" />
                ) : null}
                {breadcrumb.href && !isCurrent ? (
                  <Link href={breadcrumb.href} className="hover:text-indigo-600 dark:hover:text-indigo-400">
                    {breadcrumb.label}
                  </Link>
                ) : (
                  <span
                    aria-current={isCurrent ? "page" : undefined}
                    className={isCurrent ? "text-slate-900 dark:text-slate-100" : undefined}
                  >
                    {breadcrumb.label}
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      </nav>
      <WorkspacePageHeader
        className={className}
        eyebrow={eyebrow ?? meta.eyebrow}
        title={title ?? meta.title}
        description={description ?? meta.description}
        icon={icon ?? <MetaIcon aria-hidden="true" />}
        actions={actions}
      />
    </>
  );
}

export function AccountingMetrics({
  className,
  ...props
}: HTMLAttributes<HTMLElement>) {
  return (
    <section
      className={cn("grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4", className)}
      {...props}
    />
  );
}

export const AccountingMetric = WorkspaceMetric;

const AccountingSectionTableLabelContext = createContext<string | undefined>(
  undefined,
);

export function AccountingSection({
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
  const tableLabel =
    typeof title === "string" ? `${title} table` : "Accounting records";

  return (
    <AccountingSectionTableLabelContext.Provider value={tableLabel}>
      <WorkspacePanel className={cn("overflow-hidden", className)}>
        <WorkspacePanelHeader
          eyebrow={eyebrow}
          title={title}
          description={description}
          actions={actions}
        />
        <div className="min-w-0 p-5 has-[table]:p-0">{children}</div>
      </WorkspacePanel>
    </AccountingSectionTableLabelContext.Provider>
  );
}

export function AccountingPanel({
  className,
  ...props
}: HTMLAttributes<HTMLElement>) {
  return (
    <WorkspacePanel
      className={cn("overflow-hidden", className)}
      {...props}
    />
  );
}

export function AccountingToolbar({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-end justify-between gap-3 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-4",
        "[&>form]:flex [&>form]:flex-1 [&>form]:basis-96 [&>form]:flex-wrap [&>form]:items-end [&>form]:gap-3",
        "[&>div]:flex [&>div]:flex-1 [&>div]:basis-96 [&>div]:flex-wrap [&>div]:items-end [&>div]:gap-3",
        className,
      )}
      {...props}
    />
  );
}

export function AccountingRecordCard({
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      className={cn(
        "rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 text-left transition-colors hover:border-indigo-300 dark:hover:border-indigo-700",
        className,
      )}
      type="button"
      {...props}
    />
  );
}

export function AccountingTable({
  className,
  scrollLabel,
  ...props
}: TableHTMLAttributes<HTMLTableElement> & {
  scrollLabel?: string;
}) {
  const sectionTableLabel = useContext(AccountingSectionTableLabelContext);

  return (
    <WorkspaceTable
      className={cn(
        "min-w-208 [&_thead_th]:sticky [&_thead_th]:top-0 [&_thead_th]:z-10 [&_thead_th]:bg-white dark:[&_thead_th]:bg-slate-900 [&_tbody_tr:focus-within]:bg-indigo-50/40 dark:[&_tbody_tr:focus-within]:bg-indigo-500/10",
        className,
      )}
      scrollLabel={scrollLabel ?? sectionTableLabel ?? "Accounting records"}
      {...props}
    />
  );
}

export function AccountingActionLink({
  children,
  className,
  href,
  variant = "secondary",
}: {
  children: ReactNode;
  className?: string;
  href: string;
  variant?: "primary" | "secondary" | "destructive";
}) {
  return (
    <ButtonLink
      className={className}
      href={href}
      variant={
        variant === "primary"
          ? "default"
          : variant === "destructive"
            ? "destructive"
            : "inverse"
      }
    >
      {children}
    </ButtonLink>
  );
}

export function AccountingDraftEditLink({
  href,
  className,
  children = "Edit draft",
}: {
  href: string;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <AccountingActionLink
      className={className}
      href={href}
      variant="secondary"
    >
      {children}
    </AccountingActionLink>
  );
}

export function AccountingDialog({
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
    <WorkspaceDialog
      description={description}
      eyebrow="Accounting action"
      footer={footer}
      onClose={onClose}
      open={open}
      size={size}
      title={title}
    >
      {children}
    </WorkspaceDialog>
  );
}

export function AccountingDetailList({
  children,
  className,
  ...props
}: HTMLAttributes<HTMLDListElement>) {
  return (
    <dl
      className={cn(
        "grid grid-cols-[repeat(auto-fit,minmax(13rem,1fr))] gap-px overflow-hidden rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-200/70 dark:bg-slate-800",
        "*:min-w-0 *:bg-slate-50 dark:*:bg-slate-900 *:p-4",
        "[&_dt]:text-[11px] [&_dt]:font-bold [&_dt]:uppercase [&_dt]:tracking-wider [&_dt]:text-slate-500 dark:[&_dt]:text-slate-400",
        "[&_dd]:mt-2 [&_dd]:text-sm [&_dd]:wrap-break-word [&_dd]:text-slate-800 dark:[&_dd]:text-slate-200 [&_dd]:[font-variant-numeric:tabular-nums]",
        className,
      )}
      {...props}
    >
      {children}
    </dl>
  );
}

export function AccountingDetail({
  label,
  value,
}: {
  label: ReactNode;
  value: ReactNode;
}) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{value ?? "—"}</dd>
    </div>
  );
}

export function AccountingStatus({
  status,
}: {
  status: string | null | undefined;
}) {
  const normalized = (status ?? "UNKNOWN").toUpperCase();
  const variant =
    normalized.includes("PAID") ||
    normalized.includes("POSTED") ||
    normalized.includes("SUBMITTED") ||
    normalized.includes("ACTIVE") ||
    normalized.includes("OPEN") ||
    normalized.includes("APPROVED")
      ? "success"
      : normalized.includes("CANCEL") ||
          normalized.includes("REJECT") ||
          normalized.includes("INACTIVE") ||
          normalized.includes("OVERDUE")
        ? "danger"
        : normalized.includes("DRAFT") ||
            normalized.includes("PENDING") ||
            normalized.includes("PART")
          ? "warning"
          : "neutral";

  return <WorkspaceBadge variant={variant}>{normalized.replaceAll("_", " ")}</WorkspaceBadge>;
}

export function AccountingMoney({
  amount,
  currencyCode,
  className,
}: {
  amount: string;
  currencyCode: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "font-mono tabular-nums tracking-tight",
        className,
      )}
    >
      {formatAccountingMoney(amount, currencyCode)}
    </span>
  );
}

export function AccountingLoadingState() {
  return (
    <WorkspaceState
      variant="loading"
      icon={<LoaderCircle aria-hidden="true" />}
      eyebrow="Accounting workspace"
      title="Loading finance operations"
      description="Preparing ledgers, documents, controls, and reporting data."
    />
  );
}

export function AccountingErrorState({
  description,
  onRetry,
}: {
  description: ReactNode;
  onRetry: () => void;
}) {
  return (
    <WorkspaceState
      variant="danger"
      icon={<ShieldAlert aria-hidden="true" />}
      eyebrow="Accounting workspace"
      title="Accounting could not be loaded"
      description={description}
      action={<WorkspaceAction onClick={onRetry}>Try again</WorkspaceAction>}
    />
  );
}

export const AccountingAction = WorkspaceAction;
export const AccountingAlert = WorkspaceAlert;
export const AccountingBadge = WorkspaceBadge;
export const AccountingCheckbox = WorkspaceCheckbox;
export const AccountingEmptyTableRow = WorkspaceEmptyTableRow;
export const AccountingField = WorkspaceField;
export const AccountingInput = WorkspaceInput;
export const AccountingSelect = WorkspaceSelect;
export const AccountingTextarea = WorkspaceTextarea;
export const AccountingState = WorkspaceState;
