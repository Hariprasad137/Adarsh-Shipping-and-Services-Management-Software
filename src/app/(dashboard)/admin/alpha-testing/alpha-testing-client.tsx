"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bot, Plus } from "lucide-react";
import {
  AdminBadge,
  AdminButton,
  AdminEmptyTableRow,
  AdminInput,
  AdminPanel,
  AdminPanelHeader,
  AdminSelect,
  AdminTable,
  AdminTextarea,
} from "@/modules/admin/components/admin-workspace";
import {
  ALPHA_TEST_CATEGORIES,
  ALPHA_TEST_PRIORITIES,
  ALPHA_TEST_SEVERITIES,
} from "@/modules/alpha-testing/constants";

type ThreadRow = {
  id: string;
  title: string;
  category: string;
  priority: string;
  severity: string;
  status: string;
  module: string | null;
  reporter: string;
  reporterIsAgent: boolean;
  assignee: string | null;
  commentCount: number;
  createdAt: string;
};

function statusVariant(status: string) {
  if (status === "VERIFIED" || status === "CLOSED") return "success" as const;
  if (status === "OPEN" || status === "REOPENED") return "warning" as const;
  if (status === "IN_PROGRESS" || status === "READY_FOR_VERIFICATION") return "accent" as const;
  return "neutral" as const;
}

export function AlphaTestingClient({
  initialThreads,
  canManage,
}: {
  initialThreads: ThreadRow[];
  canManage: boolean;
}) {
  const router = useRouter();
  const threads = initialThreads;
  const [showForm, setShowForm] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [formError, setFormError] = useState<string | null>(null);

  function submitThread(formData: FormData) {
    setFormError(null);
    startTransition(async () => {
      const res = await fetch("/api/admin/alpha-testing/threads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: formData.get("title"),
          description: formData.get("description"),
          category: formData.get("category"),
          priority: formData.get("priority"),
          severity: formData.get("severity"),
          module: formData.get("module") || undefined,
          reproSteps: formData.get("reproSteps") || undefined,
          expectedBehavior: formData.get("expectedBehavior") || undefined,
          actualBehavior: formData.get("actualBehavior") || undefined,
        }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setFormError(body.error ?? "Unable to create thread.");
        return;
      }
      setShowForm(false);
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <AdminPanel>
        <AdminPanelHeader
          eyebrow={canManage ? "All reported issues" : "Your reports"}
          title={canManage ? "Alpha Testing threads" : "Threads you've reported"}
          description={
            canManage
              ? "Bugs, workflow gaps, and improvement suggestions from human and virtual users."
              : undefined
          }
          actions={
            <>
              {canManage && (
                <>
                  <AdminButton variant="secondary" size="compact" onClick={() => router.push("/admin/alpha-testing/dashboard")}>
                    Dashboard
                  </AdminButton>
                  <AdminButton variant="secondary" size="compact" onClick={() => router.push("/admin/alpha-testing/simulation")}>
                    Simulation
                  </AdminButton>
                  <AdminButton variant="secondary" size="compact" onClick={() => router.push("/admin/alpha-testing/report")}>
                    Report
                  </AdminButton>
                </>
              )}
              <AdminButton onClick={() => setShowForm((v) => !v)} size="compact">
                <Plus size={14} aria-hidden="true" /> {showForm ? "Cancel" : "New thread"}
              </AdminButton>
            </>
          }
        />

        {showForm && (
          <form action={(fd) => submitThread(fd)} className="mt-4 flex flex-col gap-3">
            <AdminInput name="title" placeholder="Title" required />
            <AdminTextarea name="description" placeholder="Description" required rows={3} />
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <AdminSelect name="category" required defaultValue="Bug">
                {ALPHA_TEST_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </AdminSelect>
              <AdminInput name="module" placeholder="Module (e.g. cha, crm)" />
              <AdminSelect name="priority" defaultValue="MEDIUM">
                {ALPHA_TEST_PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </AdminSelect>
              <AdminSelect name="severity" defaultValue="MINOR">
                {ALPHA_TEST_SEVERITIES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </AdminSelect>
            </div>
            <AdminTextarea name="reproSteps" placeholder="Reproduction steps" rows={2} />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <AdminTextarea name="expectedBehavior" placeholder="Expected behaviour" rows={2} />
              <AdminTextarea name="actualBehavior" placeholder="Actual behaviour" rows={2} />
            </div>
            {formError && <p className="text-sm text-(--mn-color-danger)">{formError}</p>}
            <AdminButton type="submit" disabled={isPending} className="self-start">
              {isPending ? "Submitting…" : "Submit thread"}
            </AdminButton>
          </form>
        )}
      </AdminPanel>

      <AdminPanel>
        <AdminTable>
          <thead>
            <tr>
              <th>Title</th>
              <th>Category</th>
              <th>Reporter</th>
              <th>Severity</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {threads.length === 0 ? (
              <AdminEmptyTableRow colSpan={5}>No threads yet.</AdminEmptyTableRow>
            ) : (
              threads.map((t) => (
                <tr key={t.id}>
                  <td>
                    <Link href={`/admin/alpha-testing/${t.id}`} className="hover:underline">
                      <strong>{t.title}</strong>
                    </Link>
                    <small>
                      {t.module ?? "—"} · {t.commentCount} comment{t.commentCount === 1 ? "" : "s"}
                    </small>
                  </td>
                  <td>{t.category}</td>
                  <td>
                    <strong>{t.reporter}</strong>
                    {t.reporterIsAgent && (
                      <small className="inline-flex items-center gap-1">
                        <Bot size={11} aria-hidden="true" /> agent
                      </small>
                    )}
                  </td>
                  <td>
                    <AdminBadge variant="neutral">{t.severity}</AdminBadge>
                  </td>
                  <td>
                    <AdminBadge variant={statusVariant(t.status)}>{t.status}</AdminBadge>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </AdminTable>
      </AdminPanel>
    </div>
  );
}
