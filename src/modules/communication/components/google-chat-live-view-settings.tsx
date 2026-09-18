"use client";

import { useState, useTransition } from "react";
import { AlertTriangle } from "lucide-react";
import { toggleGoogleChatLiveView } from "@/modules/communication/actions/google-chat-live-view";
import { CommunicationBadge, CommunicationButton, CommunicationPanel, CommunicationPanelHeader } from "@/modules/communication/components/workspace/communication-workspace";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

function CommAlert({
  variant = "warning",
  children,
}: {
  variant?: "warning" | "success" | "danger";
  children: ReactNode;
}) {
  return (
    <div
      role="alert"
      className={cn(
        "flex items-center gap-2 rounded-xl border px-4 py-3 text-sm leading-relaxed",
        variant === "success" &&
          "border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400",
        variant === "danger" &&
          "border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400",
        variant === "warning" &&
          "border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400",
      )}
    >
      {children}
    </div>
  );
}

export function GoogleChatLiveViewSettings({ enabled }: { enabled: boolean }) {
  const [isEnabled, setIsEnabled] = useState(enabled);
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState<{
    text: string;
    type: "success" | "error";
  } | null>(null);

  function handleToggle() {
    const nextValue = !isEnabled;
    setIsEnabled(nextValue);
    setMessage(null);

    startTransition(async () => {
      const result = await toggleGoogleChatLiveView(nextValue);
      if (result.success) {
        setMessage({
          text: nextValue
            ? "Google Chat Live View enabled. Its workspace tab is now available."
            : "Google Chat Live View disabled.",
          type: "success",
        });
        setTimeout(() => setMessage(null), 5000);
      } else {
        setIsEnabled(!nextValue);
        setMessage({
          text: result.error || "Failed to save setting.",
          type: "error",
        });
        setTimeout(() => setMessage(null), 6000);
      }
    });
  }

  return (
    <CommunicationPanel>
      <CommunicationPanelHeader
        eyebrow="Experimental"
        title="Google Chat live view"
        description="Attempt to embed the Google Chat web interface with a controlled fallback when Google blocks framing."
      />
      <div className="mnx-communication-panel-body">
        <CommAlert variant="warning">
          <AlertTriangle aria-hidden="true" />
          <span>
            This isolated feature does not change the existing Chat tab, sync
            jobs, OAuth connection, or job-space provisioning.
          </span>
        </CommAlert>
        <div className="mnx-communication-setting-row">
          <span>
            <strong>Live view availability</strong>
            <small>Disabled by default and loaded only when enabled.</small>
          </span>
          <CommunicationBadge variant="warning">
            Experimental
          </CommunicationBadge>
          <CommunicationButton
            id="gclv-settings-toggle"
            onClick={handleToggle}
            disabled={isPending}
            aria-label={
              isEnabled
                ? "Disable Google Chat Live View"
                : "Enable Google Chat Live View"
            }
            aria-pressed={isEnabled}
            size="compact"
          >
            {isPending ? "Saving…" : isEnabled ? "Enabled" : "Disabled"}
          </CommunicationButton>
        </div>
        {message ? (
          <CommAlert
            variant={message.type === "success" ? "success" : "danger"}
          >
            {message.text}
          </CommAlert>
        ) : null}
      </div>
    </CommunicationPanel>
  );
}
