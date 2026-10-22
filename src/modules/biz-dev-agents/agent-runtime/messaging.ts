import { db } from "@/lib/db";
import { publishAgentMessage } from "./realtime";

/**
 * Posts one entry to the shared, persisted inter-agent chat log
 * (BizDevAgentMessage) — the DB row is the source of truth; the in-process
 * publish is a push *optimization* only (see realtime.ts). A client that
 * misses the push still catches up by polling `listAgentMessages`.
 */
export async function postAgentMessage(params: {
  orgId: string;
  campaignId: string | null;
  fromRole: string;
  toRole?: string | null;
  kind: "PROPOSAL" | "DECISION" | "QUESTION" | "ANSWER" | "STRATEGY_CHANGE" | "ESCALATION" | "STATUS";
  content: string;
  structuredPayload?: unknown;
}) {
  const message = await db.bizDevAgentMessage.create({
    data: {
      orgId: params.orgId,
      campaignId: params.campaignId,
      fromRole: params.fromRole,
      toRole: params.toRole,
      kind: params.kind,
      content: params.content,
      structuredPayload: params.structuredPayload as never,
    },
  });
  publishAgentMessage(params.orgId, message);
  return message;
}
