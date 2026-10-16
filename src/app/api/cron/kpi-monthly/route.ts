import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getNow } from "@/lib/clock";
import { notifyMany } from "@/lib/notify";
import { requireCronSecret } from "@/lib/security";
import { previousMonth } from "@/modules/kpi/period";
import { runPeriod } from "@/modules/kpi/engine/run-period";

/**
 * Monthly KPI calculation. Runs on the 1st; scores the month that just ended,
 * produces DRAFT results and notifies HR. It never auto-locks — HR reviews and
 * locks from /ams/kpi/periods.
 *
 * Schedule: 1st of the month, 20:00 UTC — see vercel.pro.json for the full
 * intended schedule (documentation only; a Hostinger cron job triggers this).
 */
export async function GET(req: NextRequest) {
  const cronError = requireCronSecret(req);
  if (cronError) return cronError;

  const now = await getNow();
  const { year, month } = previousMonth(now.getUTCFullYear(), now.getUTCMonth() + 1);

  const orgs = await db.organisation.findMany({
    where: { active: true },
    select: { id: true },
  });

  const results: Array<{ orgId: string; scored?: number; warnings?: number; error?: string }> = [];

  for (const org of orgs) {
    try {
      const res = await runPeriod({ orgId: org.id, year, month, source: "cron" });
      results.push({ orgId: org.id, scored: res.employeesScored, warnings: res.warnings.length });

      const hrRoles = await db.role.findMany({
        where: { orgId: org.id, name: { in: ["Admin", "HR"] } },
        include: { userRoles: { select: { userId: true } } },
      });
      const userIds = [...new Set(hrRoles.flatMap((r) => r.userRoles.map((ur) => ur.userId)))];
      if (userIds.length) {
        await notifyMany(userIds, {
          orgId: org.id,
          kind: "KPI_PERIOD_READY",
          title: `KPI results ready — ${month}/${year}`,
          body: `Draft KPI results for ${res.employeesScored} employees are ready for review. Lock the period once verified.`,
          link: "/ams/kpi/periods",
          email: true,
        });
      }
    } catch (error) {
      results.push({ orgId: org.id, error: error instanceof Error ? error.message : "failed" });
    }
  }

  return NextResponse.json({ year, month, orgs: results });
}

// Hostinger cron jobs POST to trigger (hPanel cron command uses curl -X POST);
// alias so the same handler answers both verbs instead of 405ing every tick.
export const POST = GET;
