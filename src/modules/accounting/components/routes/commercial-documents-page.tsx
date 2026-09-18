import { FileText, Plus } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { requirePermission } from "@/lib/rbac";
import { deleteInvoiceAction } from "@/modules/crm/actions";
import { listInvoices } from "@/modules/crm/service";
import { AccountingDeleteAction } from "@/modules/accounting/components/accounting-delete-action";

const cardClass =
  "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs";
const fieldClass =
  "rounded-lg border border-slate-200/90 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100";
const labelClass =
  "text-xs font-medium text-slate-500 dark:text-slate-400 mb-1 block";
const tableHeadClass =
  "text-left text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400 px-3 py-2 bg-slate-50 dark:bg-slate-800/40";
const tableCellClass =
  "px-3 py-2.5 text-sm text-slate-700 dark:text-slate-300 border-t border-slate-200/90 dark:border-slate-800 align-top";

const badgeTones: Record<string, string> = {
  success:
    "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400",
  danger: "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-400",
  warning:
    "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400",
  neutral: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
};

function StatusBadge({ status }: { status: string | null | undefined }) {
  const normalized = (status ?? "UNKNOWN").toUpperCase();
  const tone =
    normalized.includes("PAID") ||
    normalized.includes("APPROVED") ||
    normalized.includes("ACTIVE")
      ? "success"
      : normalized.includes("CANCEL") || normalized.includes("REJECT")
        ? "danger"
        : normalized.includes("DRAFT") || normalized.includes("PENDING")
          ? "warning"
          : "neutral";
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${badgeTones[tone]}`}
    >
      {normalized.replaceAll("_", " ")}
    </span>
  );
}

interface SearchParams {
  type?: string;
  search?: string;
  accountId?: string;
}

interface CommercialDocumentsPageProps {
  title: string;
  description: string;
  basePath: string;
  createHref: string;
  typeFilter?: string;
  showTypeFilter?: boolean;
  searchParams: Promise<SearchParams>;
}

export async function CommercialDocumentsPage({
  title,
  description,
  basePath,
  createHref,
  typeFilter,
  showTypeFilter = true,
  searchParams,
}: CommercialDocumentsPageProps) {
  const session = await getSession();
  if (!session?.user) redirect("/login");
  if (!session.user.orgId) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-500/10 dark:text-red-400 px-4 py-3 text-sm">
        Missing organisation context. Contact an administrator before using
        commercial documents.
      </div>
    );
  }

  try {
    await requirePermission(session.user.id, "crm.invoice.manage");
  } catch {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-500/10 dark:text-red-400 px-4 py-3 text-sm">
        You do not have permission to view commercial documents.
      </div>
    );
  }

  const params = await searchParams;
  const selectedType = typeFilter || params.type || "";
  const search = params.search || "";
  const records = await listInvoices(session.user.orgId, {
    type: selectedType || undefined,
    search: search || undefined,
    accountId: params.accountId || undefined,
  });

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            {title}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {description}
          </p>
        </div>
        <Link
          href={createHref}
          className="inline-flex items-center gap-1.5 rounded-lg bg-(--frappe-primary) px-3.5 py-2 text-sm font-medium text-white shadow-sm hover:bg-(--frappe-primary-hover)"
        >
          <Plus aria-hidden="true" size={16} />
          <span className="whitespace-nowrap">Generate document</span>
        </Link>
      </div>
      <section className={`${cardClass} p-5 space-y-4`}>
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-(--frappe-primary)">
            Commercial register
          </p>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Document register
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {records.length} document{records.length === 1 ? "" : "s"} match
            the current filters.
          </p>
        </div>
        <form method="GET" className="flex flex-wrap items-end gap-3">
          <div>
            <label className={labelClass}>Search documents</label>
            <input
              type="search"
              name="search"
              defaultValue={search}
              placeholder="Document number or account"
              className={fieldClass}
            />
          </div>
          {showTypeFilter && !typeFilter ? (
            <div>
              <label className={labelClass}>Document type</label>
              <select
                name="type"
                defaultValue={selectedType}
                className={fieldClass}
              >
                <option value="">All document types</option>
                <option value="QUOTE">Quotes</option>
                <option value="INVOICE">Invoices</option>
                <option value="SALES_ORDER">Sales orders</option>
                <option value="PURCHASE_ORDER">Purchase orders</option>
              </select>
            </div>
          ) : null}
          <button
            type="submit"
            className="inline-flex items-center rounded-lg bg-(--frappe-primary) px-3.5 py-2 text-sm font-medium text-white shadow-sm hover:bg-(--frappe-primary-hover)"
          >
            Apply filters
          </button>
          {search || (!typeFilter && selectedType) ? (
            <Link
              href={basePath}
              className="inline-flex items-center rounded-lg border border-slate-200/90 dark:border-slate-700 px-3.5 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              Reset
            </Link>
          ) : null}
        </form>
        <div className="overflow-x-auto rounded-xl border border-slate-200/90 dark:border-slate-800">
          <table className="w-full min-w-[860px] border-collapse text-sm">
            <thead>
              <tr>
                <th className={tableHeadClass}>Document</th>
                <th className={tableHeadClass}>Type</th>
                <th className={tableHeadClass}>Client account</th>
                <th className={tableHeadClass}>Issue date</th>
                <th className={tableHeadClass}>Total</th>
                <th className={tableHeadClass}>Status</th>
                <th className={tableHeadClass}>Owner</th>
                <th className={tableHeadClass}>Action</th>
              </tr>
            </thead>
            <tbody>
              {records.length ? (
                records.map((record) => (
                  <tr key={record.id}>
                    <td className={tableCellClass}>
                      <strong>{record.invoiceNumber}</strong>
                    </td>
                    <td className={tableCellClass}>
                      {record.type.replaceAll("_", " ")}
                    </td>
                    <td className={tableCellClass}>
                      {record.type === "PURCHASE_ORDER" && record.vendor ? (
                        <div>
                          <p className="font-medium text-slate-900 dark:text-slate-100">
                            {record.vendor.name}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            Supplier
                          </p>
                        </div>
                      ) : record.account ? (
                        <Link
                          className="font-medium text-(--frappe-primary) hover:underline"
                          href={`/crm/customers/${record.account.id}`}
                        >
                          <span className="block">{record.account.name}</span>
                          <span className="block text-xs text-slate-500 dark:text-slate-400">
                            Customer account
                          </span>
                        </Link>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className={tableCellClass}>
                      {new Date(record.date).toLocaleDateString("en-IN")}
                    </td>
                    <td className={`${tableCellClass} font-mono tabular-nums text-right`}>
                      ₹
                      {record.total.toLocaleString("en-IN", {
                        minimumFractionDigits: 2,
                      })}
                    </td>
                    <td className={tableCellClass}>
                      <StatusBadge status={record.status} />
                    </td>
                    <td className={tableCellClass}>{record.owner.name}</td>
                    <td className={tableCellClass}>
                      <div className="flex items-center gap-2">
                        {record.type === "PURCHASE_ORDER" ? (
                          <Link
                            href={`/accounting/purchase-orders/${record.id}`}
                            className="inline-flex items-center rounded-lg border border-slate-200/90 dark:border-slate-700 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                          >
                            Review
                          </Link>
                        ) : null}
                        <AccountingDeleteAction
                          id={record.id}
                          action={deleteInvoiceAction}
                          confirmMessage="Delete this commercial document? This action cannot be undone."
                        />
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={8} className="!border-t-0">
                    <div className="flex items-center justify-center gap-2 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                      <FileText aria-hidden="true" size={16} /> No commercial
                      documents match the current filters.
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
