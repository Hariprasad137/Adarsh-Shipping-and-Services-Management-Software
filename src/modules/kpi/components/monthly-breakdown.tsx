import Link from "next/link";
import {
  PerformanceSummary,
  PerformanceSummaryGrid,
  PerformanceTable,
  PerformanceTableBody,
  PerformanceTableCell,
  PerformanceTableHead,
  PerformanceTableHeader,
  PerformanceTableRow,
} from "@/modules/performance/components";

type Score = {
  netPoints: number;
  rawValue: number;
  bonusPoints: number;
  deductionPoints: number;
  isManual: boolean;
  kpiDefinition: { code: string; name: string; isAutomatic: boolean; sourceModule: string };
  calcBreakdown: unknown;
};

export function MonthlyBreakdown({
  monthLabel,
  result,
  scores,
  prev,
  policyVersion,
}: {
  monthLabel: string;
  result: {
    totalPoints: number;
    targetPoints: number;
    percentAchieved: number;
    slabLabel: string | null;
    bonusTotal: number;
    deductionTotal: number;
    kpiCount: number;
    autoKpiCount: number;
    deptRank: number | null;
    status: string;
  } | null;
  scores: Score[];
  prev: { totalPoints: number; slabLabel: string | null } | null;
  policyVersion: string;
}) {
  if (!result) {
    return (
      <p className="text-sm text-muted-foreground">
        No KPI result for {monthLabel}. The period may not have been calculated yet.
      </p>
    );
  }
  const delta = prev ? Math.round(result.totalPoints - prev.totalPoints) : null;

  return (
    <div className="space-y-6">
      <PerformanceSummaryGrid>
        <PerformanceSummary
          label="Total points"
          value={Math.round(result.totalPoints).toLocaleString("en-IN")}
          detail={`Target ${result.targetPoints.toLocaleString("en-IN")} · ${result.percentAchieved}%`}
        />
        <PerformanceSummary label="Performance band" value={result.slabLabel ?? "—"} />
        <PerformanceSummary
          label="Bonus / deductions"
          value={`+${Math.round(result.bonusTotal)} / −${Math.round(result.deductionTotal)}`}
        />
        <PerformanceSummary
          label="vs previous month"
          value={delta === null ? "—" : `${delta >= 0 ? "+" : ""}${delta.toLocaleString("en-IN")}`}
          detail={prev?.slabLabel ?? undefined}
        />
      </PerformanceSummaryGrid>

      <p className="text-xs text-muted-foreground">
        {result.kpiCount} KPIs ({result.autoKpiCount} automatic) · policy {policyVersion} ·
        status {result.status}
        {result.deptRank ? ` · department rank #${result.deptRank}` : ""}
      </p>

      <PerformanceTable>
        <PerformanceTableHeader>
          <PerformanceTableRow>
            <PerformanceTableHead>KPI</PerformanceTableHead>
            <PerformanceTableHead>Source</PerformanceTableHead>
            <PerformanceTableHead>Measured</PerformanceTableHead>
            <PerformanceTableHead>Net points</PerformanceTableHead>
            <PerformanceTableHead>How</PerformanceTableHead>
          </PerformanceTableRow>
        </PerformanceTableHeader>
        <PerformanceTableBody>
          {scores.map((s) => {
            const lines = Array.isArray(s.calcBreakdown)
              ? (s.calcBreakdown as { label: string; points: number }[])
              : [];
            return (
              <PerformanceTableRow key={s.kpiDefinition.code}>
                <PerformanceTableCell>
                  <span className="font-medium">{s.kpiDefinition.name}</span>
                  <span className="block text-xs text-muted-foreground">
                    {s.kpiDefinition.code}
                    {s.isManual ? " · manual" : s.kpiDefinition.isAutomatic ? " · automatic" : ""}
                  </span>
                </PerformanceTableCell>
                <PerformanceTableCell>{s.kpiDefinition.sourceModule}</PerformanceTableCell>
                <PerformanceTableCell>{s.rawValue}</PerformanceTableCell>
                <PerformanceTableCell>{Math.round(s.netPoints).toLocaleString("en-IN")}</PerformanceTableCell>
                <PerformanceTableCell>
                  <span className="text-xs text-muted-foreground">
                    {lines.map((l, i) => (
                      <span key={i} className="block">
                        {l.label}: {l.points >= 0 ? "+" : ""}{Math.round(l.points)}
                      </span>
                    ))}
                  </span>
                </PerformanceTableCell>
              </PerformanceTableRow>
            );
          })}
          {scores.length === 0 && (
            <PerformanceTableRow>
              <PerformanceTableCell colSpan={5}>No KPI scores.</PerformanceTableCell>
            </PerformanceTableRow>
          )}
        </PerformanceTableBody>
      </PerformanceTable>

      <p className="text-xs text-muted-foreground">
        Every automatic figure is derived from recorded activity in the Monolith Engine. See the{" "}
        <Link href="/ams/kpi/policy" className="underline">KPI &amp; Performance policy</Link> for how points, bonuses and deductions are configured.
      </p>
    </div>
  );
}
