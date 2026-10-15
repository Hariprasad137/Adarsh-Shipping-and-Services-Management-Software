"use client";

import { WorkspaceDialogLayer } from "@/components/layout/workspace-dialog";

import React, { useState, useEffect } from "react";
import { toast } from "@/modules/notifications/client";
import { Play, Loader2, Monitor, Terminal, X } from "lucide-react";
import { runJustdialImportAction } from "@/modules/crm/actions";

export function ImportButtons({
  isImporting,
  orgId,
}: {
  isImporting: boolean;
  orgId: string;
}) {
  const [runningImport, setRunningImport] = useState(false);
  const [wasTriggeredByUser, setWasTriggeredByUser] = useState(false);

  // Scraper status state
  const [status, setStatus] = useState<any>(null);
  const [screenshotUrl, setScreenshotUrl] = useState<string>("");
  const [showViewport, setShowViewport] = useState(false);
  const prevStatusRef = React.useRef<string>("");

  const handleImport = async () => {
    setRunningImport(true);
    setWasTriggeredByUser(true);
    setShowViewport(true);
    toast.info("Playwright browser launched. Running lead import task...");
    try {
      const res = await runJustdialImportAction();
      if (res.ok) {
        toast.info("Justdial scraper started in the background.");
      } else {
        toast.error(res.error || "Failed to start import.");
        setRunningImport(false);
        setWasTriggeredByUser(false);
        setShowViewport(false);
      }
    } catch (err: any) {
      toast.error(err.message || "An error occurred starting the import.");
      setRunningImport(false);
      setWasTriggeredByUser(false);
      setShowViewport(false);
    }
  };

  // Poll for progress updates
  const active = runningImport || isImporting;
  useEffect(() => {
    let intervalId: NodeJS.Timeout;
    if (active) {
      const poll = async () => {
        try {
          const res = await fetch(
            `/api/crm/justdial-live?orgId=${orgId}&t=${Date.now()}`,
          );
          if (res.ok) {
            const data = await res.json();
            setStatus(data.status);
            setScreenshotUrl(data.screenshot);
            const currentStatus = data.status?.status;

            // Auto-open viewport if running and triggered by user
            if (
              currentStatus === "RUNNING" &&
              wasTriggeredByUser &&
              !showViewport
            ) {
              setShowViewport(true);
            }

            // Check if scraper completed
            if (currentStatus === "SUCCESS" || currentStatus === "FAILED") {
              if (wasTriggeredByUser) {
                if (currentStatus === "SUCCESS") {
                  toast.success(
                    data.status?.currentStep ||
                      "Justdial leads imported successfully!",
                  );
                } else {
                  toast.error(data.status?.currentStep || "Import run failed.");
                }
              }
              setWasTriggeredByUser(false);
              setRunningImport(false);
              window.location.reload();
            }
            prevStatusRef.current = currentStatus || "";
          }
        } catch (e) {
          console.error("[Live Viewport] Polling failed:", e);
        }
      };

      poll();
      intervalId = setInterval(poll, 2000);
    } else {
      setStatus(null);
      setScreenshotUrl("");
      setShowViewport(false);
    }

    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [active, orgId, wasTriggeredByUser, showViewport]);

  const isPending = runningImport || isImporting;

  return (
    <>
      <div className="flex items-center gap-2">
        {/* Show Viewport if importer is running */}
        {active && (
          // eslint-disable-next-line no-restricted-syntax -- Stitch-driven rebuild, plain Tailwind control by design.
          <button
            type="button"
            onClick={() => setShowViewport(true)}
            className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-indigo-600 dark:text-indigo-400 px-3 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer mr-1 animate-pulse"
            title="Show live scraper progress window"
          >
            <Monitor className="size-3.5" />
            <span>Show Viewport</span>
          </button>
        )}

        {/* eslint-disable-next-line no-restricted-syntax -- Stitch-driven rebuild, plain Tailwind control by design. */}
        <button
          type="button"
          onClick={handleImport}
          disabled={isPending}
          className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white px-4 py-2 rounded-lg text-sm font-bold transition-all shadow-sm cursor-pointer"
          title="Trigger manual browser scraper run"
        >
          {runningImport ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Play className="size-4 text-white" />
          )}
          <span>
            {runningImport
              ? "Running Import..."
              : isImporting
                ? "Import Active..."
                : "Run Import Now"}
          </span>
        </button>
      </div>

      {/* Embedded Live Browser Viewport Modal */}
      {showViewport && (
        <WorkspaceDialogLayer
          open={showViewport}
          onClose={() => setShowViewport(false)}
          size="workspace"
          labelledBy="justdial-live-viewport-title"
        >
          <div className="relative w-full bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl shadow-xl overflow-hidden flex flex-col max-h-[85vh]">
            {/* Mock Browser Header */}
            <div className="flex items-center justify-between bg-white dark:bg-slate-900 border-b border-slate-200/90 dark:border-slate-800 px-4 py-3 shrink-0">
              <div className="flex items-center gap-6 w-full">
                {/* Window Dots */}
                <div className="flex gap-1.5 shrink-0">
                  <span className="size-3 rounded-full bg-rose-500" />
                  <span className="size-3 rounded-full bg-amber-500" />
                  <span className="size-3 rounded-full bg-emerald-500" />
                </div>

                {/* Mock Address Bar */}
                <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 px-3 py-1 rounded-lg text-xs text-slate-500 dark:text-slate-400 w-full max-w-2xl font-mono select-none">
                  <Loader2 className="size-3 text-indigo-600 dark:text-indigo-400 animate-spin shrink-0" />
                  <span id="justdial-live-viewport-title" className="truncate">
                    {status?.currentUrl ||
                      "https://wap.justdial.com/analytics/enquiries"}
                  </span>
                </div>
              </div>

              {/* Close/Minimize */}
              {/* eslint-disable-next-line no-restricted-syntax -- Stitch-driven rebuild, plain Tailwind control by design. */}
              <button
                type="button"
                onClick={() => setShowViewport(false)}
                aria-label="Minimize viewport"
                className="ml-4 flex items-center gap-1 px-3 py-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 rounded-lg text-xs font-semibold transition-all cursor-pointer shrink-0"
              >
                <X className="size-3.5" />
                Minimize Viewport
              </button>
            </div>

            {/* Viewport & Logs Panel Split */}
            <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-200 dark:divide-slate-800 overflow-hidden grow">
              {/* Left Side: Live Screenshot Viewport (2 cols) */}
              <div className="md:col-span-2 p-4 flex flex-col justify-between bg-white dark:bg-slate-900 overflow-y-auto">
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span className="flex items-center gap-1.5">
                      <span className="size-2 rounded-full bg-emerald-500 animate-pulse" />
                      Live Headless Scraper Stream
                    </span>
                    <span className="font-mono text-slate-500 dark:text-slate-400">
                      {status?.timestamp
                        ? `Updated: ${new Date(status.timestamp).toLocaleTimeString()}`
                        : "Initializing..."}
                    </span>
                  </div>

                  {/* Screenshot Image Frame */}
                  <div className="border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800/60 overflow-hidden aspect-video relative flex items-center justify-center shadow-inner group">
                    {screenshotUrl ? (
                      <img
                        src={screenshotUrl}
                        alt="Playwright Scraper Screenshot"
                        className="w-full h-full object-contain object-top"
                        onError={(e) => {
                          e.currentTarget.style.opacity = "0";
                        }}
                        onLoad={(e) => {
                          e.currentTarget.style.opacity = "1";
                        }}
                      />
                    ) : (
                      <div className="text-center space-y-2 text-slate-500 dark:text-slate-400">
                        <Loader2 className="size-8 animate-spin mx-auto text-indigo-600 dark:text-indigo-400" />
                        <p className="text-xs">
                          Connecting to headless browser...
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Scraper Status details */}
                <div className="mt-4 p-3 bg-slate-50 dark:bg-slate-800/60 rounded-lg border border-slate-200 dark:border-slate-700 space-y-2 shrink-0">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-900 dark:text-slate-100">
                    <span>STATUS: {status?.status || "RUNNING"}</span>
                    <span>
                      Ingesting: {status?.processedCount ?? 0} /{" "}
                      {status?.totalCount ?? 0}
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 dark:bg-slate-900 rounded-full h-2 overflow-hidden border border-slate-200 dark:border-slate-700">
                    <div
                      className="bg-indigo-600 h-full transition-all duration-500"
                      style={{
                        width: `${
                          status?.totalCount > 0
                            ? Math.min(
                                100,
                                ((status.processedCount || 0) /
                                  status.totalCount) *
                                  100,
                              )
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    <span className="text-indigo-600 dark:text-indigo-400 font-semibold">
                      Active Step:
                    </span>{" "}
                    {status?.currentStep || "Booting RPA worker..."}
                  </p>
                </div>
              </div>

              {/* Right Side: Log Console (1 col) */}
              <div className="p-4 bg-white dark:bg-slate-900 flex flex-col justify-between overflow-hidden">
                <div className="space-y-3 flex flex-col overflow-hidden h-full">
                  <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 shrink-0">
                    <Terminal className="size-4 text-indigo-600 dark:text-indigo-400" />
                    <span className="font-semibold uppercase tracking-wider">
                      Console Output Logs
                    </span>
                  </div>

                  {/* Terminal Box */}
                  <div className="bg-slate-950 border border-slate-800 p-3 rounded-lg font-mono text-[11px] text-emerald-400 overflow-y-auto space-y-1.5 grow leading-relaxed min-h-45 md:max-h-full shadow-inner select-text">
                    {status?.logs && status.logs.length > 0 ? (
                      status.logs.map((log: string, idx: number) => (
                        <div
                          key={idx}
                          className="whitespace-pre-wrap select-text"
                        >
                          <span className="text-slate-500 select-none mr-1.5">
                            &gt;
                          </span>
                          {log}
                        </div>
                      ))
                    ) : (
                      <div className="text-slate-500 italic">
                        Initializing console logs output buffer...
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </WorkspaceDialogLayer>
      )}
    </>
  );
}
