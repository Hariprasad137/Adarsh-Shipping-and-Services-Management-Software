import Link from "next/link";
import { Search, Plus } from "lucide-react";
import { listVendors } from "@/modules/crm/service";
import { can } from "@/lib/rbac";
import { requireAccountingRouteAccess } from "@/modules/accounting/operational-auth";
import { VendorMasterTable } from "./vendor-master-table";

const cardClass =
  "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs";

interface SearchParams {
  search?: string;
}

export default async function AccountingVendorMasterPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const { orgId, session } = await requireAccountingRouteAccess(
    "/accounting/vendor-master",
    ["accounting.document.read", "accounting.invoice.read"],
  );

  const search = (await searchParams).search?.trim() ?? "";
  const canManageVendors = await can(session.user.id, "crm.vendor.manage");

  const vendors = await listVendors(orgId, { search });

  const activeCount = vendors.filter((vendor) => vendor.status === "ACTIVE").length;
  const gstConfiguredCount = vendors.filter((vendor) => Boolean(vendor.gstin)).length;

  return (
    <div className="space-y-4">
      {canManageVendors ? (
        <div className="flex justify-end">
          <Link
            href="/accounting/vendor-master/new"
            className="inline-flex items-center gap-1.5 rounded-lg bg-(--frappe-primary) px-3.5 py-2 text-sm font-medium text-white shadow-sm hover:bg-(--frappe-primary-hover)"
          >
            <Plus aria-hidden="true" size={16} />
            New vendor
          </Link>
        </div>
      ) : null}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className={`${cardClass} p-4 space-y-1`}>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Registered vendors
          </p>
          <p className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            {vendors.length}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Supplier master records
          </p>
        </div>
        <div className={`${cardClass} p-4 space-y-1`}>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Active</p>
          <p className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            {activeCount}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Currently enabled vendors
          </p>
        </div>
        <div className={`${cardClass} p-4 space-y-1`}>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            GSTIN configured
          </p>
          <p className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            {gstConfiguredCount}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Tax-ready supplier masters
          </p>
        </div>
      </div>

      <section className={`${cardClass} p-5 space-y-4`}>
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-(--frappe-primary)">
            Accounts payable
          </p>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Vendor register
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Use the shared supplier master for payable, debit-note, and purchase-document
            preparation.
          </p>
        </div>

        <form method="GET" className="relative">
          <Search className="pointer-events-none absolute left-3 top-2.5 size-4 text-slate-400" />
          <input
            type="text"
            name="search"
            defaultValue={search}
            placeholder="Search vendors by name or service..."
            className="w-full rounded-lg border border-slate-200/90 dark:border-slate-700 bg-white dark:bg-slate-900 py-2 pl-9 pr-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
          />
        </form>

        <VendorMasterTable vendors={vendors} search={search} canManageVendors={canManageVendors} />
      </section>

      {!canManageVendors ? (
        <section className={`${cardClass} p-5 space-y-4`}>
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-(--frappe-primary)">
              Access control
            </p>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Vendor maintenance is permissioned
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              You can review the supplier master here, but creating or deleting vendors
              still requires CRM vendor-management authority.
            </p>
          </div>
          <Link
            href="/crm/vendors"
            className="inline-flex items-center rounded-lg border border-slate-200/90 dark:border-slate-700 px-3.5 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            Open CRM vendor workspace
          </Link>
        </section>
      ) : null}
    </div>
  );
}
