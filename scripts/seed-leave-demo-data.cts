// One-time seed: runs the REAL monthly-accrual engine for every published
// FIXED/EXPERIENCE_BASED policy from Jan of the current year through the
// current month, for every active user in the org — this is the exact same
// code path the `leave-accrual` cron calls in production, just back-run for
// the months that have already elapsed. Also seeds the 2026 Indian public
// holiday calendar (none existed, so the "Upcoming/Past Holidays" panels on
// /attendance/leaves were empty). Idempotent: runMonthlyAccrual and
// createHoliday-via-findFirst-guard are both safe to re-run.
import "dotenv/config";
import { db } from "../src/lib/db";
import { runMonthlyAccrual } from "../src/modules/leave/accrual";
import { createHoliday } from "../src/modules/attendance/service";

const HOLIDAYS_2026: { date: string; name: string }[] = [
  { date: "2026-01-01", name: "New Year" },
  { date: "2026-01-15", name: "Pongal" },
  { date: "2026-01-16", name: "Pongal" },
  { date: "2026-01-26", name: "Republic Day" },
  { date: "2026-03-21", name: "Idu'l Fitr (Ramzan)" },
  { date: "2026-03-31", name: "Mahavir Jayanthi" },
  { date: "2026-04-03", name: "Good Friday" },
  { date: "2026-04-14", name: "Ambedkar Birthday" },
  { date: "2026-04-23", name: "Election Day" },
  { date: "2026-05-01", name: "Buddha Purnima" },
  { date: "2026-05-28", name: "Idu'l Zuha (Bakrid)" },
  { date: "2026-06-26", name: "Muharram" },
  { date: "2026-08-15", name: "Independence Day" },
  { date: "2026-08-26", name: "Prophet Mohammad's Birthday (Id-e-Milad)" },
  { date: "2026-09-14", name: "Vinayagar Chathurthi" },
  { date: "2026-10-02", name: "Mahatma Gandhi's Birthday" },
  { date: "2026-10-19", name: "Ayutha Pooja" },
  { date: "2026-10-20", name: "Vijaya Dasami" },
  { date: "2026-11-08", name: "Diwali" },
  { date: "2026-11-24", name: "Guru Nanak's Birthday" },
  { date: "2026-12-25", name: "Christmas" },
];

const results: Record<string, unknown> = {};

async function main() {
  try {
    const org = await db.organisation.findFirstOrThrow({ select: { id: true } });

    // ── Holidays ──
    let holidaysCreated = 0;
    for (const h of HOLIDAYS_2026) {
      const date = new Date(h.date);
      const exists = await db.holiday.findFirst({ where: { orgId: org.id, date, name: h.name } });
      if (exists) continue;
      await createHoliday(org.id, { date, name: h.name });
      holidaysCreated++;
    }
    results.holidays = { created: holidaysCreated, total: HOLIDAYS_2026.length };

    // ── Accrual: back-run every elapsed month of the current year ──
    const now = new Date();
    const year = now.getUTCFullYear();
    const currentMonth = now.getUTCMonth(); // 0-indexed; run through this month inclusive
    const monthlyTotals: { period: string; credited: number; skipped: number }[] = [];
    for (let m = 0; m <= currentMonth; m++) {
      const asOf = new Date(Date.UTC(year, m, 1));
      const { creditedCount, skippedCount, period } = await runMonthlyAccrual(org.id, asOf);
      monthlyTotals.push({ period, credited: creditedCount, skipped: skippedCount });
    }
    results.accrual = monthlyTotals;

    results.allStepsCompleted = true;
  } catch (error) {
    results.fatalError = { message: error instanceof Error ? error.message : String(error) };
  } finally {
    await db.$disconnect();
  }

  console.log(JSON.stringify(results, null, 2));
}

main();
