import React from "react";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import { requirePermission } from "@/lib/rbac";
import {
  Phone,
  Play,
  CheckSquare,
  AlertTriangle,
  User,
  Activity,
  ArrowUpRight,
  Sparkles,
} from "lucide-react";
import Link from "next/link";

function GuardState({ title, description }: { title: string; description: string }) {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-10 flex flex-col items-center text-center">
      <AlertTriangle size={22} className="text-rose-500 mb-2" />
      <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">{title}</h3>
      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{description}</p>
    </div>
  );
}

const panelClass = "rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-xs p-5 space-y-4";

export default async function CrmCallsPage() {
  const session = await getSession();
  if (!session?.user) redirect("/login");

  const orgId = session.user.orgId;
  if (!orgId) {
    return <GuardState title="Configuration required" description="Missing organisation context." />;
  }

  // Gated access check
  try {
    await requirePermission(session.user.id, "crm.lead.read");
  } catch {
    return <GuardState title="Access restricted" description="You do not have permission to view call logs." />;
  }

  // Parallelize all independent queries
  const [
    attemptsCount,
    recordingsCount,
    transcriptAggregate,
    pendingReviewsCount,
    callsWithoutRecording,
    pendingReviewList,
    lowQualityList,
    activeSalespeople,
  ] = await Promise.all([
    db.crmCallAttempt.count({ where: { orgId } }),
    db.crmCallRecording.count({ where: { orgId } }),
    db.crmCallTranscript.aggregate({
      _avg: { qualityScore: true },
      where: { orgId },
    }),
    db.crmCallRecording.count({
      where: { orgId, reviews: { none: {} } },
    }),
    db.crmCallAttempt.findMany({
      where: { orgId, recordings: { none: {} } },
      include: {
        lead: { select: { firstName: true, lastName: true, company: true } },
        salesperson: { select: { name: true } },
      },
      take: 5,
      orderBy: { callStartedAt: "desc" },
    }),
    db.crmCallRecording.findMany({
      where: { orgId, reviews: { none: {} } },
      include: {
        callAttempt: {
          include: {
            lead: {
              select: { firstName: true, lastName: true, company: true },
            },
            salesperson: { select: { name: true } },
          },
        },
        transcript: { select: { qualityScore: true } },
      },
      take: 5,
      orderBy: { recordedAt: "desc" },
    }),
    db.crmCallRecording.findMany({
      where: {
        orgId,
        OR: [
          { transcript: { qualityScore: { lt: 70 } } },
          { reviews: { some: { rating: { lte: 2 } } } },
        ],
      },
      include: {
        callAttempt: {
          include: {
            lead: {
              select: { firstName: true, lastName: true, company: true },
            },
            salesperson: { select: { name: true } },
          },
        },
        transcript: { select: { qualityScore: true, summary: true } },
      },
      take: 5,
      orderBy: { recordedAt: "desc" },
    }),
    db.user.findMany({
      where: { orgId, active: true },
      select: {
        id: true,
        name: true,
        crmCallAttempts: {
          select: {
            id: true,
            status: true,
            lead: { select: { isConverted: true } },
          },
        },
        crmCallReviews: { select: { rating: true } },
        crmCallAuditLogs: { select: { id: true } },
      },
    }),
  ]);

  const avgQuality = transcriptAggregate._avg.qualityScore
    ? Math.round(transcriptAggregate._avg.qualityScore)
    : 0;

  const salespersonRankings = activeSalespeople
    .map((sp) => {
      const calls = sp.crmCallAttempts.length;
      const completedCalls = sp.crmCallAttempts.filter(
        (c) => c.status === "COMPLETED",
      ).length;
      const convertedCount = sp.crmCallAttempts.filter(
        (c) => c.lead.isConverted,
      ).length;

      const ratingSum = sp.crmCallReviews.reduce((sum, r) => sum + r.rating, 0);
      const avgReviewRating = sp.crmCallReviews.length
        ? (ratingSum / sp.crmCallReviews.length).toFixed(1)
        : "N/A";
      const conversionRate =
        calls > 0 ? Math.round((convertedCount / calls) * 100) : 0;

      return {
        id: sp.id,
        name: sp.name,
        calls,
        completedCalls,
        conversionRate,
        avgReviewRating,
      };
    })
    .filter((sp) => sp.calls > 0)
    .sort((a, b) => b.calls - a.calls);

  return (
    <div className="space-y-4">
      {/* KPI Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className={panelClass}>
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 uppercase tracking-wider text-[10px] font-bold">
            <span>Call Attempts</span>
            <Phone className="size-4 text-(--frappe-primary)" />
          </div>
          <p className="text-2xl font-bold text-slate-800 dark:text-slate-100">{attemptsCount}</p>
          <div className="text-[10px] text-slate-500 dark:text-slate-400">
            Initiated via mobile client
          </div>
        </div>

        <div className={panelClass}>
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 uppercase tracking-wider text-[10px] font-bold">
            <span>Audio Synced</span>
            <Play className="size-4 text-(--frappe-primary)" />
          </div>
          <p className="text-2xl font-bold text-slate-800 dark:text-slate-100">{recordingsCount}</p>
          <div className="text-[10px] text-slate-500 dark:text-slate-400">
            {attemptsCount > 0
              ? Math.round((recordingsCount / attemptsCount) * 100)
              : 0}
            % sync rate from phone storage
          </div>
        </div>

        <div className={panelClass}>
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 uppercase tracking-wider text-[10px] font-bold">
            <span>AI Quality Score</span>
            <Sparkles className="size-4 text-(--frappe-primary)" />
          </div>
          <p className="text-2xl font-bold text-slate-800 dark:text-slate-100">{avgQuality}%</p>
          <div className="text-[10px] text-slate-500 dark:text-slate-400">
            Average based on Whisper audits
          </div>
        </div>

        <div className={panelClass}>
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 uppercase tracking-wider text-[10px] font-bold">
            <span>Pending Audit</span>
            <AlertTriangle
              className={`size-4 ${pendingReviewsCount > 0 ? "text-amber-500" : "text-slate-400"}`}
            />
          </div>
          <p className="text-2xl font-bold text-slate-800 dark:text-slate-100">{pendingReviewsCount}</p>
          <div className="text-[10px] text-slate-500 dark:text-slate-400">
            Recordings requiring manager review
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Salesperson Performance Table */}
        <div className={`lg:col-span-2 ${panelClass}`}>
          <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-2">
            <Activity className="size-4 text-(--frappe-primary)" />
            Sales Representatives Standings
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-200/90 dark:border-slate-800">
                  <th className="pb-2 pr-3">Representative</th>
                  <th className="pb-2 pr-3">Calls Clicked</th>
                  <th className="pb-2 pr-3">Calls Reached</th>
                  <th className="pb-2 pr-3">Avg Manager Rating</th>
                  <th className="pb-2">Conversion rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {salespersonRankings.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="text-center py-6 text-slate-500 dark:text-slate-400 italic"
                    >
                      No call records logged for active representatives.
                    </td>
                  </tr>
                ) : (
                  salespersonRankings.map((sp) => (
                    <tr key={sp.id}>
                      <td className="py-2.5 pr-3 font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                        <User className="size-3.5 text-(--frappe-primary)" />
                        {sp.name}
                      </td>
                      <td className="py-2.5 pr-3 font-medium text-slate-600 dark:text-slate-300">{sp.calls}</td>
                      <td className="py-2.5 pr-3 font-medium text-slate-600 dark:text-slate-300">
                        {sp.completedCalls}
                      </td>
                      <td className="py-2.5 pr-3 text-slate-500 dark:text-slate-400">
                        {sp.avgReviewRating === "N/A" ? (
                          <span className="text-slate-400">-</span>
                        ) : (
                          <span className="text-(--frappe-primary-strong) font-bold">
                            {sp.avgReviewRating} / 5.0
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 text-slate-800 dark:text-slate-100 font-bold">
                        {sp.conversionRate}%
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Low Quality Call Audits */}
        <div className={panelClass}>
          <h3 className="text-sm font-semibold text-rose-600 dark:text-rose-400 flex items-center gap-2">
            <AlertTriangle className="size-4" />
            Low Quality Call Alerts
          </h3>
          <div className="space-y-3">
            {lowQualityList.length === 0 ? (
              <div className="p-8 text-center text-slate-500 dark:text-slate-400 italic text-sm">
                No low quality alerts generated. Excellent!
              </div>
            ) : (
              lowQualityList.map((rec) => {
                const leadName =
                  `${rec.callAttempt.lead?.firstName || ""} ${rec.callAttempt.lead?.lastName || ""}`.trim();
                return (
                  <div
                    key={rec.id}
                    className="p-3 bg-rose-50/60 dark:bg-rose-950/20 border border-rose-200/80 dark:border-rose-900 rounded-lg space-y-2"
                  >
                    <div className="flex justify-between items-center text-[10px]">
                      <span className="font-bold text-slate-500 dark:text-slate-400 uppercase">
                        {rec.callAttempt.salesperson.name}
                      </span>
                      <span className="font-bold text-rose-600 dark:text-rose-400 uppercase tracking-wider font-mono">
                        Score {rec.transcript?.qualityScore || 0}%
                      </span>
                    </div>
                    <p className="font-semibold text-slate-600 dark:text-slate-300 text-xs">
                      Call with: {leadName}
                    </p>
                    {rec.transcript?.summary && (
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 line-clamp-2 italic">
                        &quot;{rec.transcript.summary}&quot;
                      </p>
                    )}
                    <div className="flex justify-end pt-1">
                      <Link
                        href={`/crm/leads/${rec.leadId}`}
                        className="text-[10px] text-(--frappe-primary) font-bold uppercase tracking-wider flex items-center gap-1 hover:underline"
                      >
                        Inspect Lead <ArrowUpRight className="size-3" />
                      </Link>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Pending Quality Audits */}
        <div className={panelClass}>
          <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-2">
            <CheckSquare className="size-4 text-(--frappe-primary)" />
            Pending Manager Review Registry
          </h3>
          <div className="space-y-3">
            {pendingReviewList.length === 0 ? (
              <div className="p-6 text-center text-slate-500 dark:text-slate-400 italic text-sm">
                All uploaded call recordings have been audited.
              </div>
            ) : (
              pendingReviewList.map((rec) => {
                const leadName =
                  `${rec.callAttempt.lead?.firstName || ""} ${rec.callAttempt.lead?.lastName || ""}`.trim();
                return (
                  <div
                    key={rec.id}
                    className="p-3 bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 rounded-lg flex items-center justify-between gap-4"
                  >
                    <div className="space-y-1 min-w-0 flex-1">
                      <p className="font-bold text-slate-800 dark:text-slate-100 text-xs truncate">
                        Call: {leadName}
                      </p>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">
                        Agent:{" "}
                        <span className="font-semibold text-slate-600 dark:text-slate-300">
                          {rec.callAttempt.salesperson.name}
                        </span>{" "}
                        • Synced:{" "}
                        {new Date(rec.recordedAt).toLocaleDateString("en-IN")}
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-bold text-(--frappe-primary-strong) text-xs">
                        AI {rec.transcript?.qualityScore || 0}%
                      </span>
                      <Link
                        href={`/crm/leads/${rec.leadId}`}
                        className="bg-(--frappe-primary) hover:bg-(--frappe-primary-hover) text-white px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-colors"
                      >
                        Audit
                      </Link>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Calls Missing Audio Uploads */}
        <div className={panelClass}>
          <h3 className="text-sm font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-2">
            <AlertTriangle className="size-4" />
            Calls Missing Audio Uploads
          </h3>
          <div className="space-y-3">
            {callsWithoutRecording.length === 0 ? (
              <div className="p-6 text-center text-slate-500 dark:text-slate-400 italic text-sm">
                All logged call attempts have synced audio recordings.
              </div>
            ) : (
              callsWithoutRecording.map((call) => {
                const leadName =
                  `${call.lead?.firstName || ""} ${call.lead?.lastName || ""}`.trim();
                return (
                  <div
                    key={call.id}
                    className="p-3 bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 rounded-lg flex items-center justify-between gap-4"
                  >
                    <div className="space-y-1 min-w-0 flex-1">
                      <p className="font-bold text-slate-800 dark:text-slate-100 text-xs truncate">
                        Call: {leadName}
                      </p>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">
                        Agent:{" "}
                        <span className="font-semibold text-slate-600 dark:text-slate-300">
                          {call.salesperson.name}
                        </span>{" "}
                        • Number:{" "}
                        <span className="font-mono text-slate-500 dark:text-slate-400">
                          {call.customerPhone}
                        </span>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                        Status
                      </span>
                      <span className="text-[10px] font-bold uppercase text-(--frappe-primary)">
                        {call.status}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
