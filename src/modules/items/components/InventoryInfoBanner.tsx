import { CrmButton } from "@/modules/crm/components";
import React from "react";
import { Info } from "lucide-react";

export function InventoryInfoBanner() {
  return (
    <div className="flex gap-3 bg-(--frappe-primary-soft) border border-(--frappe-primary-soft-border) rounded-lg px-4 py-3 text-xs text-(--frappe-primary-strong)">
      <Info size={15} className="flex-shrink-0 mt-0.5 text-(--frappe-primary-strong)" />
      <div>
        <p className="font-medium">Do you want to keep track of this item?</p>
        <p className="mt-0.5 text-(--frappe-primary-strong)">
          Enable Inventory to view its stock based on the sales and purchase transactions you record for it.
          Go to Settings &gt; Preferences &gt; Items and enable inventory.{" "}
          <CrmButton type="button" className="text-(--frappe-primary) hover:underline font-medium">
            Enable Inventory
          </CrmButton>
        </p>
      </div>
    </div>
  );
}
