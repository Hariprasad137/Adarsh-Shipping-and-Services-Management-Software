"use server";

import { auth } from "@/lib/auth";
import { getTodayAttendancePulse, getAttendanceTrend } from "./service";

type ActionResponse = { ok: true; data?: any } | { ok: false; error: string };

export type AttendanceLiveMetrics = {
  checkedInCount: number;
  onTimePercent: number;
  averageCheckIn: string | null;
  trend: Array<{ label: string; value: number }>;
};

/** Live-polled headline numbers for the attendance dashboard hero strip. */
export async function getAttendanceLiveMetricsAction(): Promise<ActionResponse> {
  try {
    const session = await auth();
    if (!session?.user) return { ok: false, error: "Unauthorized" };
    const orgId = session.user.orgId;
    if (!orgId) return { ok: false, error: "Missing organisation config" };

    const [pulse, trendRows] = await Promise.all([
      getTodayAttendancePulse(orgId),
      getAttendanceTrend(orgId, 14),
    ]);

    const data: AttendanceLiveMetrics = {
      checkedInCount: pulse.checkedInCount,
      onTimePercent: pulse.onTimePercent,
      averageCheckIn: pulse.averageCheckIn,
      trend: trendRows.map((row) => ({
        label: row.date.slice(5),
        value: row.onTime,
      })),
    };
    return { ok: true, data };
  } catch (err: any) {
    return { ok: false, error: err.message || "Failed to load live metrics" };
  }
}
