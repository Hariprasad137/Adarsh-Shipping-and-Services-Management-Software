// Per-model $/1M-token pricing (via claude-api skill, cached 2026-10-06).
// Used to compute BizDevStrategyBudget.usdCostEstimate from real token counts
// — nothing in the repo computed a real USD figure before this file existed.
const PRICING_PER_MILLION: Record<string, { input: number; output: number }> = {
  "claude-opus-5-5": { input: 4.0, output: 20.0 },
  "claude-sonnet-5-5": { input: 2.0, output: 10.0 },
  "claude-haiku-5-5": { input: 0.1, output: 0.5 },
  "claude-fable-5-1": { input: 10.0, output: 50.0 },
};

// Agents run cheap, high-volume research/classification tasks by default —
// Haiku is the right default tier for this pod, not the Opus default most
// interactive coding sessions use.
export const DEFAULT_AGENT_MODEL = "claude-haiku-5-5";

export function estimateUsdCost(model: string, tokensIn: number, tokensOut: number): number {
  const rate = PRICING_PER_MILLION[model] ?? PRICING_PER_MILLION[DEFAULT_AGENT_MODEL];
  return (tokensIn / 1_000_000) * rate.input + (tokensOut / 1_000_000) * rate.output;
}
