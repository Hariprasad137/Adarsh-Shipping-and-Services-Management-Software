"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Trash2 } from "lucide-react";
import { toast } from "@/modules/notifications/client";
import {
  OperationalDataTable,
  OperationalDataTableHeader,
  OperationalDataTableWrap,
  OperationalTable,
  OperationalTableCell,
  OperationalTableEmpty,
  OperationalTableHead,
  OperationalRowAction,
} from "@/components/data-display/operational-data-table";
import { WorkspaceDialog } from "@/components/layout/workspace-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NeonCheckbox } from "@/components/ui/neon-checkbox";
import type { ModuleListItem } from "@/lib/module-list-settings";

/**
 * Generic CRUD list page for the Zoho-parity "Configuration" sub-pages that
 * are named-record lists (Pay Period, Hourly Permission, Remote Work
 * Policy, Break). Each caller supplies its own column renderers and form
 * body for `config`; this owns the list/add/edit/delete plumbing against
 * one `/api/.../route.ts` built on src/lib/module-list-settings.ts.
 */
export function ModuleListSettingsPage<T>({
  eyebrow,
  title,
  description,
  apiBase,
  addLabel,
  nameLabel = "Name",
  columns,
  renderForm,
  defaultConfig,
  initialItems,
}: {
  eyebrow: string;
  title: string;
  description: string;
  apiBase: string;
  addLabel: string;
  nameLabel?: string;
  columns: { header: string; render: (item: ModuleListItem<T>) => React.ReactNode }[];
  renderForm: (value: T, onChange: (value: T) => void) => React.ReactNode;
  defaultConfig: () => T;
  initialItems: ModuleListItem<T>[];
}) {
  const router = useRouter();
  const [items, setItems] = useState(initialItems);
  const [editing, setEditing] = useState<{ id: string | null; name: string; enabled: boolean; config: T } | null>(null);
  const [saving, setSaving] = useState(false);

  function openCreate() {
    setEditing({ id: null, name: "", enabled: true, config: defaultConfig() });
  }
  function openEdit(item: ModuleListItem<T>) {
    setEditing({ id: item.id, name: item.name, enabled: item.enabled, config: item.config });
  }

  async function save() {
    if (!editing) return;
    if (!editing.name.trim()) {
      toast.error("Name is required");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(editing.id ? `${apiBase}/${editing.id}` : apiBase, {
        method: editing.id ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: editing.name, enabled: editing.enabled, config: editing.config }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error?.message ?? body.error ?? "Failed to save");
      }
      toast.success(editing.id ? "Updated" : "Added");
      setEditing(null);
      router.refresh();
      const refreshed = await fetch(apiBase).then((r) => r.json());
      setItems(refreshed.data ?? refreshed);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  }

  async function remove(id: string) {
    if (!confirm("Remove this entry?")) return;
    try {
      const res = await fetch(`${apiBase}/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete");
      setItems((prev) => prev.filter((i) => i.id !== id));
      toast.success("Removed");
      router.refresh();
    } catch {
      toast.error("Failed to delete");
    }
  }

  return (
    <div className="space-y-4">
      <OperationalDataTable>
        <OperationalDataTableHeader
          eyebrow={eyebrow}
          title={title}
          description={description}
          actions={<Button onClick={openCreate}>{addLabel}</Button>}
        />
        <OperationalDataTableWrap>
          <OperationalTable>
            <thead>
              <tr>
                <OperationalTableHead>{nameLabel}</OperationalTableHead>
                {columns.map((c) => (
                  <OperationalTableHead key={c.header}>{c.header}</OperationalTableHead>
                ))}
                <OperationalTableHead>Status</OperationalTableHead>
                <OperationalTableHead />
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <OperationalTableEmpty colSpan={columns.length + 3}>No entries added yet.</OperationalTableEmpty>
              ) : (
                items.map((item) => (
                  <tr key={item.id}>
                    <OperationalTableCell className="font-medium text-slate-900 dark:text-slate-100">{item.name}</OperationalTableCell>
                    {columns.map((c) => (
                      <OperationalTableCell key={c.header}>{c.render(item)}</OperationalTableCell>
                    ))}
                    <OperationalTableCell>{item.enabled ? "Enabled" : "Disabled"}</OperationalTableCell>
                    <OperationalTableCell>
                      <div className="flex items-center gap-1">
                        <OperationalRowAction aria-label={`Edit ${item.name}`} onClick={() => openEdit(item)}>
                          <Pencil size={14} />
                        </OperationalRowAction>
                        <OperationalRowAction aria-label={`Delete ${item.name}`} onClick={() => remove(item.id)}>
                          <Trash2 size={14} />
                        </OperationalRowAction>
                      </div>
                    </OperationalTableCell>
                  </tr>
                ))
              )}
            </tbody>
          </OperationalTable>
        </OperationalDataTableWrap>
      </OperationalDataTable>

      <WorkspaceDialog
        open={editing !== null}
        onClose={() => setEditing(null)}
        eyebrow={eyebrow}
        title={editing?.id ? `Edit ${title}` : addLabel}
        size="default"
        footer={
          <Button onClick={save} disabled={saving}>
            {saving ? "Saving…" : "Save"}
          </Button>
        }
      >
        {editing && (
          <div className="space-y-4">
            <div className="space-y-1">
              <Label htmlFor="item-name">{nameLabel}</Label>
              <Input id="item-name" value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} />
            </div>
            {renderForm(editing.config, (config) => setEditing({ ...editing, config }))}
            <NeonCheckbox
              id="item-enabled"
              checked={editing.enabled}
              onChange={(e) => setEditing({ ...editing, enabled: e.target.checked })}
              label="Enabled"
            />
          </div>
        )}
      </WorkspaceDialog>
    </div>
  );
}
