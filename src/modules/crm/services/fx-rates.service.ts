import { db } from "@/lib/db";

/**
 * Latest APPROVED accounting exchange rate for each currency into the given
 * base currency, keyed by uppercase currency code (the base itself maps to
 * 1). Backs the CRM rate-comparison workspace so a USD/EUR agent quote
 * converts using the org's own approved accounting rates instead of a
 * hand-maintained static table. Returns an empty map when the org hasn't
 * set up that base currency or approved any rates yet — callers fall back
 * to rate-comparison-settings.json in that case.
 */
export async function getApprovedExchangeRatesToBase(
  orgId: string,
  baseCurrencyCode: string,
): Promise<Record<string, number>> {
  const normalizedBase = baseCurrencyCode.trim().toUpperCase();
  if (!normalizedBase) return {};

  const baseCurrency = await db.accountingCurrency.findFirst({
    where: { orgId, code: normalizedBase },
    select: { id: true },
  });
  if (!baseCurrency) return {};

  const rates = await db.accountingExchangeRate.findMany({
    where: { orgId, toCurrencyId: baseCurrency.id, status: "APPROVED" },
    orderBy: { rateDate: "desc" },
    select: { rate: true, fromCurrency: { select: { code: true } } },
  });

  const map: Record<string, number> = { [normalizedBase]: 1 };
  for (const entry of rates) {
    const code = entry.fromCurrency.code.trim().toUpperCase();
    if (code in map) continue; // first hit per currency is the most recent, thanks to orderBy desc
    const rate = Number(entry.rate);
    if (Number.isFinite(rate) && rate > 0) map[code] = rate;
  }
  return map;
}
