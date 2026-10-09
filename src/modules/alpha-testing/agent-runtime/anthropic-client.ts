import Anthropic from "@anthropic-ai/sdk";

let client: Anthropic | null | undefined;

/**
 * Returns null (not a throw) when ANTHROPIC_API_KEY is unset, so callers can
 * degrade to a logged BLOCKED AgentAction instead of crashing. Agents stay
 * fully inert — zero spend — until a key is configured in .env.local.
 */
export function getAnthropicClient(): Anthropic | null {
  if (client !== undefined) return client;
  client = process.env.ANTHROPIC_API_KEY ? new Anthropic() : null;
  return client;
}
