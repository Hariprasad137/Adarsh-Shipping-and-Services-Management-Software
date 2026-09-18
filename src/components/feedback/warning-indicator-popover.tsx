"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";

type WarningIndicatorTone = "warning" | "destructive";

export type WarningIndicatorPopoverProps = {
  ariaLabel: string;
  description: string;
  eyebrow: string;
  meta?: string;
  tone?: WarningIndicatorTone;
  children: ReactNode;
  childrenClassName?: string;
  childrenLayout?: "grid" | "stack";
  surfaceClassName?: string;
};

export function WarningIndicatorPopover({
  ariaLabel,
  description,
  eyebrow,
  meta,
  tone = "warning",
  children,
  childrenClassName,
  childrenLayout = "grid",
  surfaceClassName,
}: WarningIndicatorPopoverProps) {
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [panelPosition, setPanelPosition] = useState({ top: 0, left: 0 });

  function syncPanelPosition() {
    const triggerRect = triggerRef.current?.getBoundingClientRect();
    if (!triggerRect) return;
    const panelWidth = panelRef.current?.offsetWidth ?? 352;
    const nextLeft = Math.min(
      Math.max(16, triggerRect.left + triggerRect.width / 2 - panelWidth / 2),
      window.innerWidth - panelWidth - 16,
    );
    setPanelPosition({ top: triggerRect.bottom + 12, left: nextLeft });
  }

  useEffect(() => {
    if (!isOpen) return;
    const frame = window.requestAnimationFrame(syncPanelPosition);
    window.addEventListener("resize", syncPanelPosition);
    window.addEventListener("scroll", syncPanelPosition, true);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", syncPanelPosition);
      window.removeEventListener("scroll", syncPanelPosition, true);
    };
  }, [isOpen]);

  const toneClass =
    tone === "destructive"
      ? "bg-rose-50 text-rose-600 border-rose-200 dark:bg-rose-950/30 dark:text-rose-400 dark:border-rose-800"
      : "bg-amber-50 text-amber-600 border-amber-200 dark:bg-amber-950/30 dark:text-amber-400 dark:border-amber-800";

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-label={ariaLabel}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        className={cn(
          "flex size-8 items-center justify-center rounded-full border",
          toneClass,
        )}
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          setIsOpen((current) => !current);
        }}
        onMouseEnter={() => setIsOpen(true)}
      >
        <AlertTriangle className="size-4" />
      </button>

      {isOpen && typeof document !== "undefined"
        ? createPortal(
            <div
              ref={panelRef}
              className="fixed z-[500] w-[22rem] max-w-[calc(100vw-2rem)]"
              role="dialog"
              aria-label={ariaLabel}
              style={panelPosition}
              onMouseLeave={() => setIsOpen(false)}
            >
              <div
                className={cn(
                  "rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-lg",
                  surfaceClassName,
                )}
              >
                <p
                  className={cn(
                    "text-[10px] font-bold uppercase tracking-wide",
                    tone === "destructive"
                      ? "text-rose-600 dark:text-rose-400"
                      : "text-amber-600 dark:text-amber-400",
                  )}
                >
                  {eyebrow}
                </p>
                <p className="mt-2 text-sm font-semibold leading-relaxed text-slate-800 dark:text-slate-100">
                  {description}
                </p>
                {meta ? (
                  <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                    {meta}
                  </p>
                ) : null}
                <div
                  className={cn(
                    childrenLayout === "stack"
                      ? "mt-3 flex flex-col gap-3"
                      : "mt-3 grid grid-cols-2 gap-2",
                    childrenClassName,
                  )}
                >
                  {children}
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
