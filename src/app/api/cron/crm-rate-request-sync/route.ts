import { NextRequest, NextResponse } from "next/server";
import { requireCronSecret } from "@/lib/security";
import { syncAllDueRateRequestResponses } from "@/modules/crm/services/rate-request-sync.service";

export async function GET(req: NextRequest) {
  const cronError = requireCronSecret(req);
  if (cronError) return cronError;

  const summary = await syncAllDueRateRequestResponses();
  return NextResponse.json({ success: true, ...summary });
}

// Hostinger cron jobs POST to trigger (hPanel cron command uses curl -X POST);
// alias so the same handler answers both verbs instead of 405ing every tick.
export const POST = GET;
