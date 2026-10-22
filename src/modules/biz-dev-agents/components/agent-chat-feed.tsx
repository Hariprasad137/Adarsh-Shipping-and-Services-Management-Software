"use client";

import { useEffect, useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

type AgentMessage = {
  id: string;
  fromRole: string;
  toRole: string | null;
  kind: string;
  content: string;
  createdAt: string;
};

function kindVariant(kind: string) {
  if (kind === "ESCALATION") return "destructive" as const;
  if (kind === "STRATEGY_CHANGE") return "warning" as const;
  if (kind === "DECISION") return "success" as const;
  return "secondary" as const;
}

/**
 * Live inter-agent chat feed. Connects to the SSE route, which pushes new
 * BizDevAgentMessage rows as they're written and also self-heals via its own
 * DB poll — this component just renders whatever arrives, in order.
 */
export function AgentChatFeed({ campaignId }: { campaignId?: string }) {
  const [messages, setMessages] = useState<AgentMessage[]>([]);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const url = campaignId
      ? `/api/biz-dev/messages/stream?campaignId=${campaignId}`
      : "/api/biz-dev/messages/stream";
    const source = new EventSource(url);

    source.addEventListener("sync", (e) => {
      setMessages(JSON.parse((e as MessageEvent).data));
    });
    source.addEventListener("message", (e) => {
      const message = JSON.parse((e as MessageEvent).data) as AgentMessage;
      setMessages((prev) => (prev.some((m) => m.id === message.id) ? prev : [...prev, message]));
    });

    return () => source.close();
  }, [campaignId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  return (
    <Card variant="plain" className="flex max-h-96 flex-col gap-2 overflow-y-auto p-4">
      {messages.length === 0 && (
        <p className="text-sm text-muted-foreground">No agent activity yet — waiting for the next run.</p>
      )}
      {messages.map((m) => (
        <div key={m.id} className="flex items-start gap-2 text-sm">
          <Badge variant={kindVariant(m.kind)}>{m.fromRole}</Badge>
          <span>{m.content}</span>
          <span className="ml-auto shrink-0 text-xs text-muted-foreground">
            {new Date(m.createdAt).toLocaleTimeString()}
          </span>
        </div>
      ))}
      <div ref={bottomRef} />
    </Card>
  );
}
