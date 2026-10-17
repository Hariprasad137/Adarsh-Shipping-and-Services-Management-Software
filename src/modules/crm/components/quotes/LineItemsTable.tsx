"use client";

import { WorkspaceDialogLayer } from "@/components/layout/workspace-dialog";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import type { UseFormReturn } from "react-hook-form";
import { useFieldArray } from "react-hook-form";
import { GripVertical, ImagePlus, Plus, Trash2, X } from "lucide-react";
import { createEmptyLineItem, taxes, tdsOptions, units } from "@/modules/crm/components/quotes/lib/mock-data";
import { formatMoney } from "@/modules/crm/components/quotes/lib/quote-calculations";
import type { QuoteFormValues } from "@/modules/crm/components/quotes/lib/types";
import { Button } from "@/components/ui/button";
import { ItemAutocomplete } from "@/modules/crm/components/quotes/ItemAutocomplete";
import { getCurrencies } from "@/lib/items/currency-store";
import { fetchAccountingItems } from "@/lib/items/accounting-item-client";
import type { ItemListItem } from "@/lib/items/types";

type LineItemsTableProps = {
  form: UseFormReturn<QuoteFormValues>;
};

type RowImageMap = Record<string, string | undefined>;

const selectClass =
  "h-9 w-full rounded-lg border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 px-2 text-xs text-slate-800 dark:text-slate-200 outline-none focus:border-(--frappe-primary)";
const numInputClass =
  "h-9 w-full rounded-lg border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 text-right text-xs text-slate-800 dark:text-slate-200 outline-none font-mono focus:border-(--frappe-primary)";

function resolveHsn(items: ItemListItem[], description: string, fallback?: string) {
  const matchedItem = items.find((item) => item.name.toLowerCase() === description.trim().toLowerCase());
  return matchedItem?.hsnSac || fallback || "";
}

