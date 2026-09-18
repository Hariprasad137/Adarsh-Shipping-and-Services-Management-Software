"use client";

import { CrmInput, CrmTextarea } from "@/modules/crm/components";

import { NativeSelect } from "@/components/ui/native-select";
import React from "react";
import type { UseFormReturn } from "react-hook-form";
import type { ItemFormSchema } from "@/lib/items/validation";

const SALES_ACCOUNTS = [
  "Sales",
  "Service Revenue",
  "Freight Income",
  "Customs Clearance Income",
  "Agency Income",
];

const inputCls =
  "w-full px-3 py-1.5 text-sm border border-[var(--frappe-border)] rounded focus:outline-none focus:border-[var(--frappe-primary)] focus:ring-1 focus:ring-[var(--frappe-primary)]/20 text-[var(--frappe-text)] placeholder-[var(--frappe-text-muted)] h-[34px]";

const selectCls =
  "w-full px-3 py-1.5 text-sm border border-[var(--frappe-border)] rounded focus:outline-none focus:border-[var(--frappe-primary)] text-[var(--frappe-text)] bg-[var(--frappe-surface)] h-[34px]";

interface FieldRowProps {
  label: string;
  required?: boolean;
  id: string;
  error?: string;
  children: React.ReactNode;
}

function FieldRow({ label, required, id, error, children }: FieldRowProps) {
  return (
    <div className="flex items-start gap-4">
      <label htmlFor={id} className="w-36 flex-shrink-0 text-xs font-medium text-[var(--frappe-text)] pt-1.5">
        {label}
        {required && <span className="text-[var(--frappe-danger)]"> *</span>}
      </label>
      <div className="flex-1 min-w-0">
        {children}
        {error && (
          <p className="mt-1 text-xs text-[var(--frappe-danger)]" role="alert">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}

interface ItemSalesInfoSectionProps {
  form: UseFormReturn<ItemFormSchema, unknown, ItemFormSchema>;
}

export function ItemSalesInfoSection({ form }: ItemSalesInfoSectionProps) {
  const {
    register,
    formState: { errors },
  } = form;

  return (
    <div className="space-y-4">
      <h3 className="mnx-form-section-heading mnx-form-section-heading--bordered">
        Sales Information
      </h3>

      <FieldRow label="Selling Price" id="item-selling-price" error={errors.sellingPrice?.message}>
        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-[var(--frappe-text-muted)] font-medium select-none">
            ₹
          </span>
          <CrmInput
            id="item-selling-price"
            type="number"
            step="0.01"
            min="0"
            placeholder="0.00"
            className={`${inputCls} pl-7`}
            {...register("sellingPrice")}
          />
        </div>
      </FieldRow>

      <FieldRow
        label="Sales Account"
        required
        id="item-sales-account"
        error={errors.salesAccount?.message}
      >
        <NativeSelect id="item-sales-account" className={selectCls} {...register("salesAccount")}>
          <option value="">— Select account —</option>
          {SALES_ACCOUNTS.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </NativeSelect>
      </FieldRow>

      <FieldRow label="Description" id="item-sales-desc" error={errors.salesDescription?.message}>
        <CrmTextarea
          id="item-sales-desc"
          rows={3}
          placeholder="Add a description for sales..."
          className="w-full px-3 py-2 text-sm border border-[var(--frappe-border)] rounded focus:outline-none focus:border-[var(--frappe-primary)] focus:ring-1 focus:ring-[var(--frappe-primary)]/20 text-[var(--frappe-text)] placeholder-[var(--frappe-text-muted)] resize-none"
          {...register("salesDescription")}
        />
      </FieldRow>
    </div>
  );
}
