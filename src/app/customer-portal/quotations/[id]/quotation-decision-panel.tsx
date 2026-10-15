"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { respondToPortalQuotationAction } from "@/modules/customer-portal/actions";

type PortalQuotationDecisionPanelProps = {
  quotationId: string;
  status: string;
  rowVersion: number;
  validUntilIso: string;
  currentTimeIso: string;
  acceptedAtIso?: string | null;
  declinedAtIso?: string | null;
  acceptanceComment?: string | null;
  declineReason?: string | null;
};

const TEXTAREA_CLASSES =
  "w-full px-3 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-900/40 focus:border-indigo-300 dark:focus:border-indigo-700 disabled:opacity-60 disabled:cursor-not-allowed min-h-24 resize-y";

function statusBadgeClasses(status: string, canRespond: boolean) {
  if (status === "DECLINED") {
    return "bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-900";
  }
  if (
    status === "ACCEPTED" ||
    status === "PARTIALLY_CONVERTED" ||
    status === "CONVERTED"
  ) {
    return "bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900";
  }
  if (canRespond) {
    return "bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-900";
  }
  return "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-transparent";
}

export function PortalQuotationDecisionPanel({
  quotationId,
  status,
  rowVersion,
  validUntilIso,
  currentTimeIso,
  acceptedAtIso,
  declinedAtIso,
  acceptanceComment,
  declineReason,
}: PortalQuotationDecisionPanelProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [activeDecision, setActiveDecision] = useState<
    "ACCEPTED" | "DECLINED" | null
  >(null);
  const [acceptanceRemarks, setAcceptanceRemarks] = useState("");
  const [declineRemarks, setDeclineRemarks] = useState("");
  const [error, setError] = useState<string | null>(null);

  const isExpired = useMemo(
    () => new Date(validUntilIso).getTime() < new Date(currentTimeIso).getTime(),
    [currentTimeIso, validUntilIso],
  );
  const canRespond = status === "SENT" && !isExpired;

  const submitDecision = (
    decision: "ACCEPTED" | "DECLINED",
    remarks?: string,
  ) => {
    if (decision === "DECLINED" && !remarks?.trim()) {
      setError("Please share a short reason before declining this quotation.");
      return;
    }

    setError(null);
    setActiveDecision(decision);

    startTransition(async () => {
      const result = await respondToPortalQuotationAction({
        quotationId,
        decision,
        remarks,
        expectedVersion: rowVersion,
      });

      if (!result.ok) {
        setError(result.error);
        setActiveDecision(null);
        return;
      }

      router.refresh();
    });
  };

  return (
    <section className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold tracking-widest text-slate-500 dark:text-slate-400 uppercase">
            Customer decision
          </p>
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            Respond to this quotation
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {canRespond
              ? `This quotation can be accepted or declined until ${formatDateTime(validUntilIso)}.`
              : buildDecisionSummary({
                  status,
                  isExpired,
                  acceptedAtIso,
                  declinedAtIso,
                })}
          </p>
        </div>
        <span
          className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold border ${statusBadgeClasses(status, canRespond)}`}
        >
          {status.replaceAll("_", " ")}
        </span>
      </div>

      {canRespond ? (
        <div className="mt-5 grid gap-4 lg:grid-cols-2">
          <div className="rounded-xl border border-emerald-200/80 dark:border-emerald-900 bg-emerald-50/40 dark:bg-emerald-500/10 p-4">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Accept quotation
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Add an optional PO number, approval note, or internal customer
              reference before confirming acceptance.
            </p>
            <textarea
              value={acceptanceRemarks}
              onChange={(event) => setAcceptanceRemarks(event.target.value)}
              rows={4}
              className={`mt-3 ${TEXTAREA_CLASSES}`}
              placeholder="Optional customer reference or note"
              disabled={isPending}
            />
            <div className="mt-3 flex justify-end">
              <button
                type="button"
                disabled={isPending}
                onClick={() =>
                  submitDecision("ACCEPTED", acceptanceRemarks.trim() || undefined)
                }
                className="py-2.5 px-4 bg-gradient-to-r from-indigo-600 via-indigo-700 to-indigo-600 hover:from-indigo-700 hover:to-indigo-800 text-white font-semibold text-sm rounded-xl shadow-lg shadow-indigo-600/25 transition-all active:scale-[0.99] disabled:opacity-60"
              >
                {isPending && activeDecision === "ACCEPTED"
                  ? "Accepting..."
                  : "Accept quotation"}
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-amber-200/80 dark:border-amber-900 bg-amber-50/40 dark:bg-amber-500/10 p-4">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Decline quotation
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Share a short reason so the commercial team can revise and resend
              the quotation if needed.
            </p>
            <textarea
              value={declineRemarks}
              onChange={(event) => setDeclineRemarks(event.target.value)}
              rows={4}
              className={`mt-3 ${TEXTAREA_CLASSES}`}
              placeholder="Reason for declining"
              disabled={isPending}
            />
            <div className="mt-3 flex justify-end">
              <button
                type="button"
                disabled={isPending}
                onClick={() => submitDecision("DECLINED", declineRemarks)}
                className="py-2.5 px-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-sm rounded-xl transition-all disabled:opacity-60"
              >
                {isPending && activeDecision === "DECLINED"
                  ? "Declining..."
                  : "Decline quotation"}
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-4 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 p-4 text-sm text-slate-500 dark:text-slate-400">
          {status === "ACCEPTED" ||
          status === "PARTIALLY_CONVERTED" ||
          status === "CONVERTED" ? (
            <>
              Accepted {acceptedAtIso ? formatDateTime(acceptedAtIso) : "recently"}.
              {acceptanceComment ? ` Reference: ${acceptanceComment}` : ""}
            </>
          ) : status === "DECLINED" ? (
            <>
              Declined {declinedAtIso ? formatDateTime(declinedAtIso) : "recently"}.
              {declineReason ? ` Reason: ${declineReason}` : ""}
            </>
          ) : isExpired ? (
            <>This quotation has passed its validity date and can no longer be answered from the portal.</>
          ) : (
            <>This quotation is no longer available for a customer portal decision.</>
          )}
        </div>
      )}

      {error ? (
        <div className="mt-3 text-sm text-rose-600 dark:text-rose-400">
          {normalizeDecisionError(error)}
        </div>
      ) : null}
    </section>
  );
}

function buildDecisionSummary(input: {
  status: string;
  isExpired: boolean;
  acceptedAtIso?: string | null;
  declinedAtIso?: string | null;
}) {
  if (
    input.status === "ACCEPTED" ||
    input.status === "PARTIALLY_CONVERTED" ||
    input.status === "CONVERTED"
  ) {
    return `Accepted${input.acceptedAtIso ? ` on ${formatDateTime(input.acceptedAtIso)}` : ""}.`;
  }
  if (input.status === "DECLINED") {
    return `Declined${input.declinedAtIso ? ` on ${formatDateTime(input.declinedAtIso)}` : ""}.`;
  }
  if (input.isExpired || input.status === "EXPIRED") {
    return "This quotation has expired and is no longer awaiting a customer decision.";
  }
  return "This quotation is not currently awaiting a customer response.";
}

function normalizeDecisionError(error: string) {
  switch (error) {
    case "PORTAL_QUOTATION_ALREADY_ACCEPTED":
      return "This quotation has already been accepted.";
    case "PORTAL_QUOTATION_ALREADY_DECLINED":
      return "This quotation has already been declined.";
    case "PORTAL_QUOTATION_EXPIRED":
      return "This quotation has expired and can no longer be answered.";
    case "PORTAL_QUOTATION_DECISION_UNAVAILABLE":
      return "This quotation is not currently open for a customer decision.";
    case "PORTAL_QUOTATION_NOT_FOUND":
      return "This quotation is no longer available in your portal workspace.";
    case "QUOTATION_ROW_VERSION_CONFLICT":
      return "This quotation changed while you were reviewing it. Refresh and try again.";
    case "QUOTATION_DECLINE_REASON_REQUIRED":
      return "Please add a reason before declining this quotation.";
    case "Unauthorized":
      return "Your portal session has expired. Sign in again and retry.";
    default:
      return error;
  }
}

function formatDateTime(value: string) {
  return new Date(value).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