export function LineItemRow({
  index,
  rowKey,
  remove,
  canRemove,
  form,
  items,
  onImageChange,
  imagePreview,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
  isDragTarget,
}: {
  index: number;
  rowKey: string;
  remove: (index: number) => void;
  canRemove: boolean;
  form: UseFormReturn<QuoteFormValues>;
  items: ItemListItem[];
  onImageChange: (rowKey: string, event: ChangeEvent<HTMLInputElement>) => void;
  imagePreview?: string;
  onDragStart: (index: number) => void;
  onDragOver: (index: number, event: React.DragEvent<HTMLTableRowElement>) => void;
  onDrop: (index: number) => void;
  onDragEnd: () => void;
  isDragTarget: boolean;
}) {
  const errors = form.formState.errors.lineItems?.[index];
  const amount = form.watch(`lineItems.${index}.amount`);
  const description = form.watch(`lineItems.${index}.description`) ?? "";
  const currency = form.watch(`lineItems.${index}.currency`) ?? "INR";
  const exchangeRate = form.watch(`lineItems.${index}.exchangeRate`) ?? 1.0;
  const hsnSac = form.watch(`lineItems.${index}.hsnSac`) ?? "";
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleCurrencyChange = (newCurrCode: string) => {
    form.setValue(`lineItems.${index}.currency`, newCurrCode);

    const matchedItem = items.find((i) => i.name === description);

    let rate = 1.0;
    let customPrice: number | null = null;

    const currenciesList = getCurrencies();
    const curInfo = currenciesList.find((c) => c.code === newCurrCode);
    if (curInfo) {
      rate = curInfo.exchangeRate;
    }

    if (matchedItem && matchedItem.priceList) {
      const priceListItem = matchedItem.priceList.find((pl) => pl.currency === newCurrCode);
      if (priceListItem) {
        rate = priceListItem.exchangeRate;
        if (priceListItem.customPrice !== undefined) {
          customPrice = priceListItem.customPrice;
        }
      }
    }

    form.setValue(`lineItems.${index}.exchangeRate`, rate);

    if (customPrice !== null) {
      form.setValue(`lineItems.${index}.rate`, customPrice);
    } else if (matchedItem) {
      form.setValue(`lineItems.${index}.rate`, parseFloat((matchedItem.rate / rate).toFixed(2)));
    }

    const qty = form.getValues(`lineItems.${index}.quantity`) ?? 0;
    const itemRate = form.getValues(`lineItems.${index}.rate`) ?? 0;
    form.setValue(`lineItems.${index}.amount`, qty * itemRate * rate);
  };

  const effectiveHsn = resolveHsn(items, description, hsnSac);

  return (
    <tr
      className={[
        "border-b border-slate-200/90 dark:border-slate-800 align-top transition-colors",
        isDragTarget ? "bg-(--frappe-primary-soft)" : "bg-white dark:bg-slate-900",
      ].join(" ")}
      onDragOver={(event) => onDragOver(index, event)}
      onDrop={() => onDrop(index)}
      onDragEnd={onDragEnd}
    >
      <td className="w-10 px-2 py-3 text-slate-400">
        <button
          type="button"
          draggable
          onDragStart={() => onDragStart(index)}
          className="rounded-md p-1 text-slate-400 transition-colors hover:bg-(--frappe-primary-soft) hover:text-(--frappe-primary) cursor-grab active:cursor-grabbing"
          aria-label={`Reorder item ${index + 1}`}
          title="Drag to reorder"
        >
          <GripVertical className="size-4" />
        </button>
      </td>
      <td className="min-w-65 px-2 py-2">
        <div className="flex items-start gap-2">
          <div className="shrink-0">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(event) => onImageChange(rowKey, event)}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex size-9 overflow-hidden items-center justify-center rounded-md border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-400 transition-colors hover:border-(--frappe-primary-soft-border) hover:bg-(--frappe-primary-soft) hover:text-(--frappe-primary)"
              aria-label="Upload item image"
              title="Upload item image"
            >
              {imagePreview ? (
                <Image src={imagePreview} alt="Item preview" width={36} height={36} unoptimized className="h-full w-full object-cover" />
              ) : (
                <ImagePlus className="size-4" />
              )}
            </button>
          </div>
          <div className="min-w-0 flex-1">
            <ItemAutocomplete
              value={description}
              onChange={(name) => {
                form.setValue(`lineItems.${index}.description`, name);
                form.setValue(`lineItems.${index}.hsnSac`, resolveHsn(items, name));
              }}
              onSelectItem={(item) => {
                form.setValue(`lineItems.${index}.description`, item.name);
                form.setValue(`lineItems.${index}.hsnSac`, item.hsnSac || "");

                let currentRate = item.rate;
                let exRate = 1.0;

                const currenciesList = getCurrencies();
                const curInfo = currenciesList.find((c) => c.code === currency);
                if (curInfo) {
                  exRate = curInfo.exchangeRate;
                }

                if (item.priceList) {
                  const priceListItem = item.priceList.find((pl) => pl.currency === currency);
                  if (priceListItem) {
                    exRate = priceListItem.exchangeRate;
                    if (priceListItem.customPrice !== undefined) {
                      currentRate = priceListItem.customPrice;
                    } else {
                      currentRate = parseFloat((item.rate / exRate).toFixed(2));
                    }
                  } else {
                    currentRate = parseFloat((item.rate / exRate).toFixed(2));
                  }
                } else {
                  currentRate = parseFloat((item.rate / exRate).toFixed(2));
                }

                form.setValue(`lineItems.${index}.exchangeRate`, exRate);
                form.setValue(`lineItems.${index}.rate`, currentRate);

                const qty = form.getValues(`lineItems.${index}.quantity`) ?? 0;
                form.setValue(`lineItems.${index}.amount`, qty * currentRate * exRate);

                if (item.usageUnit && (units as readonly string[]).includes(item.usageUnit)) {
                  form.setValue(`lineItems.${index}.unit`, item.usageUnit as typeof units[number]);
                }
              }}
              error={errors?.description?.message}
            />
            <input type="hidden" {...form.register(`lineItems.${index}.hsnSac`)} />
            <p className="mt-1 text-[11px] uppercase tracking-wide text-slate-500 dark:text-slate-400">
              HSN/SAC: <span className="font-medium text-slate-800 dark:text-slate-100">{effectiveHsn || "—"}</span>
            </p>
          </div>
        </div>
      </td>
      <td className="min-w-22.5 px-2 py-2">
        <select
          className={selectClass}
          value={currency}
          onChange={(e) => handleCurrencyChange(e.target.value)}
        >
          {getCurrencies().map((c) => (
            <option key={c.code} value={c.code}>
              {c.code}
            </option>
          ))}
        </select>
      </td>
      <td className="min-w-27.5 px-2 py-2">
        <input
          type="number"
          step="0.0001"
          className={numInputClass}
          disabled={currency === "INR"}
          value={exchangeRate}
          onChange={(e) => {
            const val = parseFloat(e.target.value) || 1.0;
            form.setValue(`lineItems.${index}.exchangeRate`, val);
            const qty = form.getValues(`lineItems.${index}.quantity`) ?? 0;
            const rateVal = form.getValues(`lineItems.${index}.rate`) ?? 0;
            form.setValue(`lineItems.${index}.amount`, qty * rateVal * val);
          }}
        />
      </td>
      <td className="min-w-25 px-2 py-2">
        <select
          className={selectClass}
          {...form.register(`lineItems.${index}.unit`)}
        >
          {units.map((unit) => (
            <option key={unit} value={unit}>
              {unit}
            </option>
          ))}
        </select>
      </td>
      <td className="min-w-22.5 px-2 py-2">
        <input
          type="number"
          min="0"
          step="0.01"
          className={numInputClass}
          {...form.register(`lineItems.${index}.quantity`, {
            valueAsNumber: true,
            onChange: (e) => {
              const qty = parseFloat(e.target.value) || 0;
              const rateVal = form.getValues(`lineItems.${index}.rate`) ?? 0;
              const xr = form.getValues(`lineItems.${index}.exchangeRate`) ?? 1.0;
              form.setValue(`lineItems.${index}.amount`, qty * rateVal * xr);
            },
          })}
        />
        {errors?.quantity ? <p className="mt-1 text-[11px] text-rose-600 dark:text-rose-400">{errors.quantity.message}</p> : null}
      </td>
      <td className="min-w-25 px-2 py-2">
        <input
          type="number"
          min="0"
          step="0.01"
          className={numInputClass}
          {...form.register(`lineItems.${index}.rate`, {
            valueAsNumber: true,
            onChange: (e) => {
              const r = parseFloat(e.target.value) || 0;
              const qty = form.getValues(`lineItems.${index}.quantity`) ?? 0;
              const xr = form.getValues(`lineItems.${index}.exchangeRate`) ?? 1.0;
              form.setValue(`lineItems.${index}.amount`, qty * r * xr);
            },
          })}
        />
        {errors?.rate ? <p className="mt-1 text-[11px] text-rose-600 dark:text-rose-400">{errors.rate.message}</p> : null}
      </td>
      <td className="min-w-27.5 px-2 py-2">
        <select
          className={selectClass}
          {...form.register(`lineItems.${index}.tax`)}
        >
          <option value="">Select a Tax</option>
          {taxes.map((tax) => (
            <option key={tax} value={tax}>
              {tax}
            </option>
          ))}
        </select>
      </td>
      <td className="min-w-27.5 px-2 py-2">
        <select
          className={selectClass}
          {...form.register(`lineItems.${index}.tds`)}
        >
          {tdsOptions.map((tds) => (
            <option key={tds} value={tds}>
              {tds}
            </option>
          ))}
        </select>
      </td>
      <td className="min-w-30 px-2 py-3 whitespace-nowrap text-right text-[13px] font-mono font-medium text-slate-800 dark:text-slate-100">
        ₹ {formatMoney(amount ?? 0)}
      </td>
      <td className="min-w-18 px-2 py-3">
        <div className="flex items-center justify-end">
          <button
            type="button"
            onClick={() => remove(index)}
            disabled={!canRemove}
            className="rounded p-1 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 disabled:cursor-not-allowed disabled:text-slate-300 dark:disabled:text-slate-700"
            aria-label="Remove row"
          >
            <Trash2 className="size-4" />
          </button>
        </div>
      </td>
    </tr>
  );
}

