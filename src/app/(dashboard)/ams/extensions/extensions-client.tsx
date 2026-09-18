"use client";

import {
  PerformanceControlTextarea,
  PerformanceTable,
  PerformanceTableBody,
  PerformanceTableCell,
  PerformanceTableHead,
  PerformanceTableHeader,
  PerformanceTableRow,
} from "@/modules/performance/components/performance-workspace";
import { NativeSelect } from "@/components/ui/native-select";
import { useState, useTransition, FormEvent } from "react";
import { toast } from "@/modules/notifications/client";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { requestExtensionAction, decideExtensionAction } from "./actions";
import {
  Check,
  X,
  AlertCircle,
  FileText,
} from "lucide-react";

export type ExtensionRequestRow = {
  id: string;
  appraisalId: string;
  requesterId: string;
  reason: string;
  status: string;
  extendedUntil?: Date | string | null;
  createdAt: Date | string;
  requester: { name: string; designation?: string | null };
  decidedBy?: { name: string } | null;
  appraisal: {
    cycle: { name: string };
    employee: { name: string };
  };
};

export type ActiveExtensionAppraisal = {
  id: string;
  cycle: { name: string };
  employee: { name: string };
};

interface ExtensionsClientProps {
  initialRequests: ExtensionRequestRow[];
  activeAppraisals: ActiveExtensionAppraisal[];
  isAdmin: boolean;
}

