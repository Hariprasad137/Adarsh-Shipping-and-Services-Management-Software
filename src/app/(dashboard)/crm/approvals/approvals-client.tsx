"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {ClipboardList,CheckCircle2,XCircle,RotateCcw,Clock,TrendingUp,FileText,ShoppingCart,Receipt,Loader2,} from "lucide-react";
import { ApprovalStatusBadge } from "@/modules/crm/components/ApprovalActionBar";
import {actionApproveDocument,actionRequestRework,actionDeclineDocument,} from "@/modules/crm/approval-actions";
import { toast } from "@/modules/notifications/client";
import { ListPagination, paginate } from "@/components/data-display/list-pagination";

type PendingItem = {
  id: string;
  invoiceNumber: string;
  type: string;
  approvalStatus: string;
  total: number;
  submittedAt: Date | null;
  owner: { id: string; name: string };
  account: { id: string; name: string } | null;
};

type Metrics = {
  pending: number;
  approvedThisMonth: number;
  declinedThisMonth: number;
  avgHours: number | null;
};

type Caps = {
  canApproveQuote: boolean;
  canApproveInvoice: boolean;
  canApproveSO: boolean;
  canAdminRestore: boolean;
};

interface ApprovalsClientProps {
  pending: PendingItem[];
  metrics: Metrics;
  caps: Caps;
}

const TYPE_ICON: Record<string, React.ReactNode> = {
  QUOTE: <FileText size={14} />,
  SALES_ORDER: <ShoppingCart size={14} />,
  INVOICE: <Receipt size={14} />,
};

const TYPE_LABEL: Record<string, string> = {
  QUOTE: "Quote",
  SALES_ORDER: "Sales Order",
  INVOICE: "Invoice",
  PURCHASE_ORDER: "PO",
};

function canActOn(type: string, caps: Caps): boolean {
  if (type === "QUOTE") return caps.canApproveQuote;
  if (type === "SALES_ORDER") return caps.canApproveSO;
  if (type === "INVOICE") return caps.canApproveInvoice;
  return false;
}

