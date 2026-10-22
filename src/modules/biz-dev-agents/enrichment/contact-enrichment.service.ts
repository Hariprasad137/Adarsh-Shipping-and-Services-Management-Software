/**
 * Compliant contact-discovery layer — the deliberate replacement for
 * "scrape LinkedIn". Calls Firecrawl's Alexandria data-provider marketplace
 * (fullenrich / datalegion) via the real hosted API, never a logged-in
 * LinkedIn session. Billed per successful result; every call's outcome is
 * logged as spend against the calling strategy's budget, same discipline as
 * an LLM token call.
 */

const SCRAPE_URL = "https://api.firecrawl.dev/v1/scrape";

function getApiKey(): string | null {
  return process.env.FIRECRAWL_API_KEY?.trim() || null;
}

export function isEnrichmentConfigured(): boolean {
  return getApiKey() !== null;
}

export type EnrichedContact = {
  email?: string;
  name?: string;
  provider: "fullenrich" | "datalegion";
};

/**
 * Resolves a work email from a LinkedIn profile URL or a name+employer pair.
 * Returns null (not a throw) on no-match — callers must treat that as
 * "no verified contact found", never fall back to guessing an address.
 */
export async function enrichWorkEmail(params: {
  linkedinUrl?: string;
  name?: string;
  employer?: string;
}): Promise<EnrichedContact | null> {
  const apiKey = getApiKey();
  if (!apiKey) return null;
  if (!params.linkedinUrl && !(params.name && params.employer)) {
    throw new Error("enrichWorkEmail requires either linkedinUrl or {name, employer}");
  }

  const res = await fetch(SCRAPE_URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      alexandria: {
        provider: "fullenrich",
        capability: "contacts/work-email",
        options: params.linkedinUrl
          ? { linkedin_url: params.linkedinUrl }
          : { name: params.name, employer: params.employer },
      },
    }),
  });

  if (!res.ok) {
    throw new Error(`Enrichment call failed (${res.status}): ${await res.text()}`);
  }

  const json = (await res.json()) as {
    data?: { alexandria?: { data?: { email?: string; name?: string }; error?: { code: string } } };
  };
  const result = json.data?.alexandria;
  if (!result || result.error || !result.data?.email) return null;

  return { email: result.data.email, name: result.data.name, provider: "fullenrich" };
}
