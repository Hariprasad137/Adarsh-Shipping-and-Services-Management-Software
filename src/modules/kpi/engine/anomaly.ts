/**
 * Phase 7 — anti-manipulation heuristics (spec §22). Runs after a period is
 * calculated and raises `KpiAnomalyFlag` rows for HR / management review. It
 * never changes a score — it only flags patterns worth a human look.
 */

import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { previousMonth } from "../period";

type Ctx = {
  orgId: string;
  periodId: string;
  year: number;
  month: number;
  periodEnd: Date;
};

const SPIKE_RATIO = 1.4; // month > 140% of trailing average
const SPIKE_MIN_DELTA = 4000; // and at least +4000 points
const OVERRIDE_PER_EMPLOYEE = 3; // >3 manual entries on one employee in a period
const BULK_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const BULK_COUNT = 6; // 6+ manual entries by one user inside the window

export async function detectAnomalies(ctx: Ctx): Promise<number> {
  // Clear this period's OPEN auto-flags before recomputing (keeps reviewed ones).
  await db.kpiAnomalyFlag.deleteMany({
    where: { orgId: ctx.orgId, periodId: ctx.periodId, status: "OPEN" },
  });

  const flags: Prisma.KpiAnomalyFlagCreateManyInput[] = [];

  // ── SPIKE: total jumped vs the employee's own trailing 3 months ──────────
  const results = await db.kpiMonthlyResult.findMany({
    where: { periodId: ctx.periodId },
    select: { employeeId: true, totalPoints: true },
  });
  const priorMonths: { year: number; month: number }[] = [];
  let cursor = { year: ctx.year, month: ctx.month };
  for (let i = 0; i < 3; i++) {
    cursor = previousMonth(cursor.year, cursor.month);
    priorMonths.push({ ...cursor });
  }
  const priorPeriods = await db.kpiPeriod.findMany({
    where: { orgId: ctx.orgId, OR: priorMonths },
    select: { id: true },
  });
  const priorResults = priorPeriods.length
    ? await db.kpiMonthlyResult.findMany({
        where: { periodId: { in: priorPeriods.map((p) => p.id) } },
        select: { employeeId: true, totalPoints: true },
      })
    : [];
  const priorByEmp = new Map<string, number[]>();
  for (const r of priorResults) {
    const arr = priorByEmp.get(r.employeeId) ?? [];
    arr.push(r.totalPoints);
    priorByEmp.set(r.employeeId, arr);
  }
  for (const r of results) {
    const prior = priorByEmp.get(r.employeeId) ?? [];
    if (prior.length < 2) continue;
    const avg = prior.reduce((a, b) => a + b, 0) / prior.length;
    if (avg <= 0) continue;
    if (r.totalPoints > avg * SPIKE_RATIO && r.totalPoints - avg >= SPIKE_MIN_DELTA) {
      flags.push({
        orgId: ctx.orgId,
        periodId: ctx.periodId,
        employeeId: r.employeeId,
        type: "SPIKE",
        severity: "MEDIUM",
        detail: {
          thisMonth: Math.round(r.totalPoints),
          trailingAvg: Math.round(avg),
          months: prior.length,
        } as never,
      });
    }
  }

  // ── EXCESSIVE_OVERRIDE: too many manual entries on one employee ─────────
  const manualByEmp = await db.kpiManualEntry.groupBy({
    by: ["employeeId"],
    where: { orgId: ctx.orgId, periodId: ctx.periodId },
    _count: { _all: true },
  });
  for (const g of manualByEmp) {
    if (g._count._all > OVERRIDE_PER_EMPLOYEE) {
      flags.push({
        orgId: ctx.orgId,
        periodId: ctx.periodId,
        employeeId: g.employeeId,
        type: "EXCESSIVE_OVERRIDE",
        severity: "HIGH",
        detail: { manualEntries: g._count._all } as never,
      });
    }
  }

  // ── BULK: one submitter created many manual entries in a short burst ────
  const manual = await db.kpiManualEntry.findMany({
    where: { orgId: ctx.orgId, periodId: ctx.periodId },
    select: { submittedById: true, createdAt: true },
    orderBy: { createdAt: "asc" },
  });
  const bySubmitter = new Map<string, Date[]>();
  for (const m of manual) {
    const arr = bySubmitter.get(m.submittedById) ?? [];
    arr.push(m.createdAt);
    bySubmitter.set(m.submittedById, arr);
  }
  for (const [submitterId, times] of bySubmitter) {
    for (let i = 0; i + BULK_COUNT - 1 < times.length; i++) {
      if (times[i + BULK_COUNT - 1].getTime() - times[i].getTime() <= BULK_WINDOW_MS) {
        flags.push({
          orgId: ctx.orgId,
          periodId: ctx.periodId,
          type: "BULK",
          severity: "MEDIUM",
          detail: { submitterId, entries: times.length, windowMinutes: BULK_WINDOW_MS / 60000 } as never,
        });
        break;
      }
    }
  }

  // ── BACKDATED: a manual entry created after the period had already closed ─
  const lateManual = await db.kpiManualEntry.count({
    where: {
      orgId: ctx.orgId,
      periodId: ctx.periodId,
      createdAt: { gt: new Date(ctx.periodEnd.getTime() + 14 * 24 * 3600 * 1000) },
    },
  });
  if (lateManual > 0) {
    flags.push({
      orgId: ctx.orgId,
      periodId: ctx.periodId,
      type: "BACKDATED",
      severity: "MEDIUM",
      detail: { lateManualEntries: lateManual } as never,
    });
  }

  if (flags.length) {
    await db.kpiAnomalyFlag.createMany({ data: flags });
  }
  return flags.length;
}
