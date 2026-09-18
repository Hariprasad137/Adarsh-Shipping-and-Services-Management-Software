import { db } from "@/lib/db";

/** UTC month bounds for (year, month 1-12). periodEnd is the last calendar day. */
export function monthBounds(year: number, month: number): {
  start: Date;
  end: Date;
} {
  const start = new Date(Date.UTC(year, month - 1, 1));
  const end = new Date(Date.UTC(year, month, 0));
  return { start, end };
}

export function previousMonth(year: number, month: number): { year: number; month: number } {
  return month === 1 ? { year: year - 1, month: 12 } : { year, month: month - 1 };
}

/** Get or create the KpiPeriod row for an org + month. Never resets status. */
export async function ensureKpiPeriod(orgId: string, year: number, month: number) {
  const existing = await db.kpiPeriod.findUnique({
    where: { orgId_year_month: { orgId, year, month } },
  });
  if (existing) return existing;
  const { start, end } = monthBounds(year, month);
  return db.kpiPeriod.create({
    data: { orgId, year, month, periodStart: start, periodEnd: end },
  });
}

export function isPeriodMutable(status: string): boolean {
  return status === "OPEN" || status === "CALCULATING" || status === "REOPENED";
}
