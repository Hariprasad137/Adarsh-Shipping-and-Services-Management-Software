"use server";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

type ActionResponse = { ok: true; data?: any } | { ok: false; error: string };

export type HrmsLiveMetrics = {
  activeHeadcount: number;
  joinedThisMonth: number;
  pendingApprovals: number;
  openCases: number;
  trend: Array<{ label: string; value: number }>;
};

/** Live-polled headline numbers for the HRMS dashboard hero strip. */
export async function getHrmsLiveMetricsAction(): Promise<ActionResponse> {
  try {
    const session = await auth();
    if (!session?.user) return { ok: false, error: "Unauthorized" };
    const orgId = session.user.orgId;
    if (!orgId) return { ok: false, error: "Missing organisation config" };

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const days = 7;
    const since = new Date(now.getTime() - (days - 1) * 24 * 60 * 60 * 1000);
    since.setHours(0, 0, 0, 0);

    const [activeHeadcount, joinedThisMonth, pendingLeaveRequests, pendingTravelRequests, pendingWorkReports, openCases, joinsByDay] =
      await Promise.all([
        db.user.count({ where: { orgId, active: true } }),
        db.user.count({ where: { orgId, active: true, createdAt: { gte: startOfMonth } } }),
        db.leaveRequest.count({ where: { user: { orgId }, status: "pending" } }),
        db.travelRequest.count({ where: { orgId, status: "PENDING" } }),
        db.workReport.count({ where: { orgId, status: "PENDING" } }),
        db.hRCase.count({ where: { orgId, status: { in: ["OPEN", "ASSIGNED", "IN_PROGRESS"] } } }),
        db.user.findMany({
          where: { orgId, active: true, createdAt: { gte: since } },
          select: { createdAt: true },
        }),
      ]);

    const dayBuckets = new Map<string, number>();
    for (let i = 0; i < days; i++) {
      const d = new Date(since.getTime() + i * 24 * 60 * 60 * 1000);
      dayBuckets.set(d.toDateString(), 0);
    }
    for (const user of joinsByDay) {
      const key = user.createdAt.toDateString();
      if (dayBuckets.has(key)) dayBuckets.set(key, (dayBuckets.get(key) ?? 0) + 1);
    }
    const trend = [...dayBuckets.entries()].map(([key, value]) => ({
      label: new Date(key).toLocaleDateString("en-IN", { weekday: "short" }),
      value,
    }));

    const data: HrmsLiveMetrics = {
      activeHeadcount,
      joinedThisMonth,
      pendingApprovals: pendingLeaveRequests + pendingTravelRequests + pendingWorkReports,
      openCases,
      trend,
    };
    return { ok: true, data };
  } catch (err: any) {
    return { ok: false, error: err.message || "Failed to load live metrics" };
  }
}
