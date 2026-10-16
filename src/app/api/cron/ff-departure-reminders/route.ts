import { NextResponse } from "next/server";
import { requireCronSecret } from "@/lib/security";
import { runFfDepartureReminderCron } from "@/modules/freight-forwarding/workflow-service";

export async function GET(request: Request) {
  const cronError = requireCronSecret(request);
  if (cronError) return cronError;

  const result = await runFfDepartureReminderCron();

  return NextResponse.json({ ok: true, ...result });
}

// Hostinger cron jobs POST to trigger (hPanel cron command uses curl -X POST);
// alias so the same handler answers both verbs instead of 405ing every tick.
export const POST = GET;
