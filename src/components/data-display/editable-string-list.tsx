"use client";

import { Trash2, Plus } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

/**
 * Editable list of free-text rows (reasons, on-duty types, policy names) —
 * the pattern Zoho People repeats across its settings sub-pages wherever an
 * admin curates a dropdown's options.
 */
export function EditableStringList({
  items,
  onChange,
  addLabel = "Add item",
  itemAriaLabel = "Item",
}: {
  items: string[];
  onChange: (items: string[]) => void;
  addLabel?: string;
  itemAriaLabel?: string;
}) {
  function updateAt(index: number, value: string) {
    onChange(items.map((item, i) => (i === index ? value : item)));
  }
  function removeAt(index: number) {
    onChange(items.filter((_, i) => i !== index));
  }

  return (
    <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/30 p-3 space-y-2 max-w-md">
      {items.map((item, i) => (
        <div key={i} className="flex items-center gap-2">
          <Input value={item} onChange={(e) => updateAt(i, e.target.value)} aria-label={`${itemAriaLabel} ${i + 1}`} />
          <Button type="button" variant="ghost" mode="icon" aria-label={`Remove ${itemAriaLabel.toLowerCase()} ${i + 1}`} onClick={() => removeAt(i)}>
            <Trash2 size={14} />
          </Button>
        </div>
      ))}
      <Button type="button" variant="link" size="xs" className="h-auto p-0 inline-flex items-center gap-1" onClick={() => onChange([...items, ""])}>
        <Plus size={12} /> {addLabel}
      </Button>
    </div>
  );
}
