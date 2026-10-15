"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { BadgeVariant } from "@/components/ui/badge";
import { WorkspaceDialog } from "@/components/layout/workspace-dialog";
import {
  OperationalDataTable,
  OperationalDataTableHeader,
  OperationalDataTableWrap,
  OperationalTable,
  OperationalTableCell,
  OperationalTableEmpty,
  OperationalTableHead,
} from "@/components/data-display/operational-data-table";
import type { getCustomerPortalShipmentDetailData } from "@/modules/customer-portal/shipments";

type ChecklistItem = NonNullable<
  Awaited<ReturnType<typeof getCustomerPortalShipmentDetailData>>
>["checklists"][number];

const BADGE_TONE_CLASSES: Record<BadgeVariant, string> = {
  default: "bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 border-indigo-200 dark:border-indigo-900",
  warning: "bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-900",
  success: "bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900",
  secondary: "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-transparent",
  destructive: "bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-900",
};

function Pill({ variant, children }: { variant: BadgeVariant; children: React.ReactNode }) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold border ${BADGE_TONE_CLASSES[variant]}`}
    >
      {children}
    </span>
  );
}

export function ChecklistDecisionsClient({
  checklists,
  error,
}: {
  checklists: ChecklistItem[];
  error?: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [activeChecklistId, setActiveChecklistId] = useState<string | null>(
    null,
  );
  const [reviewChecklistId, setReviewChecklistId] = useState<string | null>(
    null,
  );
  const [rowError, setRowError] = useState<Record<string, string | null>>({});
  const [remarksByChecklistId, setRemarksByChecklistId] = useState<
    Record<string, string>
  >({});
  const reviewChecklist =
    checklists.find((item) => item.id === reviewChecklistId) ?? null;

  const handleDecision = (
    checklistId: string,
    decision: "APPROVED" | "REJECTED",
  ) => {
    setRowError((current) => ({ ...current, [checklistId]: null }));
    setActiveChecklistId(checklistId);
    const remarks = remarksByChecklistId[checklistId]?.trim() || undefined;

    startTransition(async () => {
      try {
        const response = await fetch(
          `/api/customer-portal/checklists/${checklistId}/decision`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ decision, remarks }),
          },
        );

        const body = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        if (!response.ok) {
          setRowError((current) => ({
            ...current,
            [checklistId]:
              body?.error || "The checklist decision could not be submitted.",
          }));
          return;
        }

        setReviewChecklistId(null);
        router.refresh();
      } catch {
        setRowError((current) => ({
          ...current,
          [checklistId]: "The checklist decision could not be submitted.",
        }));
      } finally {
        setActiveChecklistId(null);
      }
    });
  };

  return (
    <>
    <OperationalDataTable>
      <OperationalDataTableHeader eyebrow="Customer decisions" title="Checklist Decisions">
        <p>
          Download the visible checklist file and approve or reject it once
          your account is ready to respond.
        </p>
      </OperationalDataTableHeader>
      {error ? (
        <OperationalDataTableWrap>
          <OperationalTable>
            <tbody>
              <tr>
                <OperationalTableCell
                  colSpan={5}
                  className="text-center text-slate-500 dark:text-slate-400"
                >
                  {error}
                </OperationalTableCell>
              </tr>
            </tbody>
          </OperationalTable>
        </OperationalDataTableWrap>
      ) : (
        <OperationalDataTableWrap>
          <OperationalTable>
            <thead>
              <tr>
                <OperationalTableHead>Checklist</OperationalTableHead>
                <OperationalTableHead>Version</OperationalTableHead>
                <OperationalTableHead>Portal Status</OperationalTableHead>
                <OperationalTableHead>Visible At</OperationalTableHead>
                <OperationalTableHead>Customer Action</OperationalTableHead>
              </tr>
            </thead>
            <tbody>
              {checklists.length === 0 ? (
                <OperationalTableEmpty colSpan={5}>
                  No customer-visible checklist decisions are available yet.
                </OperationalTableEmpty>
              ) : (
                checklists.map((item) => {
                  const isSubmitting = isPending && activeChecklistId === item.id;
                  return (
                    <tr key={item.id}>
                      <OperationalTableCell className="font-medium">
                        {item.checklistLabel}
                      </OperationalTableCell>
                      <OperationalTableCell className="text-slate-500 dark:text-slate-400">
                        {item.isDownloadable && item.downloadHref ? (
                          <a
                            href={item.downloadHref}
                            className="inline-flex flex-col gap-1 text-indigo-600 dark:text-indigo-400 hover:underline"
                          >
                            <span>{item.versionLabel || "Checklist File"}</span>
                            {item.fileName ? (
                              <span className="text-xs text-slate-500 dark:text-slate-400 no-underline">
                                {item.fileName}
                              </span>
                            ) : null}
                          </a>
                        ) : (
                          item.versionLabel || "—"
                        )}
                      </OperationalTableCell>
                      <OperationalTableCell>
                        <Pill variant={item.canRespond ? "warning" : "secondary"}>
                          {item.approvalStatus}
                        </Pill>
                      </OperationalTableCell>
                      <OperationalTableCell className="text-slate-500 dark:text-slate-400">
                        {item.visibleAt ? formatDateTime(item.visibleAt) : "—"}
                      </OperationalTableCell>
                      <OperationalTableCell>
                        <div className="space-y-2">
                          {item.canRespond ? (
                            <button
                              type="button"
                              disabled={isSubmitting}
                              onClick={() => {
                                setRowError((current) => ({
                                  ...current,
                                  [item.id]: null,
                                }));
                                setReviewChecklistId(item.id);
                              }}
                              className="py-1.5 px-3 bg-gradient-to-r from-indigo-600 via-indigo-700 to-indigo-600 hover:from-indigo-700 hover:to-indigo-800 text-white font-semibold text-xs rounded-lg shadow-lg shadow-indigo-600/25 transition-all active:scale-[0.99] disabled:opacity-60"
                            >
                              Review And Decide
                            </button>
                          ) : (
                            <div className="space-y-1">
                              <Pill
                                variant={
                                  item.responseDecision === "REJECTED"
                                    ? "destructive"
                                    : "success"
                                }
                              >
                                {item.responseDecision || item.responseState}
                              </Pill>
                              <div className="text-xs text-slate-500 dark:text-slate-400">
                                {item.responseDecision
                                  ? "This customer account has already responded."
                                  : item.responseState}
                              </div>
                            </div>
                          )}
                          {rowError[item.id] ? (
                            <div className="text-xs text-amber-600 dark:text-amber-400">
                              {rowError[item.id]}
                            </div>
                          ) : null}
                        </div>
                      </OperationalTableCell>
                    </tr>
                  );
                })
              )}
            </tbody>
          </OperationalTable>
        </OperationalDataTableWrap>
      )}
    </OperationalDataTable>
      <WorkspaceDialog
        open={Boolean(reviewChecklist)}
        onClose={() => {
          if (!isPending) {
            setReviewChecklistId(null);
          }
        }}
        eyebrow="Checklist review"
        title={
          reviewChecklist
            ? `${reviewChecklist.checklistLabel} ${reviewChecklist.versionLabel ?? ""}`.trim()
            : "Checklist Review"
        }
        description="Review the current checklist file, add any remarks, and approve or reject it from this popup."
        size="workspace"
      >
        {reviewChecklist ? (
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1.35fr)_360px]">
            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 px-4 py-3">
                <div className="min-w-0">
                  <p className="text-[11px] font-bold tracking-widest text-slate-500 dark:text-slate-400 uppercase">
                    Visible File
                  </p>
                  <p className="mt-1 text-sm text-slate-900 dark:text-slate-100">
                    {reviewChecklist.fileName ||
                      reviewChecklist.versionLabel ||
                      "Checklist File"}
                  </p>
                </div>
                {reviewChecklist.downloadHref ? (
                  <a
                    href={reviewChecklist.downloadHref}
                    className="shrink-0 inline-flex items-center justify-center py-1.5 px-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-xs rounded-lg transition-all"
                  >
                    Download File
                  </a>
                ) : null}
              </div>
              <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/20">
                {reviewChecklist.downloadHref ? (
                  <FilePreview checklist={reviewChecklist} />
                ) : (
                  <div className="flex h-[65vh] items-center justify-center px-6 text-center text-sm text-slate-500 dark:text-slate-400">
                    A preview is not available for this checklist file.
                  </div>
                )}
              </div>
            </section>

            <section className="space-y-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
              <div>
                <p className="text-[11px] font-bold tracking-widest text-slate-500 dark:text-slate-400 uppercase">
                  Portal Status
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <Pill variant="warning">{reviewChecklist.approvalStatus}</Pill>
                  <Pill variant="secondary">
                    {reviewChecklist.visibleAt
                      ? formatDateTime(reviewChecklist.visibleAt)
                      : "Visible now"}
                  </Pill>
                </div>
              </div>

              <div className="space-y-2">
                <label
                  htmlFor={`checklist-remarks-modal-${reviewChecklist.id}`}
                  className="block text-[11px] font-bold tracking-widest text-slate-500 dark:text-slate-400 uppercase"
                >
                  Remarks
                </label>
                <textarea
                  id={`checklist-remarks-modal-${reviewChecklist.id}`}
                  value={remarksByChecklistId[reviewChecklist.id] ?? ""}
                  onChange={(event) => {
                    const value = event.target.value;
                    setRemarksByChecklistId((current) => ({
                      ...current,
                      [reviewChecklist.id]: value,
                    }));
                    setRowError((current) => ({
                      ...current,
                      [reviewChecklist.id]: null,
                    }));
                  }}
                  placeholder="Add an approval note or rejection reason."
                  rows={8}
                  maxLength={500}
                  disabled={
                    isPending && activeChecklistId === reviewChecklist.id
                  }
                  className="min-h-[200px] w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3 text-sm text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-900/40 focus:border-indigo-300 dark:focus:border-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                />
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Remarks are optional for approval and useful for rejection.
                </p>
              </div>

              {rowError[reviewChecklist.id] ? (
                <div className="rounded-xl border border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/40 px-4 py-3 text-sm text-amber-700 dark:text-amber-300">
                  {rowError[reviewChecklist.id]}
                </div>
              ) : null}

              <div className="flex flex-col gap-3 pt-1">
                <div className="flex gap-3">
                  <button
                    type="button"
                    disabled={
                      isPending && activeChecklistId === reviewChecklist.id
                    }
                    onClick={() =>
                      handleDecision(reviewChecklist.id, "REJECTED")
                    }
                    className="h-10 flex-1 basis-0 px-4 bg-gradient-to-r from-rose-600 via-rose-700 to-rose-600 hover:from-rose-700 hover:to-rose-800 text-white font-semibold text-sm rounded-xl shadow-lg shadow-rose-600/25 transition-all active:scale-[0.99] disabled:opacity-60"
                  >
                    {isPending && activeChecklistId === reviewChecklist.id
                      ? "Submitting..."
                      : "Reject"}
                  </button>
                  <button
                    type="button"
                    disabled={
                      isPending && activeChecklistId === reviewChecklist.id
                    }
                    onClick={() =>
                      handleDecision(reviewChecklist.id, "APPROVED")
                    }
                    className="h-10 flex-1 basis-0 px-4 bg-gradient-to-r from-indigo-600 via-indigo-700 to-indigo-600 hover:from-indigo-700 hover:to-indigo-800 text-white font-semibold text-sm rounded-xl shadow-lg shadow-indigo-600/25 transition-all active:scale-[0.99] disabled:opacity-60"
                  >
                    {isPending && activeChecklistId === reviewChecklist.id
                      ? "Submitting..."
                      : "Approve"}
                  </button>
                </div>
                <button
                  type="button"
                  disabled={
                    isPending && activeChecklistId === reviewChecklist.id
                  }
                  onClick={() => setReviewChecklistId(null)}
                  className="w-full py-2.5 px-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-sm rounded-xl transition-all disabled:opacity-60"
                >
                  Cancel
                </button>
              </div>
            </section>
          </div>
        ) : null}
      </WorkspaceDialog>
    </>
  );
}

function FilePreview({ checklist }: { checklist: ChecklistItem }) {
  const src = previewHref(checklist.downloadHref ?? "");
  const isImagePreview = isPreviewableImage(checklist);

  if (isImagePreview) {
    return (
      <div className="flex h-[65vh] items-center justify-center bg-white dark:bg-slate-900 p-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={`${checklist.checklistLabel} preview`}
          className="max-h-full max-w-full rounded-lg object-contain"
        />
      </div>
    );
  }

  return (
    <object
      aria-label={`${checklist.checklistLabel} preview`}
      data={src}
      type={checklist.mimeType ?? undefined}
      className="h-[65vh] w-full bg-white dark:bg-slate-900"
    >
      <div className="flex h-[65vh] flex-col items-center justify-center gap-3 px-6 text-center text-sm text-slate-500 dark:text-slate-400">
        <p>This file type cannot be previewed in the browser.</p>
        {checklist.downloadHref ? (
          <a
            href={checklist.downloadHref}
            className="h-10 min-w-40 inline-flex items-center justify-center px-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-sm rounded-xl transition-all"
          >
            Download File
          </a>
        ) : null}
      </div>
    </object>
  );
}

function isPreviewableImage(checklist: ChecklistItem) {
  const mimeType = checklist.mimeType?.toLowerCase() ?? "";
  const fileName = checklist.fileName?.toLowerCase() ?? "";
  return (
    mimeType.startsWith("image/") ||
    /\.(png|jpe?g|webp|gif|bmp|svg)$/.test(fileName)
  );
}

function formatDateTime(value: string) {
  return new Date(value).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function previewHref(href: string) {
  if (!href) return "";
  const [pathname] = href.split("?");
  return pathname;
}
