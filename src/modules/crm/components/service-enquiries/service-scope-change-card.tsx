"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "@/modules/notifications/client";
import { RefreshCcw, X } from "lucide-react";

type ServiceScope = "BOTH_FREIGHT_AND_CLEARANCE" | "ONLY_FREIGHT" | "ONLY_CLEARANCE";

const SCOPE_LABEL: Record<ServiceScope, string> = {
  BOTH_FREIGHT_AND_CLEARANCE: "Freight + CHA",
  ONLY_FREIGHT: "Freight only",
  ONLY_CLEARANCE: "CHA only",
};

type ApprovalRequest = {
  id: string;
  status: "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED";
  requestedByUserId: string;
  requester: { id: string; name: string | null; managerId: string | null };
  context: unknown;
  createdAt: string;
  decidedAt: string | null;
  decisions: Array<{ actorUserId: string; action: string; note: string | null; actor: { name: string | null } }>;
};

type ActionResponse = { ok: boolean; error?: string; data?: unknown };

export function ServiceScopeChangeCard({
  leadId,
  currentScope,
  currentUserId,
  requests,
  cardClass,
  fieldLabelClass,
  inputClass,
  primaryBtnClass,
  compactSecondaryBtnClass,
  onRequest,
  onDecide,
}: {
  leadId: string;
  currentScope: ServiceScope | null;
  currentUserId: string;
  requests: ApprovalRequest[];
  cardClass: string;
  fieldLabelClass: string;
  inputClass: string;
  primaryBtnClass: string;
  compactSecondaryBtnClass: string;
  onRequest: (leadId: string, toScope: ServiceScope, remarks: string) => Promise<ActionResponse>;
  onDecide: (
    leadId: string,
    approvalRequestId: string,
    action: "APPROVE" | "REJECT",
    note?: string,
  ) => Promise<ActionResponse>;
}) {
  const router = useRouter();
  const [isRequesting, setIsRequesting] = useState(false);
  const [toScope, setToScope] = useState<ServiceScope>(currentScope ?? "BOTH_FREIGHT_AND_CLEARANCE");
  const [remarks, setRemarks] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [decidingId, setDecidingId] = useState<string | null>(null);

  const pending = requests.find((r) => r.status === "PENDING");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setIsSubmitting(true);
    const res = await onRequest(leadId, toScope, remarks);
    setIsSubmitting(false);
    if (res.ok) {
      toast.success("Scope change requested — awaiting manager approval");
      setIsRequesting(false);
      setRemarks("");
      router.refresh();
    } else {
      toast.error(res.error || "Failed to request scope change");
    }
  }

  async function handleDecide(requestId: string, action: "APPROVE" | "REJECT") {
    let note: string | undefined;
    if (action === "REJECT") {
      note = window.prompt("Reason for rejecting this scope change:") || "";
      if (!note.trim()) return;
    }
    setDecidingId(requestId);
    const res = await onDecide(leadId, requestId, action, note);
    setDecidingId(null);
    if (res.ok) {
      toast.success(action === "APPROVE" ? "Scope change approved" : "Scope change rejected");
      router.refresh();
    } else {
      toast.error(res.error || "Failed to record decision");
    }
  }

  return (
    <div className={`${cardClass} p-6 space-y-4`}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
            Commercial scope
          </span>
          <h3 className="mt-1 text-base font-semibold text-slate-800 dark:text-slate-100">
            {currentScope ? SCOPE_LABEL[currentScope] : "Not yet routed"}
          </h3>
          <p className="mt-1 max-w-2xl text-xs leading-5 text-slate-500 dark:text-slate-400">
            Switching Freight ↔ CHA ↔ Both requires a reason and your reporting manager&apos;s approval.
          </p>
        </div>
        {!pending ? (
          <button
            type="button"
            onClick={() => setIsRequesting(!isRequesting)}
            className={compactSecondaryBtnClass}
          >
            {isRequesting ? <X className="size-3.5" /> : <RefreshCcw className="size-3.5" />}
            <span>{isRequesting ? "Cancel" : "Request change"}</span>
          </button>
        ) : null}
      </div>

      {pending ? (
        <div className="rounded-lg border border-amber-200/80 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-4 space-y-2 text-xs">
          <p className="font-semibold text-amber-800 dark:text-amber-300">
            Pending: change to {SCOPE_LABEL[(pending.context as any)?.toScope as ServiceScope] ?? "—"}
          </p>
          <p className="text-amber-700 dark:text-amber-400">
            Requested by {pending.requester.name || "a team member"} — &ldquo;
            {(pending.context as any)?.remarks}&rdquo;
          </p>
          {pending.requester.managerId === currentUserId ? (
            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => handleDecide(pending.id, "APPROVE")}
                disabled={decidingId === pending.id}
                className="rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 font-semibold disabled:opacity-50"
              >
                Approve
              </button>
              <button
                type="button"
                onClick={() => handleDecide(pending.id, "REJECT")}
                disabled={decidingId === pending.id}
                className="rounded-lg bg-rose-600 hover:bg-rose-700 text-white px-3 py-1.5 font-semibold disabled:opacity-50"
              >
                Reject
              </button>
            </div>
          ) : (
            <p className="text-amber-600 dark:text-amber-500 italic">
              Awaiting the requester&apos;s reporting manager to decide.
            </p>
          )}
        </div>
      ) : null}

      {isRequesting ? (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className={fieldLabelClass}>New scope</label>
            <select
              value={toScope}
              onChange={(e) => setToScope(e.target.value as ServiceScope)}
              className={inputClass}
            >
              {(Object.keys(SCOPE_LABEL) as ServiceScope[]).map((s) => (
                <option key={s} value={s}>
                  {SCOPE_LABEL[s]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={fieldLabelClass}>
              Reason <span className="text-rose-600 dark:text-rose-400">*</span>
            </label>
            <textarea
              rows={2}
              required
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Why is the commercial scope changing?"
              className={inputClass}
            />
          </div>
          <div className="flex justify-end">
            <button type="submit" disabled={isSubmitting} className={primaryBtnClass}>
              {isSubmitting ? "Submitting..." : "Submit for approval"}
            </button>
          </div>
        </form>
      ) : null}

      {requests.filter((r) => r.status !== "PENDING").length > 0 ? (
        <details className="text-xs">
          <summary className="cursor-pointer text-slate-500 dark:text-slate-400 font-medium">
            Scope change history ({requests.filter((r) => r.status !== "PENDING").length})
          </summary>
          <div className="mt-2 space-y-2">
            {requests
              .filter((r) => r.status !== "PENDING")
              .map((r) => (
                <div
                  key={r.id}
                  className="rounded-lg border border-slate-200/80 dark:border-slate-800 p-2.5 text-slate-600 dark:text-slate-300"
                >
                  <span className="font-semibold">{r.status}</span>
                  {" — "}
                  {SCOPE_LABEL[(r.context as any)?.toScope as ServiceScope] ?? "—"} requested by{" "}
                  {r.requester.name || "a team member"}
                  {r.decisions.length > 0 ? (
                    <span className="text-slate-400">
                      {" "}
                      · decided by {r.decisions[r.decisions.length - 1].actor.name || "manager"}
                    </span>
                  ) : null}
                </div>
              ))}
          </div>
        </details>
      ) : null}
    </div>
  );
}
