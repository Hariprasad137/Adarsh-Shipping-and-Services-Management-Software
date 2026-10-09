"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Bot } from "lucide-react";
import {
  AdminBadge,
  AdminButton,
  AdminPanel,
  AdminPanelHeader,
  AdminSelect,
  AdminTextarea,
} from "@/modules/admin/components/admin-workspace";
import { ALPHA_TEST_STATUSES, isAutoFixEligible } from "@/modules/alpha-testing/constants";

type Thread = {
  id: string;
  title: string;
  description: string;
  category: string;
  priority: string;
  severity: string;
  status: string;
  module: string | null;
  page: string | null;
  reporter: string;
  reporterIsAgent: boolean;
  assignee: string | null;
  reproSteps: string | null;
  expectedBehavior: string | null;
  actualBehavior: string | null;
  resolutionDetails: string | null;
  fixReference: string | null;
  verificationStatus: string | null;
  createdAt: string;
  comments: { id: string; body: string; author: string; authorIsAgent: boolean; createdAt: string }[];
  evidence: {
    id: string;
    url: string | null;
    routePath: string | null;
    stackTrace: string | null;
    agentReasoningSummary: string | null;
    createdAt: string;
  }[];
};

function statusVariant(status: string) {
  if (status === "VERIFIED" || status === "CLOSED") return "success" as const;
  if (status === "OPEN" || status === "REOPENED") return "warning" as const;
  if (status === "IN_PROGRESS" || status === "READY_FOR_VERIFICATION") return "accent" as const;
  return "neutral" as const;
}

export function ThreadDetailClient({ thread, canManage }: { thread: Thread; canManage: boolean }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [commentBody, setCommentBody] = useState("");

  function updateStatus(status: string) {
    startTransition(async () => {
      await fetch(`/api/admin/alpha-testing/threads/${thread.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      router.refresh();
    });
  }

  function submitComment() {
    if (!commentBody.trim()) return;
    startTransition(async () => {
      await fetch(`/api/admin/alpha-testing/threads/${thread.id}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: commentBody }),
      });
      setCommentBody("");
      router.refresh();
    });
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <AdminPanel>
        <AdminPanelHeader
          eyebrow={`${thread.category} · ${thread.module ?? "—"}`}
          title={thread.title}
          description={`Reported by ${thread.reporter}${thread.reporterIsAgent ? " (agent)" : ""} on ${new Date(
            thread.createdAt,
          ).toLocaleString("en-IN")}`}
          actions={
            <>
              <AdminBadge variant="neutral">{thread.priority}</AdminBadge>
              <AdminBadge variant="neutral">{thread.severity}</AdminBadge>
              {isAutoFixEligible(
                thread.category as Parameters<typeof isAutoFixEligible>[0],
                thread.severity as Parameters<typeof isAutoFixEligible>[1],
              ) && <AdminBadge variant="success">Auto-fix eligible</AdminBadge>}
            </>
          }
        />

        <p className="whitespace-pre-wrap text-sm text-slate-700 dark:text-slate-300">{thread.description}</p>

        {thread.reproSteps && (
          <div className="mt-3">
            <h2 className="text-xs font-semibold uppercase text-slate-500">Repro steps</h2>
            <p className="whitespace-pre-wrap text-sm text-slate-700 dark:text-slate-300">{thread.reproSteps}</p>
          </div>
        )}
        {(thread.expectedBehavior || thread.actualBehavior) && (
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {thread.expectedBehavior && (
              <div>
                <h2 className="text-xs font-semibold uppercase text-slate-500">Expected</h2>
                <p className="text-sm text-slate-700 dark:text-slate-300">{thread.expectedBehavior}</p>
              </div>
            )}
            {thread.actualBehavior && (
              <div>
                <h2 className="text-xs font-semibold uppercase text-slate-500">Actual</h2>
                <p className="text-sm text-slate-700 dark:text-slate-300">{thread.actualBehavior}</p>
              </div>
            )}
          </div>
        )}

        {(thread.resolutionDetails || thread.fixReference) && (
          <div className="mt-3 border-t border-slate-200 pt-3 dark:border-slate-800">
            <h2 className="text-xs font-semibold uppercase text-slate-500">Resolution</h2>
            {thread.resolutionDetails && (
              <p className="text-sm text-slate-700 dark:text-slate-300">{thread.resolutionDetails}</p>
            )}
            {thread.fixReference && (
              <p className="mt-1 font-mono text-xs text-slate-500">{thread.fixReference}</p>
            )}
          </div>
        )}

        <div className="mt-4 flex items-center gap-3 border-t border-slate-200 pt-3 dark:border-slate-800">
          <span className="text-xs font-medium text-slate-500">Status</span>
          {canManage ? (
            <AdminSelect
              value={thread.status}
              disabled={isPending}
              onChange={(e) => updateStatus(e.target.value)}
              className="w-56"
            >
              {ALPHA_TEST_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </AdminSelect>
          ) : (
            <AdminBadge variant={statusVariant(thread.status)}>{thread.status}</AdminBadge>
          )}
        </div>
      </AdminPanel>

      {thread.evidence.length > 0 && (
        <AdminPanel>
          <AdminPanelHeader eyebrow="Debugging" title="Evidence" />
          <div className="flex flex-col gap-3">
            {thread.evidence.map((e) => (
              <div key={e.id} className="rounded-lg border border-slate-200 p-3 text-xs dark:border-slate-800">
                {e.routePath && <p className="text-slate-500">Route: {e.routePath}</p>}
                {e.url && <p className="text-slate-500">URL: {e.url}</p>}
                {e.agentReasoningSummary && (
                  <p className="mt-1 text-slate-700 dark:text-slate-300">{e.agentReasoningSummary}</p>
                )}
                {e.stackTrace && (
                  <pre className="mt-1 overflow-x-auto whitespace-pre-wrap text-[11px] text-(--mn-color-danger)">
                    {e.stackTrace}
                  </pre>
                )}
              </div>
            ))}
          </div>
        </AdminPanel>
      )}

      <AdminPanel>
        <AdminPanelHeader eyebrow="Discussion" title="Comments" />
        <div className="flex flex-col gap-3">
          {thread.comments.map((c) => (
            <div key={c.id} className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
              <p className="flex items-center gap-1 text-xs font-medium text-slate-500">
                {c.author}
                {c.authorIsAgent && <Bot size={11} aria-hidden="true" />} · {new Date(c.createdAt).toLocaleString("en-IN")}
              </p>
              <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700 dark:text-slate-300">{c.body}</p>
            </div>
          ))}
          {thread.comments.length === 0 && <p className="text-sm text-slate-500">No comments yet.</p>}
        </div>

        <div className="mt-4 flex flex-col gap-2">
          <AdminTextarea
            value={commentBody}
            onChange={(e) => setCommentBody(e.target.value)}
            placeholder="Add a comment…"
            rows={3}
          />
          <AdminButton onClick={submitComment} disabled={isPending || !commentBody.trim()} className="self-start">
            Post comment
          </AdminButton>
        </div>
      </AdminPanel>
    </div>
  );
}
