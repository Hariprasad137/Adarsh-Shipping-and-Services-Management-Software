import { getSessionOrUnauth } from "@/lib/api-helpers";
import { listAgentMessages } from "@/modules/biz-dev-agents/service";
import { subscribeToAgentMessages } from "@/modules/biz-dev-agents/agent-runtime/realtime";

/**
 * Live inter-agent chat feed. Pushes via the in-process pub/sub (realtime.ts)
 * for low latency, but ALSO polls the DB every 4s for anything the push
 * missed (a different server instance wrote it, or this instance restarted
 * mid-stream) — the DB row is always the source of truth, the push is only
 * an optimization. See docs/biz-dev-agents/inputs.md for why this diverges
 * from the notifications/stream route it's otherwise modeled on.
 */
export async function GET(req: Request) {
  const { session, error } = await getSessionOrUnauth();
  if (error) return error;

  const orgId = session!.user.orgId!;
  const campaignId = new URL(req.url).searchParams.get("campaignId");
  const encoder = new TextEncoder();

  let unsubscribe: (() => void) | null = null;
  let heartbeat: ReturnType<typeof setInterval> | null = null;
  let pollInterval: ReturnType<typeof setInterval> | null = null;
  let lastSeenId: string | undefined;

  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: string, data: unknown) => {
        controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
      };

      const initial = await listAgentMessages(orgId, campaignId);
      if (initial.length > 0) lastSeenId = initial[initial.length - 1].id;
      send("sync", initial);

      unsubscribe = subscribeToAgentMessages(orgId, (message) => {
        if (campaignId && message.campaignId !== campaignId) return;
        lastSeenId = message.id;
        send("message", message);
      });

      pollInterval = setInterval(async () => {
        const fresh = await listAgentMessages(orgId, campaignId, lastSeenId);
        for (const message of fresh) {
          lastSeenId = message.id;
          send("message", message);
        }
      }, 4000);

      heartbeat = setInterval(() => send("ping", { t: Date.now() }), 15000);
    },
    cancel() {
      unsubscribe?.();
      if (heartbeat) clearInterval(heartbeat);
      if (pollInterval) clearInterval(pollInterval);
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-store, no-cache, must-revalidate",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
