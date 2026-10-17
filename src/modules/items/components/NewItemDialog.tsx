"use client";

import { CrmDialog } from "@/modules/crm/components";

import React, { useState, useEffect, useCallback } from "react";
import { useForm } from "react-hook-form";
import type { Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "@/modules/notifications/client";

import { itemFormSchema, type ItemFormSchema } from "@/lib/items/validation";
import type { ItemListItem } from "@/lib/items/types";
import {
  createAccountingItemRequest,
  updateAccountingItemRequest,
} from "@/lib/items/accounting-item-client";
import { InventoryInfoBanner } from "@/modules/items/components/InventoryInfoBanner";
import { ItemPrimaryInfoSection } from "@/modules/items/components/ItemPrimaryInfoSection";
import { ItemSalesInfoSection } from "@/modules/items/components/ItemSalesInfoSection";
import { ItemPriceListSection } from "@/modules/items/components/ItemPriceListSection";
import { ItemPurchaseInfoSection } from "@/modules/items/components/ItemPurchaseInfoSection";
import { ItemInventorySection } from "@/modules/items/components/ItemInventorySection";
import { ItemLogisticsFieldsSection } from "@/modules/items/components/ItemLogisticsFieldsSection";
import { Button } from "@/components/ui/button";

interface NewItemDialogProps {
  open: boolean;
  onClose: () => void;
  onSaveSuccess: (newItem: ItemListItem) => void;
  initialName?: string;
  itemToEdit?: ItemListItem;
}

const DEFAULT_VALUES: ItemFormSchema = {
  name: "",
  salesInformation: true,
  type: "Service",
  unit: "",
  sku: "",
  hsnSac: "",
  taxPreference: "Taxable",
  taxRate: "",
  exemptionReason: "",
  sellingPrice: 0,
  salesAccount: "Sales",
  salesDescription: "",
  purchaseInformation: false,
  costPrice: 0,
  purchaseAccount: "",
  purchaseDescription: "",
  inventoryTracking: false,
  openingStock: 0,
  reorderPoint: 0,
  chargeCategory: "",
  applicableFor: "",
  defaultContainerType: "",
  priceList: [],
  priceListAuto: true,
};

export function NewItemDialog({ open, onClose, onSaveSuccess, initialName = "", itemToEdit }: NewItemDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<ItemFormSchema, unknown, ItemFormSchema>({
    resolver: zodResolver(itemFormSchema) as Resolver<ItemFormSchema>,
    defaultValues: DEFAULT_VALUES,
  });

  const getInitialValues = useCallback((): ItemFormSchema => {
    if (itemToEdit) {
      return {
        name: itemToEdit.name,
        salesInformation: itemToEdit.salesInformation ?? true,
        type: itemToEdit.type,
        unit: itemToEdit.usageUnit || "",
        sku: itemToEdit.sku || "",
        hsnSac: itemToEdit.hsnSac || "",
        taxPreference: itemToEdit.taxPreference,
        taxRate: "", 
        exemptionReason: "",
        sellingPrice: itemToEdit.rate,
        salesAccount: "Sales",
        salesDescription: itemToEdit.description || "",
        purchaseInformation: itemToEdit.purchaseRate > 0,
        costPrice: itemToEdit.purchaseRate,
        purchaseAccount: "Cost of Goods Sold",
        purchaseDescription: itemToEdit.purchaseDescription || "",
        inventoryTracking: false,
        openingStock: 0,
        reorderPoint: 0,
        chargeCategory: "",
        applicableFor: "",
        defaultContainerType: "",
        priceList: itemToEdit.priceList || [],
        priceListAuto: itemToEdit.priceListAuto ?? true,
      };
    }
    return {
      ...DEFAULT_VALUES,
      name: initialName,
    };
  }, [initialName, itemToEdit]);

  useEffect(() => {
    if (open) {
      form.reset(getInitialValues());
    }
  }, [open, form, getInitialValues]);

  const handleSave = form.handleSubmit(async (data) => {
    setIsSubmitting(true);
    try {
      const saved = itemToEdit
        ? await updateAccountingItemRequest(itemToEdit.id, data)
        : await createAccountingItemRequest(data);

      toast.success(itemToEdit ? "Item updated" : `"${data.name}" added to Items master`);
      onSaveSuccess(saved);
      onClose();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to save item");
    } finally {
      setIsSubmitting(false);
    }
  });

  return (
    <CrmDialog
      open={open}
      onClose={onClose}
      title={itemToEdit ? "Edit item" : "New item"}
      description="Maintain commercial, inventory, purchasing, and logistics settings."
      size="wide"
      footer={
        <div className="flex justify-end gap-3">
          <Button
            variant="outline"
            onClick={onClose}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={isSubmitting}>
            {isSubmitting ? "Saving..." : "Save"}
          </Button>
        </div>
      }
    >
        <div className="space-y-6">
          <InventoryInfoBanner />

          {/* Primary info card */}
          <div className="bg-[var(--frappe-surface)] border border-[var(--frappe-border)] rounded p-6">
            <ItemPrimaryInfoSection form={form} />
          </div>

          {/* Sales info card */}
          <div className="bg-[var(--frappe-surface)] border border-[var(--frappe-border)] rounded p-6">
            <ItemSalesInfoSection form={form} />
          </div>

          {/* Price List card */}
          <div className="bg-[var(--frappe-surface)] border border-[var(--frappe-border)] rounded p-6">
            <ItemPriceListSection form={form} />
          </div>

          {/* Purchase info card */}
          <div className="bg-[var(--frappe-surface)] border border-[var(--frappe-border)] rounded p-6">
            <ItemPurchaseInfoSection form={form} />
          </div>

          {/* Inventory card */}
          <div className="bg-[var(--frappe-surface)] border border-[var(--frappe-border)] rounded p-6">
            <ItemInventorySection form={form} />
          </div>

          {/* Logistics card */}
          <div className="bg-[var(--frappe-surface)] border border-[var(--frappe-border)] rounded p-6">
            <ItemLogisticsFieldsSection form={form} />
          </div>
        </div>
    </CrmDialog>
  );
}
