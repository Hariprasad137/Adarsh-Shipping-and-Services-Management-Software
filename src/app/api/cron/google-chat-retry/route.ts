// ─── Cron: Retry failed Google Chat deliveries ───────────────────────────────

import { NextRequest, NextResponse } from "next/server";
import { requireCronSecret } from "@/lib/security";
import { retryFailedDeliveries } from "@/modules/google-chat/delivery";

export async function GET(req: NextRequest) {
  const cronError = requireCronSecret(req);
  if (cronError) return cronError;

  const retried = await retryFailedDeliveries(20);
  return NextResponse.json({ retried });
}

// Hostinger cron jobs POST to trigger (hPanel cron command uses curl -X POST);
// alias so the same handler answers both verbs instead of 405ing every tick.
export const POST = GET;
