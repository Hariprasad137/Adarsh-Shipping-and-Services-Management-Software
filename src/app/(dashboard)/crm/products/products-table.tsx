"use client";

import { useState } from "react";
import { Package } from "lucide-react";
import { deleteProductAction } from "@/modules/crm/actions";
import { DeleteRecordButton } from "@/modules/crm/components/delete-record-button";
import { EditProductButton } from "@/modules/crm/components/edit-product-button";
import { ListPagination, paginate } from "@/components/data-display/list-pagination";
import type { listProducts } from "@/modules/crm/service";

type Product = Awaited<ReturnType<typeof listProducts>>[number];

export function ProductsTable({ products }: { products: Product[] }) {
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(25);

  const { totalPages, currentPage, paginated } = paginate(products, page, rowsPerPage);

  if (products.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-6 text-center">
        <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-2">
          <Package size={20} className="text-slate-400" />
        </div>
        <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
          No items found in the service catalog.
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="divide-y divide-slate-100 dark:divide-slate-800">
        {paginated.map((product) => (
          <div key={product.id} className="flex items-center justify-between gap-4 py-4">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="block truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {product.name}
                </span>
                <span className="shrink-0 inline-block px-1.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wide bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                  {product.sku}
                </span>
              </div>
              <span className="mt-0.5 block text-xs text-slate-500 dark:text-slate-400">
                Category: {product.category || "General"} • Tax: {product.taxPercent}% GST
              </span>
              {product.description && (
                <p className="mt-1 truncate text-xs text-slate-500 dark:text-slate-400">
                  {product.description}
                </p>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-4">
              <div className="text-right">
                <span className="block text-sm font-bold text-(--frappe-primary)">
                  ₹{product.price.toLocaleString("en-IN")}
                </span>
              </div>
              <div className="flex items-center gap-1">
                <EditProductButton product={product} />
                <DeleteRecordButton
                  recordId={product.id}
                  deleteAction={deleteProductAction}
                  confirmMessage="Are you sure you want to delete this product?"
                  className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer shrink-0 transition-colors"
                />
              </div>
            </div>
          </div>
        ))}
      </div>
      <ListPagination
        page={currentPage}
        totalPages={totalPages}
        totalItems={products.length}
        rowsPerPage={rowsPerPage}
        onPageChange={setPage}
        onRowsPerPageChange={(value) => {
          setRowsPerPage(value);
          setPage(1);
        }}
        itemLabel="catalog items"
      />
    </>
  );
}
