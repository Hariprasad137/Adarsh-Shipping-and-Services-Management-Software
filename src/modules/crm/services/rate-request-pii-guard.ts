/**
 * Guards outbound agent rate-request emails against accidentally leaking
 * customer identity. Agents are external vendors — they should only see
 * cargo/route/commodity details, never who the end customer is.
 *
 * Only exact, whole-value matches are flagged (full name, full company name,
 * exact email, exact phone digit-sequence) — never individual word fragments
 * — so a company named "Chennai Traders" doesn't false-positive just because
 * the cargo legitimately routes through Chennai.
 */

export type CustomerPiiSource = {
  firstName?: string | null;
  lastName?: string | null;
  company?: string | null;
  email?: string | null;
  phone?: string | null;
  crmExternalLead?: {
    customerName?: string | null;
    mobileNumber?: string | null;
  } | null;
};

function normalizeText(value: string) {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}

function digitsOnly(value: string) {
  return value.replace(/\D/g, "");
}

export function findLeakedCustomerPii(
  content: string,
  source: CustomerPiiSource,
): string | null {
  const haystack = normalizeText(content);
  const haystackDigits = digitsOnly(content);

  const fullName = [source.firstName, source.lastName].filter(Boolean).join(" ").trim();
  const textTerms = [fullName, source.company, source.crmExternalLead?.customerName, source.email]
    .map((v) => (v ? normalizeText(v) : ""))
    // Require a few characters so short/common fragments can't trigger — this
    // only exists to catch an accidental paste of the actual identifier.
    .filter((v) => v.length >= 4);

  for (const term of textTerms) {
    if (haystack.includes(term)) return term;
  }

  const phoneTerms = [source.phone, source.crmExternalLead?.mobileNumber]
    .map((v) => (v ? digitsOnly(v) : ""))
    .filter((v) => v.length >= 7);

  for (const term of phoneTerms) {
    if (haystackDigits.includes(term)) return term;
  }

  return null;
}
