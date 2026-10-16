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
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";

type Category = { id: string; name: string; description: string; faqCount: number };

export function HelpdeskSettingsClient({ initialCategories }: { initialCategories: Category[] }) {
  const router = useRouter();
  const [categories, setCategories] = useState(initialCategories);
  const [editing, setEditing] = useState<{ id: string | null; name: string; description: string } | null>(null);
  const [saving, setSaving] = useState(false);

  async function save() {
    if (!editing) return;
    if (!editing.name.trim()) {
      toast.error("Category name is required");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(editing.id ? `/api/hrms/helpdesk/categories/${editing.id}` : "/api/hrms/helpdesk/categories", {
        method: editing.id ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: editing.name, description: editing.description }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error?.message ?? body.error ?? "Failed to save category");
      }
      toast.success(editing.id ? "Category updated" : "Category added");
      setEditing(null);
      router.refresh();
      const refreshed: { id: string; name: string; description: string | null; _count?: { faqs: number } }[] = await fetch(
        "/api/hrms/helpdesk/categories",
      ).then((r) => r.json());
      setCategories(refreshed.map((c) => ({ id: c.id, name: c.name, description: c.description ?? "", faqCount: c._count?.faqs ?? 0 })));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to save category");
    } finally {
      setSaving(false);
    }
  }

  async function remove(id: string) {
    if (!confirm("Remove this category?")) return;
    try {
      const res = await fetch(`/api/hrms/helpdesk/categories/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error?.message ?? body.error ?? "Failed to delete");
      }
      setCategories((prev) => prev.filter((c) => c.id !== id));
      toast.success("Category removed");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to delete");
    }
  }

  return (
    <div className="space-y-4">
      <OperationalDataTable>
        <OperationalDataTableHeader
          eyebrow="Settings → Helpdesk"
          title="Ticket Categories"
          description="Employees pick one of these when raising a helpdesk ticket. At least one category is required before anyone can submit a ticket."
          actions={<Button onClick={() => setEditing({ id: null, name: "", description: "" })}>Add Category</Button>}
        />
        <OperationalDataTableWrap>
          <OperationalTable>
            <thead>
              <tr>
                <OperationalTableHead>Name</OperationalTableHead>
                <OperationalTableHead>Description</OperationalTableHead>
                <OperationalTableHead>FAQs</OperationalTableHead>
                <OperationalTableHead />
              </tr>
            </thead>
            <tbody>
              {categories.length === 0 ? (
                <OperationalTableEmpty colSpan={4}>No categories added yet — employees can&apos;t raise tickets until one exists.</OperationalTableEmpty>
              ) : (
                categories.map((c) => (
                  <tr key={c.id}>
                    <OperationalTableCell className="font-medium text-slate-900 dark:text-slate-100">{c.name}</OperationalTableCell>
                    <OperationalTableCell>{c.description || "—"}</OperationalTableCell>
                    <OperationalTableCell>{c.faqCount}</OperationalTableCell>
                    <OperationalTableCell>
                      <div className="flex items-center gap-1">
                        <OperationalRowAction aria-label={`Edit ${c.name}`} onClick={() => setEditing({ id: c.id, name: c.name, description: c.description })}>
                          <Pencil size={14} />
                        </OperationalRowAction>
                        <OperationalRowAction aria-label={`Delete ${c.name}`} onClick={() => remove(c.id)}>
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
        eyebrow="Settings → Helpdesk"
        title={editing?.id ? "Edit Category" : "Add Category"}
        size="compact"
        footer={
          <Button onClick={save} disabled={saving}>
            {saving ? "Saving…" : "Save"}
          </Button>
        }
      >
        {editing && (
          <div className="space-y-4">
            <div className="space-y-1">
              <Label htmlFor="category-name">Name</Label>
              <Input id="category-name" value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="category-description">Description</Label>
              <Textarea id="category-description" value={editing.description} onChange={(e) => setEditing({ ...editing, description: e.target.value })} rows={3} />
            </div>
          </div>
        )}
      </WorkspaceDialog>
    </div>
  );
}