export function ExtensionsClient({
  initialRequests,
  activeAppraisals,
  isAdmin,
}: ExtensionsClientProps) {
  const [requests, setRequests] = useState<ExtensionRequestRow[]>(
    initialRequests,
  );
  const [appraisalId, setAppraisalId] = useState("");
  const [reason, setReason] = useState("");
  const [pendingDecision, startDecisionTransition] = useTransition();
  const [pendingRequest, startRequestTransition] = useTransition();

  // Submit decision
  function handleDecision(
    requestId: string,
    decision: "APPROVED" | "REJECTED",
  ) {
    startDecisionTransition(async () => {
      const formData = new FormData();
      formData.append("requestId", requestId);
      formData.append("decision", decision);

      const res = await decideExtensionAction(formData);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(`Request ${decision.toLowerCase()} successfully`);
      setRequests((prev) =>
        prev.map((r) =>
          r.id === requestId
            ? { ...r, status: decision, decidedBy: { name: "You" } }
            : r,
        ),
      );
    });
  }

  // Request extension
  function handleRequestSubmit(e: FormEvent) {
    e.preventDefault();
    if (!appraisalId) {
      toast.error("Please select an appraisal");
      return;
    }
    if (!reason.trim()) {
      toast.error("Reason is required");
      return;
    }

    startRequestTransition(async () => {
      const formData = new FormData();
      formData.append("appraisalId", appraisalId);
      formData.append("reason", reason.trim());

      const res = await requestExtensionAction(formData);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success("Extension request submitted successfully");
      setReason("");
      setAppraisalId("");
      // Let's reload to update the requests list
      window.location.reload();
    });
  }

  const pendingRequests = requests.filter((r) => r.status === "PENDING");
  const decidedRequests = requests.filter((r) => r.status !== "PENDING");

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      {/* List Column (Left / Main) */}
      <div className="lg:col-span-2 space-y-6">
        {/* Pending approvals */}
        {isAdmin && pendingRequests.length > 0 && (
          <Card className="border-0 shadow-sm border-l-4 border-bg-(--frappe-primary-soft) bg-white dark:bg-slate-900">
            <CardHeader className="pb-3 border-b border-slate-200/60 dark:border-slate-800/60">
              <CardTitle className="text-base font-bold text-amber-700 dark:text-amber-300">
                Pending Extension Requests
              </CardTitle>
            </CardHeader>
            <CardContent className="p-5 space-y-4">
              {pendingRequests.map((req) => (
                <div
                  key={req.id}
                  className="rounded-xl border border-slate-200/50 dark:border-slate-800/50 p-4 bg-slate-50/30 dark:bg-slate-900/30 dark:bg-slate-900/30 space-y-3"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-1">
                      <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                        {req.appraisal.employee.name} —{" "}
                        {req.appraisal.cycle.name}
                      </h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold">
                        Requested by: {req.requester.name} on{" "}
                        <span suppressHydrationWarning>
                          {new Date(req.createdAt).toLocaleDateString("en-IN")}
                        </span>
                      </p>
                    </div>

                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        onClick={() => handleDecision(req.id, "APPROVED")}
                        disabled={pendingDecision}
                        className="bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-50 text-slate-900 dark:text-slate-100 h-8 w-8 px-0 flex items-center justify-center rounded-lg"
                      >
                        <Check className="size-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleDecision(req.id, "REJECTED")}
                        disabled={pendingDecision}
                        className="border-slate-200 dark:border-slate-800 text-rose-700 dark:text-rose-300 hover:text-rose-700 hover:bg-rose-50 dark:bg-rose-950/40 h-8 w-8 px-0 flex items-center justify-center rounded-lg"
                      >
                        <X className="size-4" />
                      </Button>
                    </div>
                  </div>

                  <div className="bg-white dark:bg-slate-900 p-3 rounded-lg border border-slate-200/40 dark:border-slate-800/40 text-sm text-slate-500 dark:text-slate-400 dark:text-slate-100">
                    <span className="font-semibold text-xs text-slate-500 dark:text-slate-400 block mb-1 uppercase tracking-wider">
                      Reason:
                    </span>
                    {req.reason}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {/* Decided extensions */}
        <Card className="border-0 shadow-sm bg-white dark:bg-slate-900">
          <CardHeader className="pb-3 border-b border-slate-200/60 dark:border-slate-800/60">
            <CardTitle className="text-base font-bold text-slate-900 dark:text-slate-100">
              Extension Logs
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {decidedRequests.length === 0 &&
            (!isAdmin || pendingRequests.length === 0) ? (
              <div className="text-center text-slate-500 dark:text-slate-400 py-16 text-sm font-medium">
                No extension requests recorded.
              </div>
            ) : decidedRequests.length === 0 ? (
              <div className="text-center text-slate-500 dark:text-slate-400 py-12 text-sm font-medium">
                No history entries yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <PerformanceTable className="w-full text-sm">
                  <PerformanceTableHeader>
                    <PerformanceTableRow className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-900/40 dark:bg-slate-900/50 text-left">
                      <PerformanceTableHead className="py-3 px-4 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Employee
                      </PerformanceTableHead>
                      <PerformanceTableHead className="px-4 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Cycle
                      </PerformanceTableHead>
                      <PerformanceTableHead className="px-4 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Status
                      </PerformanceTableHead>
                      <PerformanceTableHead className="px-4 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Extended Until
                      </PerformanceTableHead>
                      <PerformanceTableHead className="px-4 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Approved By
                      </PerformanceTableHead>
                    </PerformanceTableRow>
                  </PerformanceTableHeader>
                  <PerformanceTableBody className="divide-y divide-outline-variant/40">
                    {decidedRequests.map((req) => (
                      <PerformanceTableRow
                        key={req.id}
                        className="hover:bg-white dark:bg-slate-900 dark:hover:bg-white transition"
                      >
                        <PerformanceTableCell className="py-3.5 px-4 font-bold text-slate-900 dark:text-slate-100">
                          {req.appraisal.employee.name}
                        </PerformanceTableCell>
                        <PerformanceTableCell className="px-4 text-slate-500 dark:text-slate-400 font-semibold">
                          {req.appraisal.cycle.name}
                        </PerformanceTableCell>
                        <PerformanceTableCell className="px-4">
                          <span
                            className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold border ${
                              req.status === "APPROVED"
                                ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 dark:bg-emerald-950/40 dark:text-emerald-300 border-slate-200 dark:border-slate-800 dark:border-slate-800"
                                : "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 dark:bg-rose-950/40 dark:text-rose-300 border-slate-200 dark:border-slate-800 dark:border-slate-800"
                            }`}
                          >
                            {req.status}
                          </span>
                        </PerformanceTableCell>
                        <PerformanceTableCell
                          className="px-4 text-slate-500 dark:text-slate-400 font-semibold"
                          suppressHydrationWarning
                        >
                          {req.extendedUntil
                            ? new Date(req.extendedUntil).toLocaleDateString(
                                "en-IN",
                                {
                                  day: "2-digit",
                                  month: "short",
                                  year: "numeric",
                                },
                              )
                            : "—"}
                        </PerformanceTableCell>
                        <PerformanceTableCell className="px-4 text-slate-500 dark:text-slate-400 font-semibold">
                          {req.decidedBy?.name || "System"}
                        </PerformanceTableCell>
                      </PerformanceTableRow>
                    ))}
                  </PerformanceTableBody>
                </PerformanceTable>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Form / Quick Links Column (Right) */}
      <div className="space-y-6">
        {!isAdmin && activeAppraisals.length > 0 && (
          <Card className="border-0 shadow-sm border-l-4 border-bg-(--frappe-primary-soft) bg-white dark:bg-slate-900">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-bold text-slate-900 dark:text-slate-100">
                Request Deadline Extension
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleRequestSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Active Appraisal Cycle
                  </label>
                  <NativeSelect
                    value={appraisalId}
                    onChange={(e) => setAppraisalId(e.target.value)}
                    className="w-full rounded-lg border border-slate-200/60 dark:border-slate-800/60 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-slate-200 dark:border-slate-800 transition"
                  >
                    <option value="">Select Appraisal</option>
                    {activeAppraisals.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.employee.name} — {a.cycle.name}
                      </option>
                    ))}
                  </NativeSelect>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Reason for Extension
                  </label>
                  <PerformanceControlTextarea
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    rows={4}
                    placeholder="Provide a clear justification for why you need more time to complete your ratings..."
                    className="w-full rounded-lg border border-slate-200/60 dark:border-slate-800/60 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-500 dark:text-slate-400 focus:outline-none focus:border-slate-200 dark:border-slate-800 transition resize-none"
                  />
                </div>

                <Button
                  type="submit"
                  disabled={pendingRequest || !appraisalId || !reason.trim()}
                  className="w-full"
                >
                  {pendingRequest
                    ? "Submitting..."
                    : "Submit Extension Request"}
                </Button>
              </form>
            </CardContent>
          </Card>
        )}

        {!isAdmin && activeAppraisals.length === 0 && (
          <Card className="border-0 shadow-sm bg-white dark:bg-slate-900">
            <CardContent className="py-8 text-center text-xs text-slate-500 dark:text-slate-400 font-semibold flex flex-col items-center gap-3">
              <AlertCircle className="size-8 text-slate-900 dark:text-slate-100" />
              <span>
                You have no active appraisal cycles that qualify for deadline
                extension requests.
              </span>
            </CardContent>
          </Card>
        )}

        {/* Informational Guidelines Card */}
        <Card className="border-0 shadow-sm bg-white dark:bg-slate-900">
          <CardHeader className="border-b border-slate-200/60 dark:border-slate-800/60 pb-3">
            <CardTitle className="text-sm font-bold text-slate-500 dark:text-slate-400 dark:text-slate-100 flex items-center gap-2">
              <FileText className="size-4 text-(--frappe-primary-strong)" /> Extension Policy
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4 space-y-3 text-xs text-slate-500 dark:text-slate-400 font-semibold leading-relaxed">
            <p>
              1. Employees and reviewers can request deadline extensions if they
              are unable to complete ratings due to unforeseen workload,
              holidays, or emergency leaves.
            </p>
            <p>
              2. Upon approval by the appraisal manager or HR admin, the
              specific phase deadline (self-assessment or reviewer rating) is
              automatically extended by **2 business days** (weekends and
              national holidays excluded).
            </p>
            <p>
              3. Only **one active request** can be pending at a time for any
              single appraisal cycle.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
