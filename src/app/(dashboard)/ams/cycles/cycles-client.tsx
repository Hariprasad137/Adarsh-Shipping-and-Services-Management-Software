"use client";

import {
  PerformanceControlButton,
  PerformanceTableRow,
  PerformanceSection,
  PerformanceSectionHeader,
} from "@/modules/performance/components/performance-workspace";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import {
  OperationalDataTableWrap,
  OperationalTable,
  OperationalTableCell,
  OperationalTableEmpty,
  OperationalTableHead,
} from "@/components/data-display/operational-data-table";

type Cycle = {
  id: string;
  name: string;
  year: number;
  status: string;
  _count: { appraisals: number };
};

const STATUS_COLOR: Record<string, string> = {
  DRAFT: "bg-slate-50 dark:bg-slate-900/60 text-slate-500 dark:text-slate-400",
  ACTIVE: "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300",
  CLOSED: "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300",
};

export function CyclesClient({
  cycles,
  currentYear,
}: {
  cycles: Cycle[];
  currentYear: number;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function createCycle() {
    const name = prompt("Cycle name (e.g. Annual Review 2025):");
    if (!name) return;
    const yearStr = prompt("Year:", String(currentYear));
    if (!yearStr) return;
    setLoading(true);
    await fetch("/api/ams/cycles", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, year: Number(yearStr) }),
    });
    setLoading(false);
    router.refresh();
  }

  async function updateStatus(id: string, action: "activate" | "close") {
    if (!confirm(`${action === "activate" ? "Activate" : "Close"} this cycle?`))
      return;
    await fetch(`/api/ams/cycles/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    router.refresh();
  }

  return (
    <PerformanceSection>
      <PerformanceSectionHeader
        eyebrow="Performance cycles"
        title="All Cycles"
        description="Create, activate, and close appraisal periods from a full-width governance table."
        actions={
          <PerformanceControlButton
            onClick={createCycle}
            disabled={loading}
            className="rounded-lg bg-(--frappe-primary-soft)/10 px-3 py-1.5 text-sm text-slate-900 dark:text-slate-100 hover:bg-(--frappe-primary-soft)/10 disabled:opacity-50"
          >
            + New Cycle
          </PerformanceControlButton>
        }
      />

      <OperationalDataTableWrap>
        <OperationalTable>
          <thead>
            <PerformanceTableRow>
              {["Name", "Year", "Status", "Appraisals", ""].map((h) => (
                <OperationalTableHead key={h}>{h}</OperationalTableHead>
              ))}
            </PerformanceTableRow>
          </thead>
          <tbody>
            {cycles.length === 0 ? (
              <OperationalTableEmpty colSpan={5}>
                No cycles yet.
              </OperationalTableEmpty>
            ) : (
              cycles.map((c) => (
                <tr key={c.id}>
                  <OperationalTableCell className="font-medium text-slate-900 dark:text-slate-100">
                    {c.name}
                  </OperationalTableCell>
                  <OperationalTableCell className="text-slate-500 dark:text-slate-400">
                    {c.year}
                  </OperationalTableCell>
                  <OperationalTableCell>
                    <Badge
                      className={
                        STATUS_COLOR[c.status] ?? "bg-slate-50 dark:bg-slate-900/60 text-slate-500 dark:text-slate-400"
                      }
                    >
                      {c.status}
                    </Badge>
                  </OperationalTableCell>
                  <OperationalTableCell className="text-slate-500 dark:text-slate-400">
                    {c._count.appraisals}
                  </OperationalTableCell>
                  <OperationalTableCell className="text-right">
                    {c.status === "DRAFT" && (
                      <PerformanceControlButton
                        onClick={() => updateStatus(c.id, "activate")}
                        className="text-xs text-emerald-700 dark:text-emerald-300 hover:underline"
                      >
                        Activate
                      </PerformanceControlButton>
                    )}
                    {c.status === "ACTIVE" && (
                      <PerformanceControlButton
                        onClick={() => updateStatus(c.id, "close")}
                        className="text-xs text-rose-700 dark:text-rose-300 hover:underline"
                      >
                        Close
                      </PerformanceControlButton>
                    )}
                  </OperationalTableCell>
                </tr>
              ))
            )}
          </tbody>
        </OperationalTable>
      </OperationalDataTableWrap>
    </PerformanceSection>
  );
}
