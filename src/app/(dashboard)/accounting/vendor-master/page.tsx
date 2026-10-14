import Link from "next/link";
import { Phone, Mail, Search, Plus } from "lucide-react";
import { DeleteRecordButton } from "@/modules/crm/components/delete-record-button";
import { deleteVendorAction } from "@/modules/crm/actions";
import { listVendors } from "@/modules/crm/service";
import { can } from "@/lib/rbac";
import { requireAccountingRouteAccess } from "@/modules/accounting/operational-auth";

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

        <div className="overflow-x-auto rounded-xl border border-slate-200/90 dark:border-slate-800">
          <table
            className={
              "w-full min-w-[960px] border-collapse text-sm " +
              "[&_thead_th]:bg-slate-50 [&_thead_th]:px-3 [&_thead_th]:py-2 [&_thead_th]:text-left [&_thead_th]:text-xs [&_thead_th]:font-medium [&_thead_th]:uppercase [&_thead_th]:tracking-wide [&_thead_th]:text-slate-500 " +
              "dark:[&_thead_th]:bg-slate-800/40 dark:[&_thead_th]:text-slate-400 " +
              "[&_tbody_td]:border-t [&_tbody_td]:border-slate-200/90 [&_tbody_td]:px-3 [&_tbody_td]:py-2.5 [&_tbody_td]:align-top [&_tbody_td]:text-slate-700 " +
              "dark:[&_tbody_td]:border-slate-800 dark:[&_tbody_td]:text-slate-300"
            }
          >
            <thead>
              <tr>
                <th>Vendor</th>
                <th>Services</th>
                <th>Contact</th>
                <th>GST / Tax</th>
                <th>Status</th>
                {canManageVendors ? <th className="text-right">Actions</th> : null}
              </tr>
            </thead>
            <tbody>
              {vendors.length === 0 ? (
                <tr>
                  <td colSpan={canManageVendors ? 6 : 5} className="!border-t-0">
                    <div className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                      {search
                        ? "No vendors matched the current search."
                        : "No vendors have been registered yet."}
                    </div>
                  </td>
                </tr>
              ) : (
                vendors.map((vendor) => (
                  <tr key={vendor.id}>
                    <td>
                      <div className="space-y-1">
                        <div className="font-semibold text-slate-900 dark:text-slate-100">
                          {vendor.name}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {vendor.contactName || "No contact person set"}
                        </div>
                      </div>
                    </td>
                    <td>{vendor.services || "General logistics"}</td>
                    <td>
                      {vendor.email || vendor.phone ? (
                        <div className="space-y-1 text-sm">
                          {vendor.email ? (
                            <div className="flex items-center gap-2">
                              <Mail className="size-4 text-slate-400" />
                              <span>{vendor.email}</span>
                            </div>
                          ) : null}
                          {vendor.phone ? (
                            <div className="flex items-center gap-2">
                              <Phone className="size-4 text-slate-400" />
                              <span>{vendor.phone}</span>
                            </div>
                          ) : null}
                        </div>
                      ) : (
                        <span className="text-sm italic text-slate-400">
                          No contact details
                        </span>
                      )}
                    </td>
                    <td>{vendor.gstin || "Not configured"}</td>
                    <td>
                      <span
                        className={
                          vendor.status === "ACTIVE"
                            ? "inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold uppercase text-emerald-700"
                            : "inline-flex items-center rounded-full border border-slate-200 bg-slate-100 px-2.5 py-1 text-[11px] font-semibold uppercase text-slate-600"
                        }
                      >
                        {vendor.status || "ACTIVE"}
                      </span>
                    </td>
                    {canManageVendors ? (
                      <td className="text-right">
                        <DeleteRecordButton
                          recordId={vendor.id}
                          deleteAction={deleteVendorAction}
                          confirmMessage="Are you sure you want to delete this vendor?"
                          className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer shrink-0 transition-colors"
                        />
                      </td>
                    ) : null}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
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
