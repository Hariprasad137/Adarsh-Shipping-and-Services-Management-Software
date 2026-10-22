import Anthropic from "@anthropic-ai/sdk";

let client: Anthropic | null | undefined;

/**
 * Same null-on-missing-key pattern as alpha-testing's anthropic-client.ts,
 * reused verbatim: callers degrade to a logged BLOCKED action instead of
 * crashing when ANTHROPIC_API_KEY is unset. Biz-dev agents run unattended on
 * a cron tick (unlike alpha-testing's human-orchestrated subagent path), so
 * this is a direct metered-API client, not a Claude Code subagent spawn.
 */
export function getLlmClient(): Anthropic | null {
  if (client !== undefined) return client;
  client = process.env.ANTHROPIC_API_KEY ? new Anthropic() : null;
  return client;
}
