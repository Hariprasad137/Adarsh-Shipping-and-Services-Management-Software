import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireCronSecret } from "@/lib/security";
import { createImportLog, setImportingLock, scheduleNextRun } from "@/modules/crm/lead-source.service";
import { runJustdialImport } from "@/modules/crm/justdial-import.service";

export async function GET(req: NextRequest) {
  const cronError = requireCronSecret(req);
  if (cronError) return cronError;

  try {
    // One shared Hostinger cron tick (every 5 minutes, the finest interval
    // the settings UI offers) serves every org's own chosen interval — only
    // configs whose nextRunAt has actually elapsed run this tick.
    const now = new Date();
    const configs = await db.crmLeadSourceJustdialConfig.findMany({
      where: {
        isActive: true,
        importMode: "SCHEDULED",
        OR: [{ nextRunAt: null }, { nextRunAt: { lte: now } }],
      },
    });

    console.log(`[Justdial Cron] Triggering scheduled sync for ${configs.length} due configurations.`);
    const results: any[] = [];

    for (const config of configs) {
      if (config.isImporting) {
        results.push({ orgId: config.orgId, status: "SKIPPED_ALREADY_IMPORTING" });
        continue;
      }

      await setImportingLock(config.orgId, true);
      const log = await createImportLog(config.orgId);

      try {
        await runJustdialImport(config.orgId, config.defaultOwnerId, log.id);
        results.push({ orgId: config.orgId, status: "SUCCESS", logId: log.id });
      } catch (err: any) {
        results.push({ orgId: config.orgId, status: "FAILED", logId: log.id, error: err.message });
      } finally {
        await setImportingLock(config.orgId, false);
        await scheduleNextRun(config.orgId, config.scheduleInterval, now);
      }
    }

    return NextResponse.json({ triggered: true, results });
  } catch (err: any) {
    return NextResponse.json({ triggered: false, error: err.message }, { status: 500 });
  }
}

// Hostinger cron jobs POST to trigger (hPanel cron command uses curl -X POST);
// alias so the same handler answers both verbs instead of 405ing every tick.
export const POST = GET;
