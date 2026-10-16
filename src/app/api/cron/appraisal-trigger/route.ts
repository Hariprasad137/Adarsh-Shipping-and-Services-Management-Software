import { NextRequest, NextResponse } from "next/server";
import { getNow } from "@/lib/clock";
import { requireCronSecret } from "@/lib/security";
import { runAppraisalDailyJob } from "@/modules/ams/daily-job";

// Hostinger cron: runs daily at 00:30 IST (19:00 UTC) — see vercel.pro.json
// for the full intended schedule (documentation only; the actual trigger is
// a Hostinger cron job hitting this route with the x-cron-secret header).

export async function GET(req: NextRequest) {
  const cronError = requireCronSecret(req);
  if (cronError) return cronError;

  const result = await runAppraisalDailyJob(await getNow());
  return NextResponse.json(result);
}

// Hostinger cron jobs POST to trigger (hPanel cron command uses curl -X POST);
// alias so the same handler answers both verbs instead of 405ing every tick.
export const POST = GET;
