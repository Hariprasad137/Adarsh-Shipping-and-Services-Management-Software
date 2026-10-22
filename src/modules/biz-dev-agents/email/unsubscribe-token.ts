import { createHmac } from "node:crypto";
import { requireProductionSecret } from "@/lib/security";
import { getAppUrl } from "@/lib/app-url";

function secret() {
  return requireProductionSecret(
    "AUTH_SECRET",
    process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET,
    "monolith",
  )!;
}

function sign(orgId: string, email: string): string {
  return createHmac("sha256", secret()).update(`${orgId}:${email.toLowerCase()}`).digest("base64url");
}

export function buildUnsubscribeUrl(orgId: string, email: string): string {
  const token = sign(orgId, email);
  const params = new URLSearchParams({ org: orgId, email, token });
  return `${getAppUrl()}/api/biz-dev/unsubscribe?${params.toString()}`;
}

export function verifyUnsubscribeToken(orgId: string, email: string, token: string): boolean {
  const expected = sign(orgId, email);
  return expected === token;
}
