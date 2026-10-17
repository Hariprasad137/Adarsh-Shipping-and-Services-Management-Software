import Link from "next/link";
import { redirect } from "next/navigation";
import { AlertTriangle, Search, Plus } from "lucide-react";
import { getSession } from "@/lib/auth";
import { listVendors } from "@/modules/crm/service";
import { requirePermission } from "@/lib/rbac";
import { VendorsTable } from "./vendors-table";

interface SearchParams {
  search?: string;
}

export default async function CrmVendorsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const session = await getSession();
  if (!session?.user) redirect("/login");

  const orgId = session.user.orgId;
  if (!orgId) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-10 flex flex-col items-center text-center">
        <AlertTriangle size={22} className="text-rose-500 mb-2" />
        <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">Configuration required</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Missing organisation context.</p>
      </div>
    );
  }

  try {
    await requirePermission(session.user.id, "crm.vendor.manage");
  } catch {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-10 flex flex-col items-center text-center">
        <AlertTriangle size={22} className="text-amber-500 mb-2" />
        <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">Access restricted</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          You do not have permission to view CRM vendors.
        </p>
      </div>
    );
  }

  const awaitedParams = await searchParams;
  const search = awaitedParams.search || "";

  const vendors = await listVendors(orgId, { search });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-end">
        <Link
          href="/crm/vendors/new"
          className="inline-flex items-center gap-1.5 py-2 px-3.5 bg-(--frappe-primary) hover:bg-(--frappe-primary-hover) text-white font-semibold text-sm rounded-xl shadow-sm transition-colors"
        >
          <Plus size={14} />
          <span>New Vendor</span>
        </Link>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider">
            Registered Vendors
          </h3>
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            {vendors.length} supplier nodes
          </span>
        </div>

        <form method="GET" className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            name="search"
            defaultValue={search}
            placeholder="Search vendors by name or service..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-(--frappe-primary-soft-border) focus:border-(--frappe-primary) transition-colors"
          />
        </form>

        <VendorsTable vendors={vendors} />
      </div>
    </div>
  );
}