export default function ApprovalsClient({ pending, metrics, caps }: ApprovalsClientProps) {
  const [filterType, setFilterType] = useState<string>("all");
  const [acting, setActing] = useState<string | null>(null);
  const [reworkId, setReworkId] = useState<string | null>(null);
  const [reworkNote, setReworkNote] = useState("");
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(25);

  const filtered =
    filterType === "all" ? pending : pending.filter((p) => p.type === filterType);

  const { totalPages, currentPage, paginated } = paginate(filtered, page, rowsPerPage);

  function approve(id: string) {
    setActing(id);
    startTransition(async () => {
      try {
        await actionApproveDocument(id);
        toast.success("Approved");
        router.refresh();
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Failed");
      } finally {
        setActing(null);
      }
    });
  }

  function decline(id: string) {
    setActing(id);
    startTransition(async () => {
      try {
        await actionDeclineDocument(id);
        toast.success("Declined");
        router.refresh();
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Failed");
      } finally {
        setActing(null);
      }
    });
  }

  function submitRework(id: string) {
    if (!reworkNote.trim()) {
      toast.error("Rework reason required");
      return;
    }
    setActing(id);
    startTransition(async () => {
      try {
        await actionRequestRework(id, reworkNote);
        toast.success("Sent back for rework");
        setReworkId(null);
        setReworkNote("");
        router.refresh();
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Failed");
      } finally {
        setActing(null);
      }
    });
  }

  const statCards = [
    { label: "Pending", value: metrics.pending, icon: <Clock size={20} />, tone: "text-amber-600 dark:text-amber-400" },
    { label: "Approved This Month", value: metrics.approvedThisMonth, icon: <CheckCircle2 size={20} />, tone: "text-(--frappe-primary-strong)" },
    { label: "Declined This Month", value: metrics.declinedThisMonth, icon: <XCircle size={20} />, tone: "text-rose-600 dark:text-rose-400" },
    {
      label: "Avg Approval Time",
      value:
        metrics.avgHours !== null
          ? metrics.avgHours < 1
            ? `${Math.round(metrics.avgHours * 60)}m`
            : `${metrics.avgHours.toFixed(1)}h`
          : "—",
      icon: <TrendingUp size={20} />,
      tone: "text-(--frappe-primary-strong)",
    },
  ];

  return (
    <div className="space-y-4">
      {/* Stat cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {statCards.map((s) => (
          <div
            key={s.label}
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-4"
          >
            <div className="flex items-center gap-2 mb-1">
              <span className={s.tone}>{s.icon}</span>
              <span className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">{s.label}</span>
            </div>
            <p className="text-2xl font-bold text-slate-800 dark:text-slate-100">{s.value}</p>
          </div>
        ))}
      </div>

      {/* Filter tabs */}
      <div className="flex items-center gap-2 flex-wrap">
        {["all", "QUOTE", "SALES_ORDER", "INVOICE"].map((t) => (
          <button
            key={t}
            onClick={() => setFilterType(t)}
            className={`px-3 py-1.5 text-xs font-semibold uppercase tracking-wide rounded-lg border transition-colors ${
              filterType === t
                ? "border-(--frappe-primary-soft-border) bg-(--frappe-primary-soft) text-(--frappe-primary-strong)"
                : "border-transparent bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
            }`}
          >
            {t === "all" ? "All" : TYPE_LABEL[t]}
          </button>
        ))}
      </div>

      {/* Queue */}
      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs flex flex-col items-center justify-center py-16">
          <CheckCircle2 size={40} className="text-(--frappe-primary) mb-3 opacity-60" />
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">No pending approvals</p>
        </div>
      ) : (
        <div className="space-y-3">
          {paginated.map((item) => {
            const canAct = canActOn(item.type, caps);
            const isReworkOpen = reworkId === item.id;
            const isActing = acting === item.id && isPending;

            return (
              <div
                key={item.id}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-4"
              >
                <div className="flex items-start justify-between gap-4">
                  {/* Left info */}
                  <div className="flex items-start gap-3 min-w-0">
                    <span className="mt-0.5 shrink-0 w-8 h-8 rounded-lg bg-(--frappe-primary-soft) text-(--frappe-primary-strong) flex items-center justify-center">
                      {TYPE_ICON[item.type] ?? <FileText size={14} />}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">{TYPE_LABEL[item.type] ?? item.type}</span>
                        <span className="font-semibold text-sm text-slate-800 dark:text-slate-100">{item.invoiceNumber}</span>
                        <ApprovalStatusBadge status={item.approvalStatus} />
                      </div>
                      <p className="text-sm mt-0.5 text-slate-500 dark:text-slate-400">
                        {item.account?.name ?? "—"} · by {item.owner.name}
                      </p>
                      {item.submittedAt && (
                        <p className="text-xs mt-0.5 text-slate-500 dark:text-slate-400">
                          Submitted{" "}
                          {new Date(item.submittedAt).toLocaleString("en-IN", {
                            dateStyle: "medium",
                            timeStyle: "short",
                          })}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Amount */}
                  <div className="text-right shrink-0">
                    <p className="font-bold text-slate-800 dark:text-slate-100">
                      ₹{item.total.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                    </p>
                  </div>
                </div>

                {/* Action buttons */}
                {canAct && !isReworkOpen && (
                  <div className="flex items-center gap-2 mt-3 flex-wrap">
                    <button
                      onClick={() => approve(item.id)}
                      disabled={isActing}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold uppercase tracking-wide rounded-lg bg-(--frappe-primary) hover:bg-(--frappe-primary-hover) text-white shadow-sm disabled:opacity-50"
                    >
                      {isActing ? <Loader2 size={12} className="animate-spin" /> : <CheckCircle2 size={12} />}
                      Approve
                    </button>
                    <button
                      onClick={() => {
                        setReworkId(item.id);
                        setReworkNote("");
                      }}
                      disabled={isActing}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold uppercase tracking-wide rounded-lg bg-amber-500 hover:bg-amber-600 text-white shadow-sm disabled:opacity-50"
                    >
                      <RotateCcw size={12} />
                      Rework
                    </button>
                    {item.type !== "SALES_ORDER" && (
                      <button
                        onClick={() => decline(item.id)}
                        disabled={isActing}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold uppercase tracking-wide rounded-lg bg-rose-600 hover:bg-rose-700 text-white shadow-sm disabled:opacity-50"
                      >
                        <XCircle size={12} />
                        Decline
                      </button>
                    )}
                  </div>
                )}

                {/* Rework note input */}
                {isReworkOpen && (
                  <div className="mt-3 space-y-2">
                    <textarea
                      autoFocus
                      rows={3}
                      placeholder="Describe what needs to be changed..."
                      className="w-full px-3 py-2 text-sm rounded-lg border border-amber-300 dark:border-amber-800 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 resize-none"
                      value={reworkNote}
                      onChange={(e) => setReworkNote(e.target.value)}
                    />
                    <div className="flex gap-2">
                      <button
                        onClick={() => submitRework(item.id)}
                        disabled={isPending || !reworkNote.trim()}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold uppercase tracking-wide rounded-lg bg-amber-500 hover:bg-amber-600 text-white shadow-sm disabled:opacity-50"
                      >
                        {isPending ? <Loader2 size={12} className="animate-spin" /> : <RotateCcw size={12} />}
                        Send Back
                      </button>
                      <button
                        onClick={() => setReworkId(null)}
                        className="px-3 py-1.5 text-xs font-semibold uppercase tracking-wide rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
          <ListPagination
            page={currentPage}
            totalPages={totalPages}
            totalItems={filtered.length}
            rowsPerPage={rowsPerPage}
            onPageChange={setPage}
            onRowsPerPageChange={(value) => {
              setRowsPerPage(value);
              setPage(1);
            }}
            itemLabel="approvals"
          />
        </div>
      )}
    </div>
  );
}
