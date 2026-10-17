"use client";

import { Mail, Phone } from "lucide-react";
import { DeleteRecordButton } from "@/modules/crm/components/delete-record-button";
import { deleteVendorAction } from "@/modules/crm/actions";
import { ListPagination, paginate } from "@/components/data-display/list-pagination";
import { useState } from "react";

interface Vendor {
  id: string;
  name: string;
  contactName: string | null;
  services: string | null;
  email: string | null;
  phone: string | null;
  gstin: string | null;
  status: string | null;
}

export function VendorMasterTable({
  vendors,
  search,
  canManageVendors,
}: {
  vendors: Vendor[];
  search: string;
  canManageVendors: boolean;
}) {
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(25);
  const { totalPages, currentPage, paginated } = paginate(vendors, page, rowsPerPage);

  return (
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
            paginated.map((vendor) => (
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
      {vendors.length > 0 ? (
        <div className="px-4 py-3 border-t border-slate-100 dark:border-slate-800">
          <ListPagination
            page={currentPage}
            totalPages={totalPages}
            totalItems={vendors.length}
            rowsPerPage={rowsPerPage}
            onPageChange={setPage}
            onRowsPerPageChange={(value) => {
              setRowsPerPage(value);
              setPage(1);
            }}
            itemLabel="vendors"
          />
        </div>
      ) : null}
    </div>
  );
}
