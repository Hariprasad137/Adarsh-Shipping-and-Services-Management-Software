import { renderToBuffer } from "@react-pdf/renderer";
import { db } from "@/lib/db";
import { computeFusedAppraisalScore } from "../appraisal-fusion";
import {
  getEmployeeAnnual,
  getEmployeeMonthly,
  getOrgKpiDashboard,
} from "../service";
import {
  AnnualSummary,
  EmployeeMonthlyReport,
  OrgMonthlyReport,
} from "./report-documents";

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const safe = (s: string) => s.replace(/[^a-z0-9]+/gi, "-");

export async function generateOrgMonthlyReport(orgId: string, year: number, month: number) {
  const org = await db.organisation.findUnique({ where: { id: orgId }, select: { name: true } });
  const dash = await getOrgKpiDashboard(orgId, year, month);
  const buffer = await renderToBuffer(
    <OrgMonthlyReport
      data={{
        org: org?.name ?? "Organisation",
        monthLabel: `${MONTHS[month - 1]} ${year}`,
        generatedOn: new Date().toISOString(),
        policyVersion: dash.policy.isFallback ? "default" : `v${dash.policy.version}`,
        totals: dash.totals,
        distribution: dash.distribution.map((d) => ({ label: d.label, count: d.count })),
        byDepartment: dash.byDepartment,
        top: dash.top,
        bottom: dash.bottom,
      }}
    />,
  );
  return { buffer, fileName: `KPI-Org-Report-${year}-${String(month).padStart(2, "0")}.pdf` };
}

export async function generateEmployeeMonthlyReport(
  orgId: string,
  employeeId: string,
  year: number,
  month: number,
) {
  const org = await db.organisation.findUnique({ where: { id: orgId }, select: { name: true } });
  const m = await getEmployeeMonthly(orgId, employeeId, year, month);
  const buffer = await renderToBuffer(
    <EmployeeMonthlyReport
      data={{
        org: org?.name ?? "Organisation",
        employeeName: m.employee?.name ?? "Employee",
        department: m.employee?.department?.name ?? "-",
        designation: m.employee?.designation ?? null,
        monthLabel: `${MONTHS[month - 1]} ${year}`,
        generatedOn: new Date().toISOString(),
        result: m.result
          ? {
              totalPoints: m.result.totalPoints,
              targetPoints: m.result.targetPoints,
              percentAchieved: m.result.percentAchieved,
              slabLabel: m.result.slabLabel,
              bonusTotal: m.result.bonusTotal,
              deductionTotal: m.result.deductionTotal,
              kpiCount: m.result.kpiCount,
              autoKpiCount: m.result.autoKpiCount,
              deptRank: m.result.deptRank,
            }
          : null,
        prev: m.prev,
        scores: m.scores.map((s) => ({
          code: s.kpiDefinition.code,
          name: s.kpiDefinition.name,
          rawValue: s.rawValue,
          netPoints: s.netPoints,
          isManual: s.isManual,
        })),
      }}
    />,
  );
  return {
    buffer,
    fileName: `KPI-${safe(m.employee?.name ?? "employee")}-${year}-${String(month).padStart(2, "0")}.pdf`,
  };
}

export async function generateAnnualSummary(orgId: string, employeeId: string, year: number) {
  const org = await db.organisation.findUnique({ where: { id: orgId }, select: { name: true } });
  const emp = await db.user.findUnique({
    where: { id: employeeId },
    select: { name: true, department: { select: { name: true } } },
  });
  const annual = await getEmployeeAnnual(orgId, employeeId, year);

  // Attach the latest appraisal fusion for this employee, if any.
  const appraisal = await db.appraisal.findFirst({
    where: { employeeId, cycle: { orgId, year } },
    orderBy: { dueDate: "desc" },
    select: { id: true },
  });
  let fused: Awaited<ReturnType<typeof computeFusedAppraisalScore>> | null = null;
  if (appraisal) {
    fused = await computeFusedAppraisalScore(orgId, appraisal.id).catch(() => null);
  }

  const buffer = await renderToBuffer(
    <AnnualSummary
      data={{
        org: org?.name ?? "Organisation",
        employeeName: emp?.name ?? "Employee",
        department: emp?.department?.name ?? "-",
        year,
        generatedOn: new Date().toISOString(),
        pool: annual.pool
          ? {
              totalPoints: annual.pool.totalPoints,
              annualTarget: annual.pool.annualTarget,
              percentAchieved: annual.pool.percentAchieved,
              avgMonthly: annual.pool.avgMonthly,
              monthsScored: annual.pool.monthsScored,
              monthsAbove: annual.pool.monthsAbove,
              monthsBelow: annual.pool.monthsBelow,
              bestMonth: annual.pool.bestMonth,
              bestMonthPoints: annual.pool.bestMonthPoints,
              worstMonth: annual.pool.worstMonth,
              worstMonthPoints: annual.pool.worstMonthPoints,
              consistencyScore: annual.pool.consistencyScore,
              trend: annual.pool.trend,
              deptRank: annual.pool.deptRank,
            }
          : null,
        months: annual.months.map((mm) => ({
          month: mm.period.month,
          totalPoints: mm.totalPoints,
          targetPoints: mm.targetPoints,
          slabLabel: mm.slabLabel,
          status: mm.status,
        })),
        fused: fused
          ? {
              systemScorePct: fused.systemScorePct,
              humanScorePct: fused.humanScorePct,
              finalScorePct: fused.finalScorePct,
              recommendation: fused.recommendation,
            }
          : null,
      }}
    />,
  );
  return { buffer, fileName: `KPI-Annual-${safe(emp?.name ?? "employee")}-${year}.pdf` };
}
