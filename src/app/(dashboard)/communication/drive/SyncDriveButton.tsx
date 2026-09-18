"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw, CheckCircle2, AlertTriangle } from "lucide-react";
import { syncJobWorkspaceAction } from "./actions";
import { CommunicationButton } from "@/modules/communication/components/workspace/communication-workspace";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

function CommAlert({
  variant,
  children,
}: {
  variant: "success" | "warning";
  children: ReactNode;
}) {
  return (
    <div
      role="alert"
      className={cn(
        "flex items-center gap-2 rounded-xl border px-4 py-3 text-sm leading-relaxed",
        variant === "success"
          ? "border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400"
          : "border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400",
      )}
    >
      {children}
    </div>
  );
}

export default function SyncDriveButton({ jobId }: { jobId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSync = async () => {
    setLoading(true);
    setError(null);
    setSuccess(false);
    try {
      const res = await syncJobWorkspaceAction(jobId);
      if (res.ok) {
        setSuccess(true);
        router.refresh();
      } else {
        setError(res.error || "Failed to sync Drive folder");
      }
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "An unexpected error occurred during sync",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mnx-communication-inline-action">
      <CommunicationButton
        onClick={handleSync}
        disabled={loading}
        variant="primary"
      >
        <RefreshCw className={loading ? "mnx-state-spinner" : undefined} aria-hidden="true" />
        <span>{loading ? "Syncing Workspace..." : "Sync to Google Shared Drive"}</span>
      </CommunicationButton>

      {success && (
        <CommAlert variant="success">
          <CheckCircle2 aria-hidden="true" />
          <span>Workspace successfully provisioned & synced!</span>
        </CommAlert>
      )}

      {error && (
        <CommAlert variant="warning">
          <AlertTriangle aria-hidden="true" />
          <span>{error}</span>
        </CommAlert>
      )}
    </div>
  );
}
