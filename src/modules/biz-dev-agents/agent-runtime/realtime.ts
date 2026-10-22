import type { BizDevAgentMessage } from "@/generated/prisma/client";

/**
 * In-process pub/sub, same shape as notifications/realtime.ts — but here it
 * is a PUSH OPTIMIZATION ONLY. BizDevAgentMessage rows are the source of
 * truth (written before this is ever called); a listener that never fires
 * (different process, mid-restart) is still caught by the client's
 * poll-fallback against listAgentMessages(afterId). Never rely on this alone.
 */

type MessageListener = (message: BizDevAgentMessage) => void;

const globalForBizDev = globalThis as unknown as {
  bizDevMessageListeners?: Map<string, Set<MessageListener>>;
};

function getListeners() {
  if (!globalForBizDev.bizDevMessageListeners) {
    globalForBizDev.bizDevMessageListeners = new Map();
  }
  return globalForBizDev.bizDevMessageListeners;
}

export function subscribeToAgentMessages(orgId: string, listener: MessageListener) {
  const listeners = getListeners();
  const orgListeners = listeners.get(orgId) ?? new Set<MessageListener>();
  orgListeners.add(listener);
  listeners.set(orgId, orgListeners);

  return () => {
    orgListeners.delete(listener);
    if (orgListeners.size === 0) listeners.delete(orgId);
  };
}

export function publishAgentMessage(orgId: string, message: BizDevAgentMessage) {
  const orgListeners = getListeners().get(orgId);
  if (!orgListeners || orgListeners.size === 0) return;
  for (const listener of orgListeners) listener(message);
}
