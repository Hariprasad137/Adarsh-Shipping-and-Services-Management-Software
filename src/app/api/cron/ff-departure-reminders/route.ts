import { NextResponse } from "next/server";
import { requireCronSecret } from "@/lib/security";
import { runFfDepartureReminderCron } from "@/modules/freight-forwarding/workflow-service";

export async function GET(request: Request) {
  const cronError = requireCronSecret(request);
  if (cronError) return cronError;

  const result = await runFfDepartureReminderCron();

  return NextResponse.json({ ok: true, ...result });
}
