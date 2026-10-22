import { createHmac, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { addToSuppressionList } from "@/modules/biz-dev-agents/email/suppression.service";

/**
 * Resend signs webhooks with the Svix scheme: HMAC-SHA256 over
 * "{svix-id}.{svix-timestamp}.{body}" using the base64 portion of a
 * "whsec_..." secret, compared against one of the space-separated
 * "v1,<sig>" values in the svix-signature header.
 */
function verifySignature(secret: string, id: string, timestamp: string, body: string, signatureHeader: string): boolean {
  const secretBytes = Buffer.from(secret.replace(/^whsec_/, ""), "base64");
  const expected = createHmac("sha256", secretBytes).update(`${id}.${timestamp}.${body}`).digest("base64");

  return signatureHeader
    .split(" ")
    .some((part) => {
      const sig = part.split(",")[1];
      if (!sig) return false;
      try {
        return timingSafeEqual(Buffer.from(sig, "base64"), Buffer.from(expected, "base64"));
      } catch {
        return false;
      }
    });
}

export async function POST(req: NextRequest) {
  const secret = process.env.RESEND_WEBHOOK_SECRET;
  if (!secret) {
    return new NextResponse("Webhook not configured", { status: 503 });
  }

  const body = await req.text();
  const id = req.headers.get("svix-id");
  const timestamp = req.headers.get("svix-timestamp");
  const signature = req.headers.get("svix-signature");
  if (!id || !timestamp || !signature || !verifySignature(secret, id, timestamp, body, signature)) {
    return new NextResponse("Invalid signature", { status: 401 });
  }

  const event = JSON.parse(body) as { type: string; data?: { to?: string[]; tags?: Array<{ name: string; value: string }> } };
  const recipients = event.data?.to ?? [];
  const orgTag = event.data?.tags?.find((t) => t.name === "orgId")?.value;

  if (orgTag && recipients.length > 0) {
    if (event.type === "email.bounced") {
      await Promise.all(recipients.map((email) => addToSuppressionList(orgTag, email, "BOUNCED")));
    } else if (event.type === "email.complained") {
      await Promise.all(recipients.map((email) => addToSuppressionList(orgTag, email, "COMPLAINED")));
    }
  }

  return NextResponse.json({ ok: true });
}
