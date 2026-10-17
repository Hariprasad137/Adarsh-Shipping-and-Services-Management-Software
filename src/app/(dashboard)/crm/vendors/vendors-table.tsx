"use client";

import { useState } from "react";
import { Search, Phone, Mail } from "lucide-react";
import { deleteVendorAction } from "@/modules/crm/actions";
import { DeleteRecordButton } from "@/modules/crm/components/delete-record-button";
import { ListPagination, paginate } from "@/components/data-display/list-pagination";
import type { listVendors } from "@/modules/crm/service";

type Vendor = Awaited<ReturnType<typeof listVendors>>[number];

export function VendorsTable({ vendors }: { vendors: Vendor[] }) {
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(25);

  const { totalPages, currentPage, paginated } = paginate(vendors, page, rowsPerPage);

  if (vendors.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-6 text-center">
        <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-2">
          <Search size={20} className="text-slate-400" />
        </div>
        <p className="text-xs font-medium text-slate-700 dark:text-slate-300">No vendors found.</p>
      </div>
    );
  }

  return (
    <>
      <div className="divide-y divide-slate-100 dark:divide-slate-800">
        {paginated.map((vendor) => (
          <div key={vendor.id} className="py-4 flex items-center justify-between gap-4">
            <div className="min-w-0 flex-1">
              <span className="font-semibold text-slate-900 dark:text-slate-100 text-sm block truncate">
                {vendor.name}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400 block mt-0.5">
                Contact: {vendor.contactName || "None"} • Services: {vendor.services || "General logistics"}
              </span>
              <div className="flex gap-4 text-[11px] text-slate-500 dark:text-slate-400 mt-1.5">
                {vendor.email && (
                  <span className="flex items-center gap-1">
                    <Mail size={12} /> {vendor.email}
                  </span>
                )}
                {vendor.phone && (
                  <span className="flex items-center gap-1">
                    <Phone size={12} /> {vendor.phone}
                  </span>
                )}
              </div>
            </div>
            <DeleteRecordButton
              recordId={vendor.id}
              deleteAction={deleteVendorAction}
              confirmMessage="Are you sure you want to delete this vendor?"
              className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer shrink-0 transition-colors"
            />
          </div>
        ))}
      </div>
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
    </>
  );
}
