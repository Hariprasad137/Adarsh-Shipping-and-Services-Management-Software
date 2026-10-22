import { db } from "@/lib/db";

export async function isSuppressed(orgId: string, email: string): Promise<boolean> {
  const row = await db.bizDevSuppressionList.findUnique({
    where: { orgId_email: { orgId, email: email.toLowerCase() } },
  });
  return row !== null;
}

export async function addToSuppressionList(
  orgId: string,
  email: string,
  reason: "UNSUBSCRIBED" | "BOUNCED" | "COMPLAINED",
) {
  await db.bizDevSuppressionList.upsert({
    where: { orgId_email: { orgId, email: email.toLowerCase() } },
    update: { reason },
    create: { orgId, email: email.toLowerCase(), reason },
  });
}

/** Per-domain, per-hour send cap — protects sender reputation. In-process only (acceptable: a cron tick's worth of sends per process, not a hard distributed limiter). */
const sendTimestampsByDomain = new Map<string, number[]>();
const MAX_SENDS_PER_DOMAIN_PER_HOUR = 20;

export function checkSendRateCap(toEmail: string): { ok: true } | { ok: false; reason: string } {
  const domain = toEmail.split("@")[1]?.toLowerCase() ?? "unknown";
  const now = Date.now();
  const hourAgo = now - 60 * 60 * 1000;
  const existing = (sendTimestampsByDomain.get(domain) ?? []).filter((t) => t > hourAgo);

  if (existing.length >= MAX_SENDS_PER_DOMAIN_PER_HOUR) {
    return { ok: false, reason: `Send-rate cap reached for domain ${domain} (${MAX_SENDS_PER_DOMAIN_PER_HOUR}/hour).` };
  }

  existing.push(now);
  sendTimestampsByDomain.set(domain, existing);
  return { ok: true };
}
