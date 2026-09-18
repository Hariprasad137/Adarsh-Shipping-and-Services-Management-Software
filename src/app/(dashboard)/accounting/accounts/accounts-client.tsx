"use client";

import {
  ChevronDown,
  ChevronRight,
  FolderOpen,
  Loader2,
  PencilLine,
  Plus,
  Search,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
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
import { WorkspaceDialogLayer } from "@/components/layout/workspace-dialog";
import {
  createAccountAction,
  updateAccountAction,
} from "@/modules/accounting/actions";
import { formatAccountingMoney } from "@/modules/accounting/operational-helpers";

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

function AccountingField({
  children,
  label,
  required,
}: {
  children: ReactNode;
  label?: ReactNode;
  required?: boolean;
}) {
  return (
    <div className="space-y-1">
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

function AccountingInput({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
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

function AccountingCheckbox({
  checked,
  label,
  onChange,
}: {
  checked: boolean;
  label: string;
  onChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
}) {
  return (
    <label className="inline-flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
      <input type="checkbox" checked={checked} onChange={onChange} />
      {label}
    </label>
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

function AccountingActionLink({ children, href }: { children: ReactNode; href: string }) {
  return (
    <Link
      href={href}
      className="inline-flex items-center rounded-lg border border-slate-200/90 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
    >
      {children}
    </Link>
  );
}

function AccountingBadge({
  children,
  variant = "neutral",
}: {
  children: ReactNode;
  variant?: "neutral" | "success" | "danger";
}) {
  const tone: Record<string, string> = {
    neutral: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
    success: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400",
    danger: "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-400",
  };
  return (
    <span className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium", tone[variant])}>
      {children}
    </span>
  );
}

function AccountingMoney({ amount, currencyCode }: { amount: string; currencyCode: string }) {
  return <span className="font-mono tabular-nums">{formatAccountingMoney(amount, currencyCode, 2)}</span>;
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

function AccountingPanel({ children }: { children: ReactNode }) {
  return <div className={cn(cardClass, "p-4 space-y-4")}>{children}</div>;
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

function AccountingEmptyTableRow({ children, colSpan }: { children: ReactNode; colSpan: number }) {
  return (
    <tr>
      <td colSpan={colSpan} className="!border-t-0">
        <div className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">{children}</div>
      </td>
    </tr>
  );
}

function AccountingDialog({
  children,
  description,
  footer,
  onClose,
  open,
  title,
}: {
  children: ReactNode;
  description?: ReactNode;
  footer?: ReactNode;
  onClose: () => void;
  open: boolean;
  title: ReactNode;
}) {
  return (
    <WorkspaceDialogLayer open={open} onClose={onClose} size="wide">
      <div className="flex max-h-[85vh] flex-col">
        <div className="border-b border-slate-200/90 dark:border-slate-800 px-6 py-4">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">{title}</h2>
          {description ? (
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{description}</p>
          ) : null}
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

interface AccountNode {
  id: string;
  accountCode: string;
  accountName: string;
  parentAccountId: string | null;
  rootType: string;
  accountType: string;
  isGroup: boolean;
  isActive: boolean;
  allowJournalContact: boolean;
  openingDebit: number;
  openingCredit: number;
  branchId: string | null;
  branchName: string | null;
  children: AccountNode[];
}

interface SelectedAccountSummary extends AccountNode {
  parentAccountName: string | null;
  openingDebit: number;
  openingCredit: number;
  postedDebit: number;
  postedCredit: number;
  closingBalance: number;
  descendantCount: number;
}

interface TransactionRow {
  id: string;
  postingDate: string;
  detail: string;
  reference: string;
  type: string;
  voucherType: string;
  branchName: string;
  accountName: string;
  accountCode: string;
  debit: number;
  credit: number;
}

interface AccountsClientProps {
  initialCoa: AccountNode[];
  branches: Array<{ id: string; name: string }>;
  selectedAccount: SelectedAccountSummary | null;
  recentTransactions: TransactionRow[];
}

const rootTypes = ["ASSET", "LIABILITY", "EQUITY", "INCOME", "EXPENSE"];
const accountTypes = [
  "CASH",
  "BANK",
  "RECEIVABLE",
  "PAYABLE",
  "TAX",
  "SALES",
  "PURCHASE",
  "EXPENSE",
  "FIXED_ASSET",
  "DEPRECIATION",
  "EQUITY",
  "ROUND_OFF",
  "OTHER",
];

const typeGuidance: Record<string, string> = {
  RECEIVABLE:
    "Tracks money due from customers and internal parties. Use leaf accounts for party-specific postings.",
  PAYABLE:
    "Tracks money owed to suppliers and internal parties. Group structure should mirror your payable control design.",
  BANK: "Use for operative bank ledgers that connect to receipts, payments, and reconciliation workflows.",
  CASH: "Use for cash-on-hand or petty cash ledgers with controlled posting access.",
  FIXED_ASSET:
    "Use for capitalised asset ledgers that connect to depreciation and disposal controls.",
};

function flattenAccounts(nodes: AccountNode[]): AccountNode[] {
  return nodes.flatMap((node) => [node, ...flattenAccounts(node.children || [])]);
}

function collectDescendantIds(node: AccountNode): string[] {
  return [node.id, ...node.children.flatMap((child) => collectDescendantIds(child))];
}

function findAncestorIds(nodes: AccountNode[], targetId: string): string[] {
  function walk(currentNodes: AccountNode[], trail: string[]): string[] | null {
    for (const node of currentNodes) {
      if (node.id === targetId) return trail;
      const next = walk(node.children || [], [...trail, node.id]);
      if (next) return next;
    }
    return null;
  }

  return walk(nodes, []) ?? [];
}

function buildInitialForm(account?: SelectedAccountSummary | null) {
  return {
    accountCode: account?.accountCode ?? "",
    accountName: account?.accountName ?? "",
    parentAccountId: account?.parentAccountId ?? "",
    rootType: account?.rootType ?? "ASSET",
    accountType: account?.accountType ?? "OTHER",
    isGroup: account?.isGroup ?? false,
    isActive: account?.isActive ?? true,
    allowJournalContact: account?.allowJournalContact ?? false,
    openingDebit: account?.openingDebit ?? 0,
    openingCredit: account?.openingCredit ?? 0,
    branchId: account?.branchId ?? "",
    notes: "",
  };
}

function filterTree(
  nodes: AccountNode[],
  searchTerm: string,
  rootType: string,
  accountType: string,
): AccountNode[] {
  const normalizedSearch = searchTerm.trim().toLowerCase();

  return nodes.flatMap((node) => {
    const filteredChildren = filterTree(
      node.children || [],
      searchTerm,
      rootType,
      accountType,
    );

    const matchesSearch =
      !normalizedSearch ||
      node.accountName.toLowerCase().includes(normalizedSearch) ||
      node.accountCode.toLowerCase().includes(normalizedSearch) ||
      node.accountType.toLowerCase().includes(normalizedSearch);
    const matchesRootType = !rootType || node.rootType === rootType;
    const matchesAccountType = !accountType || node.accountType === accountType;
    const matchesNode = matchesSearch && matchesRootType && matchesAccountType;

    if (!matchesNode && filteredChildren.length === 0) {
      return [];
    }

    return [
      {
        ...node,
        children: filteredChildren,
      },
    ];
  });
}

function formatBalanceLabel(value: number) {
  if (value === 0) return "Balanced";
  return value > 0 ? "Dr" : "Cr";
}

function prettyEnum(value: string) {
  return value
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function AccountsClient({
  initialCoa,
  branches,
  recentTransactions,
  selectedAccount,
}: AccountsClientProps) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const flatAccounts = flattenAccounts(initialCoa);
  const groupAccounts = flatAccounts.filter((account) => account.isGroup);
  const selectedAccountId = selectedAccount?.id ?? "";

  const [expandedNodes, setExpandedNodes] = useState<Record<string, boolean>>(() => {
    const rootNodes = Object.fromEntries(initialCoa.map((node) => [node.id, true]));
    for (const ancestorId of findAncestorIds(initialCoa, selectedAccountId)) {
      rootNodes[ancestorId] = true;
    }
    if (selectedAccountId) rootNodes[selectedAccountId] = true;
    return rootNodes;
  });
  const [searchTerm, setSearchTerm] = useState("");
  const [rootFilter, setRootFilter] = useState("");
  const [accountTypeFilter, setAccountTypeFilter] = useState("");
  const [transactionFilter, setTransactionFilter] = useState("ALL");
  const [transactionSearch, setTransactionSearch] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [addFormData, setAddFormData] = useState(buildInitialForm());
  const [editFormData, setEditFormData] = useState(buildInitialForm(selectedAccount));

  function updateQuery(nextAccountId: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (nextAccountId) params.set("accountId", nextAccountId);
    else params.delete("accountId");
    const query = params.toString();
    router.push(query ? `${pathname}?${query}` : pathname);
  }

  function resetAddDialog() {
    setAddFormData({
      accountCode: "",
      accountName: "",
      parentAccountId: selectedAccount?.isGroup
        ? selectedAccount.id
        : selectedAccount?.parentAccountId ?? "",
      rootType: selectedAccount?.rootType ?? "ASSET",
      accountType: selectedAccount?.accountType ?? "OTHER",
      isGroup: false,
      isActive: true,
      allowJournalContact: false,
      openingDebit: 0,
      openingCredit: 0,
      branchId: selectedAccount?.branchId ?? "",
      notes: "",
    });
  }

  function getEditableParentOptions(account: SelectedAccountSummary | null) {
    if (!account) return groupAccounts;
    const blockedIds = new Set(collectDescendantIds(account));
    return groupAccounts.filter((candidate) => !blockedIds.has(candidate.id));
  }

  async function handleCreateAccount(event: React.FormEvent) {
    event.preventDefault();
    if (!addFormData.accountCode || !addFormData.accountName) {
      toast.error("Please complete the required account fields.");
      return;
    }

    setIsSaving(true);
    try {
      const result = await createAccountAction({
        ...addFormData,
        parentAccountId: addFormData.parentAccountId || null,
        branchId: addFormData.branchId || null,
        openingDebit: Number(addFormData.openingDebit) || 0,
        openingCredit: Number(addFormData.openingCredit) || 0,
      });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success("Ledger account created successfully.");
      setShowAddDialog(false);
      resetAddDialog();
      router.refresh();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to create the account.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function handleUpdateAccount(event: React.FormEvent) {
    event.preventDefault();
    if (!selectedAccount) return;
    if (!editFormData.accountCode || !editFormData.accountName) {
      toast.error("Please complete the required account fields.");
      return;
    }

    setIsUpdating(true);
    try {
      const result = await updateAccountAction(selectedAccount.id, {
        ...editFormData,
        parentAccountId: editFormData.parentAccountId || null,
        branchId: editFormData.branchId || null,
        openingDebit: Number(editFormData.openingDebit) || 0,
        openingCredit: Number(editFormData.openingCredit) || 0,
      });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success("Ledger account updated successfully.");
      setShowEditDialog(false);
      router.refresh();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to update the account.",
      );
    } finally {
      setIsUpdating(false);
    }
  }

  const isTreeFiltered =
    searchTerm.trim() !== "" || rootFilter !== "" || accountTypeFilter !== "";
  const filteredTree = filterTree(
    initialCoa,
    searchTerm,
    rootFilter,
    accountTypeFilter,
  );
  const filteredTransactions = recentTransactions.filter((transaction) => {
    const matchesTransactionType =
      transactionFilter === "ALL" ||
      (transactionFilter === "DEBIT" && transaction.debit > 0) ||
      (transactionFilter === "CREDIT" && transaction.credit > 0) ||
      transaction.voucherType === transactionFilter;
    const normalizedTransactionSearch = transactionSearch.trim().toLowerCase();
    const matchesTransactionSearch =
      !normalizedTransactionSearch ||
      transaction.detail.toLowerCase().includes(normalizedTransactionSearch) ||
      transaction.reference.toLowerCase().includes(normalizedTransactionSearch) ||
      transaction.accountName.toLowerCase().includes(normalizedTransactionSearch);
    return matchesTransactionType && matchesTransactionSearch;
  });
  const transactionTypeOptions = Array.from(
    new Set(recentTransactions.map((transaction) => transaction.voucherType)),
  );

  function renderAccountNode(node: AccountNode, depth = 0): React.ReactNode {
    const expanded = isTreeFiltered
      ? true
      : expandedNodes[node.id] ?? depth < 1;
    const selected = selectedAccountId === node.id;
    const childCount = node.children?.length ?? 0;
    const childLabel = childCount === 1 ? "sub-account" : "sub-accounts";

    return (
      <div key={node.id}>
        <button
          className={cn(
            "flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left hover:bg-slate-50 dark:hover:bg-slate-800",
            selected && "bg-(--frappe-primary-soft) hover:bg-(--frappe-primary-soft)",
          )}
          type="button"
          onClick={() => updateQuery(node.id)}
        >
          <span style={{ width: `${depth * 18}px` }} className="shrink-0" />
          {node.isGroup ? (
            <span
              aria-hidden="true"
              className="shrink-0 text-slate-400 dark:text-slate-500"
              onClick={(event) => {
                event.preventDefault();
                event.stopPropagation();
                setExpandedNodes((current) => ({
                  ...current,
                  [node.id]: !expanded,
                }));
              }}
            >
              {expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
            </span>
          ) : (
            <span className="w-3.5 shrink-0" aria-hidden="true" />
          )}
          <span className="shrink-0 text-slate-400 dark:text-slate-500" aria-hidden="true">
            <FolderOpen size={16} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-center gap-1.5 text-sm">
              <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                {node.accountCode}
              </span>
              <strong className="truncate text-slate-900 dark:text-slate-100">
                {node.accountName}
              </strong>
              <AccountingBadge>{prettyEnum(node.accountType)}</AccountingBadge>
              {!node.isActive ? (
                <AccountingBadge variant="danger">Inactive</AccountingBadge>
              ) : null}
            </span>
            <span className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>{prettyEnum(node.rootType)}</span>
              {node.branchName ? <span>{node.branchName}</span> : null}
              {node.isGroup ? (
                <span>
                  {childCount} {childLabel}
                </span>
              ) : null}
            </span>
          </span>
        </button>
        {node.isGroup && expanded && childCount > 0 ? (
          <div>{node.children.map((child) => renderAccountNode(child, depth + 1))}</div>
        ) : null}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <AccountingSection
        eyebrow="Ledger hierarchy"
        title="Account structure"
        description="Browse the controlled chart, open any ledger, and review its recent postings with edit-ready controls."
        actions={
          <div className="flex items-center gap-2">
            {selectedAccount ? (
              <AccountingAction
                type="button"
                variant="secondary"
                onClick={() => setShowEditDialog(true)}
              >
                <PencilLine aria-hidden="true" size={16} />
                Edit account
              </AccountingAction>
            ) : null}
            <AccountingAction
              type="button"
              variant="primary"
              onClick={() => {
                resetAddDialog();
                setShowAddDialog(true);
              }}
            >
              <Plus aria-hidden="true" size={16} />
              Add account
            </AccountingAction>
          </div>
        }
      >
        <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-4">
          <aside className="space-y-3">
            <label className="flex items-center gap-2 rounded-lg border border-slate-200/90 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2">
              <Search aria-hidden="true" size={16} className="text-slate-400" />
              <input
                aria-label="Search accounts"
                placeholder="Search in chart of accounts"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                className="w-full bg-transparent text-sm text-slate-900 dark:text-slate-100 focus:outline-none"
              />
            </label>
            <div className="grid grid-cols-2 gap-2">
              <AccountingField label="Root type">
                <AccountingSelect
                  value={rootFilter}
                  onChange={(event) => setRootFilter(event.target.value)}
                >
                  <option value="">All root groups</option>
                  {rootTypes.map((type) => (
                    <option key={type} value={type}>
                      {prettyEnum(type)}
                    </option>
                  ))}
                </AccountingSelect>
              </AccountingField>
              <AccountingField label="Account type">
                <AccountingSelect
                  value={accountTypeFilter}
                  onChange={(event) => setAccountTypeFilter(event.target.value)}
                >
                  <option value="">All account functions</option>
                  {accountTypes.map((type) => (
                    <option key={type} value={type}>
                      {prettyEnum(type)}
                    </option>
                  ))}
                </AccountingSelect>
              </AccountingField>
            </div>

            <div className="max-h-[560px] overflow-y-auto rounded-xl border border-slate-200/90 dark:border-slate-800 p-1">
              {filteredTree.length > 0 ? (
                filteredTree.map((node) => renderAccountNode(node))
              ) : (
                <div className="p-6 text-center text-sm text-slate-500 dark:text-slate-400">
                  No accounts match the selected search and filter combination.
                </div>
              )}
            </div>
          </aside>

          <div className="min-w-0 space-y-4">
            {selectedAccount ? (
              <>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-(--frappe-primary)">
                      {selectedAccount.isGroup
                        ? "Grouped ledger view"
                        : "Posting ledger view"}
                    </p>
                    <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                      {selectedAccount.accountName} ({selectedAccount.accountCode})
                    </h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      {selectedAccount.descendantCount > 0
                        ? `Includes ${selectedAccount.descendantCount} connected sub-accounts in the balance and transaction roll-up.`
                        : "Shows direct postings, opening balances, and linked accountant controls for this ledger."}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <AccountingBadge>{prettyEnum(selectedAccount.accountType)}</AccountingBadge>
                    <AccountingBadge variant="success">
                      {prettyEnum(selectedAccount.rootType)}
                    </AccountingBadge>
                  </div>
                </div>

                <AccountingDetailList>
                  <AccountingDetail
                    label="Closing balance"
                    value={
                      <span className="flex items-center gap-1.5">
                        <AccountingMoney
                          amount={Math.abs(selectedAccount.closingBalance).toFixed(2)}
                          currencyCode="INR"
                        />
                        <small className="text-xs text-slate-500 dark:text-slate-400">
                          {formatBalanceLabel(selectedAccount.closingBalance)}
                        </small>
                      </span>
                    }
                  />
                  <AccountingDetail
                    label="Parent account"
                    value={selectedAccount.parentAccountName ?? "Root account"}
                  />
                  <AccountingDetail
                    label="Branch scope"
                    value={selectedAccount.branchName ?? "Organisation-wide"}
                  />
                  <AccountingDetail
                    label="Opening debit"
                    value={
                      <AccountingMoney
                        amount={selectedAccount.openingDebit.toFixed(2)}
                        currencyCode="INR"
                      />
                    }
                  />
                  <AccountingDetail
                    label="Opening credit"
                    value={
                      <AccountingMoney
                        amount={selectedAccount.openingCredit.toFixed(2)}
                        currencyCode="INR"
                      />
                    }
                  />
                  <AccountingDetail
                    label="Posted debit"
                    value={
                      <AccountingMoney
                        amount={selectedAccount.postedDebit.toFixed(2)}
                        currencyCode="INR"
                      />
                    }
                  />
                  <AccountingDetail
                    label="Posted credit"
                    value={
                      <AccountingMoney
                        amount={selectedAccount.postedCredit.toFixed(2)}
                        currencyCode="INR"
                      />
                    }
                  />
                  <AccountingDetail
                    label="Status"
                    value={selectedAccount.isActive ? "Active" : "Inactive"}
                  />
                  <AccountingDetail
                    label="Journal contacts"
                    value={
                      selectedAccount.allowJournalContact
                        ? "Enabled for manual journals"
                        : "Not enabled"
                    }
                  />
                </AccountingDetailList>

                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Opening balances and every posted ledger transaction are included
                  in the closing position above.
                </p>

                <AccountingPanel>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        Recent transactions
                      </h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Every posted ledger movement linked to the selected account is
                        listed below in reverse posting order.
                      </p>
                    </div>
                    <AccountingActionLink
                      href={`/accounting/general-ledger?accountId=${selectedAccount.id}`}
                    >
                      Show more details
                    </AccountingActionLink>
                  </div>

                  <div className="flex flex-wrap items-end gap-3">
                    <label className="flex min-w-[16rem] flex-1 items-center gap-2 rounded-lg border border-slate-200/90 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2">
                      <Search aria-hidden="true" size={16} className="text-slate-400" />
                      <input
                        aria-label="Search recent transactions"
                        placeholder="Search transaction detail or reference"
                        value={transactionSearch}
                        onChange={(event) => setTransactionSearch(event.target.value)}
                        className="w-full bg-transparent text-sm text-slate-900 dark:text-slate-100 focus:outline-none"
                      />
                    </label>
                    <AccountingField label="Transaction filter">
                      <AccountingSelect
                        value={transactionFilter}
                        onChange={(event) => setTransactionFilter(event.target.value)}
                      >
                        <option value="ALL">All transactions</option>
                        <option value="DEBIT">Debit only</option>
                        <option value="CREDIT">Credit only</option>
                        {transactionTypeOptions.map((type) => (
                          <option key={type} value={type}>
                            {prettyEnum(type)}
                          </option>
                        ))}
                      </AccountingSelect>
                    </AccountingField>
                  </div>

                  <AccountingTable>
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Transaction details</th>
                        <th>Type</th>
                        <th>Branch</th>
                        <th>Debit</th>
                        <th>Credit</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredTransactions.length === 0 ? (
                        <AccountingEmptyTableRow colSpan={6}>
                          No transactions match the current filters for this account.
                        </AccountingEmptyTableRow>
                      ) : (
                        filteredTransactions.map((transaction) => (
                          <tr key={transaction.id}>
                            <td>
                              {new Date(transaction.postingDate).toLocaleDateString("en-IN")}
                            </td>
                            <td>
                              <strong className="text-slate-900 dark:text-slate-100">
                                {transaction.detail}
                              </strong>
                              <small className="block text-xs text-slate-500 dark:text-slate-400">
                                {transaction.reference} · {transaction.accountCode}{" "}
                                {transaction.accountName}
                              </small>
                            </td>
                            <td>{transaction.type}</td>
                            <td>{transaction.branchName}</td>
                            <td className="font-mono tabular-nums">
                              {transaction.debit > 0 ? (
                                <AccountingMoney
                                  amount={transaction.debit.toFixed(2)}
                                  currencyCode="INR"
                                />
                              ) : (
                                "—"
                              )}
                            </td>
                            <td className="font-mono tabular-nums">
                              {transaction.credit > 0 ? (
                                <AccountingMoney
                                  amount={transaction.credit.toFixed(2)}
                                  currencyCode="INR"
                                />
                              ) : (
                                "—"
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </AccountingTable>
                </AccountingPanel>
              </>
            ) : (
              <div className="p-6 text-center text-sm text-slate-500 dark:text-slate-400">
                Select an account from the chart to view balances and recent
                transactions.
              </div>
            )}
          </div>
        </div>
      </AccountingSection>

      <AccountingDialog
        description="Create a new group or posting account in the controlled chart."
        footer={
          <>
            <AccountingAction
              type="button"
              variant="secondary"
              onClick={() => setShowAddDialog(false)}
            >
              Cancel
            </AccountingAction>
            <AccountingAction disabled={isSaving} form="account-add-form" type="submit" variant="primary">
              {isSaving ? <Loader2 className="animate-spin" size={16} /> : null}
              {isSaving ? "Saving..." : "Save account"}
            </AccountingAction>
          </>
        }
        onClose={() => setShowAddDialog(false)}
        open={showAddDialog}
        title="Add account"
      >
        <form className="space-y-4" id="account-add-form" onSubmit={handleCreateAccount}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <AccountingField label="Account type" required>
              <AccountingSelect
                required
                value={addFormData.accountType}
                onChange={(event) =>
                  setAddFormData((current) => ({
                    ...current,
                    accountType: event.target.value,
                  }))
                }
              >
                {accountTypes.map((type) => (
                  <option key={type} value={type}>
                    {prettyEnum(type)}
                  </option>
                ))}
              </AccountingSelect>
            </AccountingField>
            <AccountingField label="Account code" required>
              <AccountingInput
                required
                value={addFormData.accountCode}
                onChange={(event) =>
                  setAddFormData((current) => ({
                    ...current,
                    accountCode: event.target.value,
                  }))
                }
              />
            </AccountingField>
            <AccountingField label="Account name" required>
              <AccountingInput
                required
                value={addFormData.accountName}
                onChange={(event) =>
                  setAddFormData((current) => ({
                    ...current,
                    accountName: event.target.value,
                  }))
                }
              />
            </AccountingField>
            <AccountingField label="Parent account">
              <AccountingSelect
                value={addFormData.parentAccountId}
                onChange={(event) =>
                  setAddFormData((current) => ({
                    ...current,
                    parentAccountId: event.target.value,
                  }))
                }
              >
                <option value="">None - create as root account</option>
                {groupAccounts.map((account) => (
                  <option key={account.id} value={account.id}>
                    {account.accountCode} - {account.accountName}
                  </option>
                ))}
              </AccountingSelect>
            </AccountingField>
            <AccountingField label="Root type" required>
              <AccountingSelect
                required
                value={addFormData.rootType}
                onChange={(event) =>
                  setAddFormData((current) => ({
                    ...current,
                    rootType: event.target.value,
                  }))
                }
              >
                {rootTypes.map((type) => (
                  <option key={type} value={type}>
                    {prettyEnum(type)}
                  </option>
                ))}
              </AccountingSelect>
            </AccountingField>
            <AccountingField label="Branch">
              <AccountingSelect
                value={addFormData.branchId}
                onChange={(event) =>
                  setAddFormData((current) => ({
                    ...current,
                    branchId: event.target.value,
                  }))
                }
              >
                <option value="">Organisation-wide</option>
                {branches.map((branch) => (
                  <option key={branch.id} value={branch.id}>
                    {branch.name}
                  </option>
                ))}
              </AccountingSelect>
            </AccountingField>
            <AccountingField label="Opening debit">
              <AccountingInput
                min={0}
                step="0.01"
                type="number"
                value={addFormData.openingDebit}
                onChange={(event) =>
                  setAddFormData((current) => ({
                    ...current,
                    openingDebit: Number(event.target.value) || 0,
                  }))
                }
              />
            </AccountingField>
            <AccountingField label="Opening credit">
              <AccountingInput
                min={0}
                step="0.01"
                type="number"
                value={addFormData.openingCredit}
                onChange={(event) =>
                  setAddFormData((current) => ({
                    ...current,
                    openingCredit: Number(event.target.value) || 0,
                  }))
                }
              />
            </AccountingField>
            <AccountingField label="Notes">
              <AccountingTextarea
                maxLength={500}
                placeholder="Reference note for the accountant team"
                value={addFormData.notes}
                onChange={(event) =>
                  setAddFormData((current) => ({
                    ...current,
                    notes: event.target.value,
                  }))
                }
              />
            </AccountingField>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <AccountingCheckbox
              checked={addFormData.isGroup}
              label="Create as group account"
              onChange={(event) =>
                setAddFormData((current) => ({
                  ...current,
                  isGroup: event.target.checked,
                }))
              }
            />
            <AccountingCheckbox
              checked={addFormData.isActive}
              label="Mark account as active"
              onChange={(event) =>
                setAddFormData((current) => ({
                  ...current,
                  isActive: event.target.checked,
                }))
              }
            />
            <AccountingCheckbox
              checked={addFormData.allowJournalContact}
              label="Allow manual journal contact selection"
              onChange={(event) =>
                setAddFormData((current) => ({
                  ...current,
                  allowJournalContact: event.target.checked,
                }))
              }
            />
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {typeGuidance[addFormData.accountType] ??
              "Use group accounts for hierarchy only. Disable group mode when the account should receive direct postings."}
          </p>
        </form>
      </AccountingDialog>

      <AccountingDialog
        description="Update the selected ledger account without leaving the chart."
        footer={
          <>
            <AccountingAction
              type="button"
              variant="secondary"
              onClick={() => setShowEditDialog(false)}
            >
              Cancel
            </AccountingAction>
            <AccountingAction
              disabled={isUpdating || !selectedAccount}
              form="account-edit-form"
              type="submit"
              variant="primary"
            >
              {isUpdating ? <Loader2 className="animate-spin" size={16} /> : null}
              {isUpdating ? "Saving..." : "Save changes"}
            </AccountingAction>
          </>
        }
        onClose={() => setShowEditDialog(false)}
        open={showEditDialog}
        title="Edit account"
      >
        {selectedAccount ? (
          <form className="space-y-4" id="account-edit-form" onSubmit={handleUpdateAccount}>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <AccountingField label="Account type" required>
                <AccountingSelect
                  required
                  value={editFormData.accountType}
                  onChange={(event) =>
                    setEditFormData((current) => ({
                      ...current,
                      accountType: event.target.value,
                    }))
                  }
                >
                  {accountTypes.map((type) => (
                    <option key={type} value={type}>
                      {prettyEnum(type)}
                    </option>
                  ))}
                </AccountingSelect>
              </AccountingField>
              <AccountingField label="Account code" required>
                <AccountingInput
                  required
                  value={editFormData.accountCode}
                  onChange={(event) =>
                    setEditFormData((current) => ({
                      ...current,
                      accountCode: event.target.value,
                    }))
                  }
                />
              </AccountingField>
              <AccountingField label="Account name" required>
                <AccountingInput
                  required
                  value={editFormData.accountName}
                  onChange={(event) =>
                    setEditFormData((current) => ({
                      ...current,
                      accountName: event.target.value,
                    }))
                  }
                />
              </AccountingField>
              <AccountingField label="Parent account">
                <AccountingSelect
                  value={editFormData.parentAccountId}
                  onChange={(event) =>
                    setEditFormData((current) => ({
                      ...current,
                      parentAccountId: event.target.value,
                    }))
                  }
                >
                  <option value="">None - keep as root account</option>
                  {getEditableParentOptions(selectedAccount).map((account) => (
                    <option key={account.id} value={account.id}>
                      {account.accountCode} - {account.accountName}
                    </option>
                  ))}
                </AccountingSelect>
              </AccountingField>
              <AccountingField label="Root type" required>
                <AccountingSelect
                  required
                  value={editFormData.rootType}
                  onChange={(event) =>
                    setEditFormData((current) => ({
                      ...current,
                      rootType: event.target.value,
                    }))
                  }
                >
                  {rootTypes.map((type) => (
                    <option key={type} value={type}>
                      {prettyEnum(type)}
                    </option>
                  ))}
                </AccountingSelect>
              </AccountingField>
              <AccountingField label="Branch">
                <AccountingSelect
                  value={editFormData.branchId}
                  onChange={(event) =>
                    setEditFormData((current) => ({
                      ...current,
                      branchId: event.target.value,
                    }))
                  }
                >
                  <option value="">Organisation-wide</option>
                  {branches.map((branch) => (
                    <option key={branch.id} value={branch.id}>
                      {branch.name}
                    </option>
                  ))}
                </AccountingSelect>
              </AccountingField>
              <AccountingField label="Opening debit">
                <AccountingInput
                  min={0}
                  step="0.01"
                  type="number"
                  value={editFormData.openingDebit}
                  onChange={(event) =>
                    setEditFormData((current) => ({
                      ...current,
                      openingDebit: Number(event.target.value) || 0,
                    }))
                  }
                />
              </AccountingField>
              <AccountingField label="Opening credit">
                <AccountingInput
                  min={0}
                  step="0.01"
                  type="number"
                  value={editFormData.openingCredit}
                  onChange={(event) =>
                    setEditFormData((current) => ({
                      ...current,
                      openingCredit: Number(event.target.value) || 0,
                    }))
                  }
                />
              </AccountingField>
              <AccountingField label="Notes">
                <AccountingTextarea
                  maxLength={500}
                  placeholder="Reference note for the accountant team"
                  value={editFormData.notes}
                  onChange={(event) =>
                    setEditFormData((current) => ({
                      ...current,
                      notes: event.target.value,
                    }))
                  }
                />
              </AccountingField>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <AccountingCheckbox
                checked={editFormData.isGroup}
                label="Treat as group account"
                onChange={(event) =>
                  setEditFormData((current) => ({
                    ...current,
                    isGroup: event.target.checked,
                  }))
                }
              />
              <AccountingCheckbox
                checked={editFormData.isActive}
                label="Mark account as active"
                onChange={(event) =>
                  setEditFormData((current) => ({
                    ...current,
                    isActive: event.target.checked,
                  }))
                }
              />
              <AccountingCheckbox
                checked={editFormData.allowJournalContact}
                label="Allow manual journal contact selection"
                onChange={(event) =>
                  setEditFormData((current) => ({
                    ...current,
                    allowJournalContact: event.target.checked,
                  }))
                }
              />
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {typeGuidance[editFormData.accountType] ??
                "Review parent hierarchy and posting mode carefully before saving chart changes."}
            </p>
          </form>
        ) : null}
      </AccountingDialog>
    </div>
  );
}
