"use server";

import { auth } from "@/lib/auth";
import { getExpenseDashboardMetrics, type ExpenseDashboardMetrics } from "./server/expense-dashboard";

type ActionResponse = { ok: true; data?: any } | { ok: false; error: string };

/** Live-polled dashboard aggregate for the /expense home route. */
export async function getExpenseLiveMetricsAction(): Promise<ActionResponse> {
  try {
    const session = await auth();
    if (!session?.user) return { ok: false, error: "Unauthorized" };
    const orgId = session.user.orgId;
    if (!orgId) return { ok: false, error: "Missing organisation config" };

    const data: ExpenseDashboardMetrics = await getExpenseDashboardMetrics(orgId);
    return { ok: true, data };
  } catch (err: any) {
    return { ok: false, error: err.message || "Failed to load live metrics" };
  }
}
