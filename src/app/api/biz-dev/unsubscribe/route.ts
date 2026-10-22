import { NextRequest, NextResponse } from "next/server";
import { addToSuppressionList } from "@/modules/biz-dev-agents/email/suppression.service";
import { verifyUnsubscribeToken } from "@/modules/biz-dev-agents/email/unsubscribe-token";

export async function GET(req: NextRequest) {
  const org = req.nextUrl.searchParams.get("org");
  const email = req.nextUrl.searchParams.get("email");
  const token = req.nextUrl.searchParams.get("token");

  if (!org || !email || !token || !verifyUnsubscribeToken(org, email, token)) {
    return new NextResponse("Invalid or expired unsubscribe link.", { status: 400 });
  }

  await addToSuppressionList(org, email, "UNSUBSCRIBED");

  return new NextResponse(
    `<html><body style="font-family:sans-serif;padding:40px;text-align:center">
      <h2>You've been unsubscribed</h2>
      <p>${email} will not receive further emails from this campaign.</p>
    </body></html>`,
    { status: 200, headers: { "Content-Type": "text/html" } },
  );
}