export function LineItemsTable({ form }: LineItemsTableProps) {
  const { fields, append, remove, move } = useFieldArray({
    control: form.control,
    name: "lineItems",
    keyName: "fieldId",
  });

  const [rowImages, setRowImages] = useState<RowImageMap>({});
  const [draggingIndex, setDraggingIndex] = useState<number | null>(null);
  const [dragTargetIndex, setDragTargetIndex] = useState<number | null>(null);
  const [bulkAddOpen, setBulkAddOpen] = useState(false);
  const [bulkAddText, setBulkAddText] = useState("");
  const [items, setItems] = useState<ItemListItem[]>([]);

  useEffect(() => {
    void fetchAccountingItems().then(setItems);
  }, []);

  const handleBulkAdd = () => {
    const lines = bulkAddText
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
    lines.forEach((description) => {
      append({ ...createEmptyLineItem(), description });
    });
    setBulkAddText("");
    setBulkAddOpen(false);
  };

  const handleImageChange = (rowKey: string, event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      setRowImages((current) => ({
        ...current,
        [rowKey]: typeof reader.result === "string" ? reader.result : current[rowKey],
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleRemove = (index: number) => {
    const rowKey = fields[index]?.fieldId;
    remove(index);
    if (rowKey) {
      setRowImages((current) => {
        const next = { ...current };
        delete next[rowKey];
        return next;
      });
    }
  };

  const resetDragState = () => {
    setDraggingIndex(null);
    setDragTargetIndex(null);
  };

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
        <div>
          <span className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">Commercial lines</span>
          <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100 mt-0.5">Line items and pricing</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Build the quote using itemized services, tax selection, currency, and quantity details.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            className="h-9"
            variant="default"
            size="sm"
            onClick={() => append(createEmptyLineItem())}
          >
            <Plus className="mr-1 size-4" />
            Add line
          </Button>
          <Button
            className="h-9"
            variant="outline"
            size="sm"
            onClick={() => setBulkAddOpen(true)}
          >
            <Plus className="mr-1 size-4" />
            Bulk add
          </Button>
        </div>
      </div>
      <div className="overflow-x-auto border border-slate-200/90 dark:border-slate-800 rounded-xl">
        <table className="min-w-320 w-full bg-white dark:bg-slate-900">
          <thead className="bg-slate-50/70 dark:bg-slate-800/40 text-left text-[11px] uppercase tracking-wide text-slate-500 dark:text-slate-400 whitespace-nowrap">
            <tr>
              <th className="w-10 px-2 py-3"></th>
              <th className="min-w-65 px-2 py-3">Item Details</th>
              <th className="min-w-22.5 px-2 py-3">Currency</th>
              <th className="min-w-25 px-2 py-3 text-right">Ex. Rate</th>
              <th className="min-w-25 px-2 py-3">Unit</th>
              <th className="min-w-22.5 px-2 py-3 text-right">Quantity</th>
              <th className="min-w-25 px-2 py-3 text-right">Rate</th>
              <th className="min-w-27.5 px-2 py-3">Tax</th>
              <th className="min-w-27.5 px-2 py-3">TDS</th>
              <th className="min-w-30 px-2 py-3 text-right">Amount (₹)</th>
              <th className="min-w-18 px-2 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {fields.map((field, index) => (
              <LineItemRow
                key={field.fieldId}
                index={index}
                rowKey={field.fieldId}
                remove={handleRemove}
                canRemove={fields.length > 1}
                form={form}
                items={items}
                onImageChange={handleImageChange}
                imagePreview={rowImages[field.fieldId]}
                onDragStart={(nextIndex) => {
                  setDraggingIndex(nextIndex);
                  setDragTargetIndex(nextIndex);
                }}
                onDragOver={(nextIndex, event) => {
                  event.preventDefault();
                  if (draggingIndex !== null && draggingIndex !== nextIndex) {
                    setDragTargetIndex(nextIndex);
                  }
                }}
                onDrop={(nextIndex) => {
                  if (draggingIndex !== null && draggingIndex !== nextIndex) {
                    move(draggingIndex, nextIndex);
                  }
                  resetDragState();
                }}
                onDragEnd={resetDragState}
                isDragTarget={draggingIndex !== null && dragTargetIndex === index && draggingIndex !== index}
              />
            ))}
          </tbody>
        </table>
      </div>
      {bulkAddOpen ? (
        <WorkspaceDialogLayer
          open
          onClose={() => setBulkAddOpen(false)}
          size="compact"
          labelledBy="bulk-add-line-items-title"
        >
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl shadow-xl overflow-hidden flex flex-col">
            <div className="flex items-center justify-between p-4 border-b border-slate-200/90 dark:border-slate-800">
              <span id="bulk-add-line-items-title" className="font-bold text-xs text-slate-800 dark:text-slate-100 uppercase tracking-wider">
                Bulk add line items
              </span>
              <button
                type="button"
                onClick={() => setBulkAddOpen(false)}
                className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
              >
                <X className="size-4" />
              </button>
            </div>
            <div className="p-5 space-y-2">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Enter one item description per line. Each line becomes a new line item, which you can
                then fill in with rate, quantity, tax, etc.
              </p>
              <textarea
                value={bulkAddText}
                onChange={(event) => setBulkAddText(event.target.value)}
                rows={8}
                placeholder={"Ocean freight charges\nTerminal handling charges\nCustoms clearance fee"}
                className="w-full rounded-lg border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-800 dark:text-slate-200 focus:outline-none focus:border-(--frappe-primary) resize-y"
              />
            </div>
            <div className="flex justify-end gap-2 p-4 border-t border-slate-200/90 dark:border-slate-800">
              <button
                onClick={() => setBulkAddOpen(false)}
                className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-lg text-sm font-semibold transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleBulkAdd}
                className="px-4 py-2 bg-(--frappe-primary) hover:bg-(--frappe-primary-hover) text-white rounded-lg text-sm font-semibold shadow-sm transition-colors"
              >
                Add lines
              </button>
            </div>
          </div>
        </WorkspaceDialogLayer>
      ) : null}
    </div>
  );
}
