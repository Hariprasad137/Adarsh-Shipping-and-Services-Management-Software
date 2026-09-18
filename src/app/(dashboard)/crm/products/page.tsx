import { redirect } from "next/navigation";
import { AlertTriangle, Search, Package, Save } from "lucide-react";
import { getSession } from "@/lib/auth";
import { listProducts } from "@/modules/crm/service";
import { requirePermission } from "@/lib/rbac";
import { createProductAction, deleteProductAction } from "@/modules/crm/actions";
import { DeleteRecordButton } from "@/modules/crm/components/delete-record-button";
import { EditProductButton } from "@/modules/crm/components/edit-product-button";

interface SearchParams {
  search?: string;
}

const fieldClass =
  "w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-(--frappe-primary-soft-border) focus:border-(--frappe-primary) transition-colors";

const labelClass = "block text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-1";

export default async function CrmProductsPage({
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
    await requirePermission(session.user.id, "crm.access");
  } catch {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-10 flex flex-col items-center text-center">
        <AlertTriangle size={22} className="text-amber-500 mb-2" />
        <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">Access restricted</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          You do not have permission to view CRM products.
        </p>
      </div>
    );
  }

  const awaitedParams = await searchParams;
  const search = awaitedParams.search || "";

  const products = await listProducts(orgId, { search });

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3 lg:items-start">
      <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-5 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider">
              Product Catalog
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Reusable catalog items available for quotes and invoices.
            </p>
          </div>
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 shrink-0">
            {products.length} items
          </span>
        </div>

        <form method="GET" className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            name="search"
            defaultValue={search}
            placeholder="Search catalog by name or SKU..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-(--frappe-primary-soft-border) focus:border-(--frappe-primary) transition-colors"
          />
        </form>

        {products.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-6 text-center">
            <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-2">
              <Package size={20} className="text-slate-400" />
            </div>
            <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
              No items found in the service catalog.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {products.map((product) => (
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
        )}
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-5">
        <div className="mb-4 flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
          <Package size={16} className="text-(--frappe-primary)" />
          <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider">
            Add New Service Item
          </h3>
        </div>

        <form
          action={async (fd) => {
            "use server";
            await createProductAction(fd);
          }}
          className="space-y-4"
        >
          <div>
            <label className={labelClass} htmlFor="product-name">
              Product Name
            </label>
            <input
              id="product-name"
              type="text"
              name="name"
              placeholder="e.g. FCL 20ft Ocean Freight"
              className={fieldClass}
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass} htmlFor="product-sku">
                SKU / Code
              </label>
              <input
                id="product-sku"
                type="text"
                name="sku"
                placeholder="e.g. FRT-FCL-20"
                className={fieldClass}
                required
              />
            </div>
            <div>
              <label className={labelClass} htmlFor="product-category">
                Category
              </label>
              <input
                id="product-category"
                type="text"
                name="category"
                placeholder="e.g. Ocean Freight"
                className={fieldClass}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass} htmlFor="product-price">
                Base Price (INR)
              </label>
              <input
                id="product-price"
                type="number"
                name="price"
                placeholder="e.g. 45000"
                className={fieldClass}
                required
              />
            </div>
            <div>
              <label className={labelClass} htmlFor="product-tax">
                GST Rate (%)
              </label>
              <select id="product-tax" name="taxPercent" defaultValue="18" className={`${fieldClass} appearance-none`}>
                <option value="0">0%</option>
                <option value="5">5%</option>
                <option value="12">12%</option>
                <option value="18">18% GST</option>
                <option value="28">28%</option>
              </select>
            </div>
          </div>
          <div>
            <label className={labelClass} htmlFor="product-description">
              Description
            </label>
            <textarea
              id="product-description"
              name="description"
              placeholder="Log service details..."
              rows={3}
              className={fieldClass}
            />
          </div>
          <input type="hidden" name="active" value="true" />
          <button
            type="submit"
            className="w-full flex items-center justify-center gap-1.5 py-2.5 bg-(--frappe-primary) hover:bg-(--frappe-primary-hover) text-white font-semibold text-sm rounded-xl shadow-sm transition-colors"
          >
            <Save size={14} />
            <span>Save Product Item</span>
          </button>
        </form>
      </div>
    </div>
  );
}
