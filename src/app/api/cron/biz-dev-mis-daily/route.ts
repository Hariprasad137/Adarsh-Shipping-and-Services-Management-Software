import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireCronSecret } from "@/lib/security";
import { sendEmail } from "@/lib/email";
import { notifyMany } from "@/lib/notify";
import { generateDailyMisReport } from "@/modules/biz-dev-agents/pdf/generate-mis-report";

/**
 * Daily MNC-style MIS report for the Biz-Dev Agent Pod — mirrors the KPI
 * module's @react-pdf pattern, but (unlike kpi-monthly's plain notification)
 * actually emails the generated PDF, since nothing in the repo did that
 * before this route.
 */
export async function GET(req: NextRequest) {
  const cronError = requireCronSecret(req);
  if (cronError) return cronError;

  const orgs = await db.organisation.findMany({ where: { active: true }, select: { id: true } });
  const today = new Date();
  const results: Array<{ orgId: string; status: string; error?: string }> = [];

  for (const org of orgs) {
    try {
      const hasBizDevActivity = await db.bizDevCampaign.findFirst({ where: { orgId: org.id } });
      if (!hasBizDevActivity) {
        results.push({ orgId: org.id, status: "SKIPPED_NO_CAMPAIGNS" });
        continue;
      }

      const { buffer, fileName, metrics } = await generateDailyMisReport(org.id, today);

      await db.bizDevMisReport.upsert({
        where: { orgId_reportDate: { orgId: org.id, reportDate: new Date(today.toISOString().slice(0, 10)) } },
        update: { metrics, pdfPath: fileName },
        create: { orgId: org.id, reportDate: new Date(today.toISOString().slice(0, 10)), metrics, pdfPath: fileName },
      });

      const managementRoles = await db.role.findMany({
        where: { orgId: org.id, name: { in: ["Admin", "Management", "Director"] } },
        include: { userRoles: { select: { userId: true, user: { select: { email: true } } } } },
      });
      const recipients = [
        ...new Map(
          managementRoles.flatMap((r) => r.userRoles).map((ur) => [ur.userId, ur.user.email]),
        ).entries(),
      ];

      for (const [, email] of recipients) {
        if (!email) continue;
        await sendEmail({
          to: email,
          subject: `Biz-Dev Agent Pod — Daily MIS Report (${today.toLocaleDateString("en-IN")})`,
          html: `<p>Attached: today's Biz-Dev Agent Pod activity report. ${metrics.pitchesSent} pitches sent, ${metrics.prospectsFound} new prospects, $${metrics.totalUsdCost.toFixed(4)} AI spend.</p>`,
          text: `Attached: today's Biz-Dev Agent Pod activity report.`,
          attachments: [{ filename: fileName, content: buffer, mimeType: "application/pdf" }],
        });
      }

      const userIds = recipients.map(([userId]) => userId);
      if (userIds.length) {
        await notifyMany(userIds, {
          orgId: org.id,
          kind: "BIZDEV_MIS_REPORT_READY",
          title: "Biz-Dev Agent Pod daily report ready",
          body: `${metrics.pitchesSent} pitches, ${metrics.prospectsFound} new prospects today.`,
          link: "/biz-dev/campaigns",
        });
      }

      results.push({ orgId: org.id, status: "SENT" });
    } catch (error) {
      results.push({ orgId: org.id, status: "FAILED", error: error instanceof Error ? error.message : "failed" });
    }
  }

  return NextResponse.json({ triggered: true, results });
}

// Hostinger cron jobs POST to trigger (hPanel cron command uses curl -X POST);
// alias so the same handler answers both verbs instead of 405ing every tick.
export const POST = GET;
