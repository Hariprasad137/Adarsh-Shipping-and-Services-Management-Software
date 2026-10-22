import "server-only";

import { db } from "@/lib/db";

export type ExpenseDashboardMetrics = {
  pendingCount: number;
  urgentCount: number;
  paidThisMonthTotal: number;
  statusBreakdown: Array<{ label: string; value: number; tone: "accent" | "info" | "success" | "warning" | "danger" | "neutral" }>;
  trend: Array<{ label: string; value: number }>;
};

const PENDING_STATUSES = ["UNDER_REVIEW", "ACCOUNTS_REVIEW", "CLARIFICATION_REQUIRED", "QUERY_RAISED"];

const STATUS_TONE: Record<string, "accent" | "info" | "success" | "warning" | "danger" | "neutral"> = {
  UNDER_REVIEW: "warning",
  ACCOUNTS_REVIEW: "info",
  CLARIFICATION_REQUIRED: "warning",
  APPROVED: "accent",
  READY_FOR_DISBURSEMENT: "accent",
  PAID: "success",
  QUERY_RAISED: "warning",
  RECEIPT_ACKNOWLEDGED: "success",
  REJECTED: "danger",
  CANCELLED: "neutral",
};

/** Dashboard-shaped aggregate over CHA expense requests, for the /expense home route. */
export async function getExpenseDashboardMetrics(orgId: string): Promise<ExpenseDashboardMetrics> {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const days = 7;
  const since = new Date(now.getTime() - (days - 1) * 24 * 60 * 60 * 1000);
  since.setHours(0, 0, 0, 0);

  const [pendingCount, urgentCount, statusGroups, paidThisMonth, requestsByDay] = await Promise.all([
    db.chaExpenseRequest.count({ where: { orgId, status: { in: PENDING_STATUSES } } }),
    db.chaExpenseRequest.count({ where: { orgId, isUrgent: true, status: { in: PENDING_STATUSES } } }),
    db.chaExpenseRequest.groupBy({ by: ["status"], where: { orgId }, _count: { _all: true } }),
    db.chaExpensePayment.findMany({
      where: { request: { orgId }, paymentDate: { gte: startOfMonth } },
      select: { amountPaid: true },
    }),
    db.chaExpenseRequest.findMany({
      where: { orgId, createdAt: { gte: since } },
      select: { createdAt: true },
    }),
  ]);

  const statusBreakdown = statusGroups.map((g) => ({
    label: g.status.replaceAll("_", " "),
    value: g._count._all,
    tone: STATUS_TONE[g.status] ?? "neutral",
  }));

  const paidThisMonthTotal = paidThisMonth.reduce((sum, p) => sum + Number(p.amountPaid ?? 0), 0);

  const dayBuckets = new Map<string, number>();
  for (let i = 0; i < days; i++) {
    const d = new Date(since.getTime() + i * 24 * 60 * 60 * 1000);
    dayBuckets.set(d.toDateString(), 0);
  }
  for (const req of requestsByDay) {
    const key = req.createdAt.toDateString();
    if (dayBuckets.has(key)) dayBuckets.set(key, (dayBuckets.get(key) ?? 0) + 1);
  }
  const trend = [...dayBuckets.entries()].map(([key, value]) => ({
    label: new Date(key).toLocaleDateString("en-IN", { weekday: "short" }),
    value,
  }));

  return { pendingCount, urgentCount, paidThisMonthTotal, statusBreakdown, trend };
}
