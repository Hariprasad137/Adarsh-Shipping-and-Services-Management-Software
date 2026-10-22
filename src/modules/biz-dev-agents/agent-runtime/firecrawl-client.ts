/**
 * Thin wrapper over Firecrawl's hosted API (api.firecrawl.dev) for the
 * unattended cron-driven agents. The firecrawl_* tools available in an
 * interactive Claude Code session are session-bound and cannot be called
 * from deployed server code — this hits the same product's real HTTP API
 * instead. Null-on-missing-key, same degrade-to-BLOCKED pattern as
 * llm-client.ts.
 */

const BASE_URL = "https://api.firecrawl.dev/v1";

function getApiKey(): string | null {
  return process.env.FIRECRAWL_API_KEY?.trim() || null;
}

export function isFirecrawlConfigured(): boolean {
  return getApiKey() !== null;
}

export type FirecrawlSearchResult = {
  url: string;
  title: string;
  description?: string;
};

export async function firecrawlSearch(
  query: string,
  limit = 8,
): Promise<FirecrawlSearchResult[] | null> {
  const apiKey = getApiKey();
  if (!apiKey) return null;

  const res = await fetch(`${BASE_URL}/search`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ query, limit }),
  });
  if (!res.ok) {
    throw new Error(`Firecrawl search failed (${res.status}): ${await res.text()}`);
  }
  const json = (await res.json()) as { data?: { web?: FirecrawlSearchResult[] } };
  return json.data?.web ?? [];
}

export async function firecrawlScrape(url: string): Promise<string | null> {
  const apiKey = getApiKey();
  if (!apiKey) return null;

  const res = await fetch(`${BASE_URL}/scrape`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ url, formats: ["markdown"] }),
  });
  if (!res.ok) {
    throw new Error(`Firecrawl scrape failed (${res.status}): ${await res.text()}`);
  }
  const json = (await res.json()) as { data?: { markdown?: string } };
  return json.data?.markdown ?? null;
}
