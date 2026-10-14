"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export type WorkspaceDialogSize =
  | "compact"
  | "default"
  | "wide"
  | "workspace";

const DIALOG_SIZE_CLASSES: Record<WorkspaceDialogSize, string> = {
  compact: "max-w-md",
  default: "max-w-lg",
  wide: "max-w-3xl",
  workspace: "max-w-6xl",
};

interface WorkspaceDialogLayerProps {
  children: React.ReactNode;
  className?: string;
  describedBy?: string;
  labelledBy?: string;
  onClose: () => void;
  open: boolean;
  size?: WorkspaceDialogSize;
  style?: React.CSSProperties;
}

interface WorkspaceDialogProps {
  children: React.ReactNode;
  className?: string;
  description?: React.ReactNode;
  eyebrow: string;
  footer?: React.ReactNode;
  onClose: () => void;
  open: boolean;
  size?: WorkspaceDialogSize;
  title: React.ReactNode;
}

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled]):not([type='hidden'])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "[tabindex]:not([tabindex='-1'])",
].join(",");

let bodyLockDepth = 0;
let bodyOverflowBeforeDialogs = "";
let bodyPaddingBeforeDialogs = "";

function lockDocumentScroll() {
  if (bodyLockDepth === 0) {
    bodyOverflowBeforeDialogs = document.body.style.overflow;
    bodyPaddingBeforeDialogs = document.body.style.paddingRight;

    const scrollbarWidth =
      window.innerWidth - document.documentElement.clientWidth;
    const computedPadding =
      Number.parseFloat(window.getComputedStyle(document.body).paddingRight) ||
      0;
    document.body.style.overflow = "hidden";
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${computedPadding + scrollbarWidth}px`;
    }
  }

  bodyLockDepth += 1;

  return () => {
    bodyLockDepth = Math.max(0, bodyLockDepth - 1);
    if (bodyLockDepth === 0) {
      document.body.style.overflow = bodyOverflowBeforeDialogs;
      document.body.style.paddingRight = bodyPaddingBeforeDialogs;
    }
  };
}

export function WorkspaceDialogLayer({
  children,
  className,
  describedBy,
  labelledBy,
  onClose,
  open,
  size = "default",
  style,
}: WorkspaceDialogLayerProps) {
  const surfaceRef = React.useRef<HTMLElement>(null);
  const onCloseRef = React.useRef(onClose);

  // Portals cannot be server-rendered, so the first client render must match the
  // server (nothing) and only mount the portal after hydration. Without this the
  // dialog subtree hydration-mismatches whenever it is open on initial load
  // (e.g. the /cha/jobs/new route renders this dialog open).
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  React.useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  React.useEffect(() => {
    if (!open) return;

    const previouslyFocused =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const unlockDocumentScroll = lockDocumentScroll();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        onCloseRef.current();
        return;
      }

      if (event.key !== "Tab") return;

      const surface = surfaceRef.current;
      if (!surface) return;

      const focusable = Array.from(
        surface.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
      ).filter(
        (element) =>
          element.getAttribute("aria-hidden") !== "true" &&
          element.getClientRects().length > 0,
      );

      if (focusable.length === 0) {
        event.preventDefault();
        surface.focus({ preventScroll: true });
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const activeElement = document.activeElement;

      if (
        event.shiftKey &&
        (activeElement === first || !surface.contains(activeElement))
      ) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    const focusFrame = window.requestAnimationFrame(() => {
      surfaceRef.current?.focus({ preventScroll: true });
    });

    return () => {
      window.cancelAnimationFrame(focusFrame);
      unlockDocumentScroll();
      window.removeEventListener("keydown", handleKeyDown);
      previouslyFocused?.focus({ preventScroll: true });
    };
  }, [open]);

  if (!open || !mounted || typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-slate-900/40 dark:bg-slate-950/60 backdrop-blur-sm"
        aria-hidden="true"
        onMouseDown={onClose}
      />
      <section
        ref={surfaceRef}
        className={cn(
          "relative w-full bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xl flex flex-col max-h-[90vh] overflow-hidden",
          DIALOG_SIZE_CLASSES[size],
          className,
        )}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        aria-describedby={describedBy}
        style={style}
        tabIndex={-1}
      >
        {children}
      </section>
    </div>,
    document.body,
  );
}

export function WorkspaceDialog({
  children,
  className,
  description,
  eyebrow,
  footer,
  onClose,
  open,
  size = "default",
  title,
}: WorkspaceDialogProps) {
  const generatedId = React.useId().replace(/:/g, "");
  const titleId = `mnx-dialog-title-${generatedId}`;
  const descriptionId = description
    ? `mnx-dialog-description-${generatedId}`
    : undefined;

  return (
    <WorkspaceDialogLayer
      className={className}
      describedBy={descriptionId}
      labelledBy={titleId}
      onClose={onClose}
      open={open}
      size={size}
    >
      <header className="flex items-start justify-between gap-4 px-6 py-5 border-b border-slate-100 dark:border-slate-800 shrink-0">
        <div className="min-w-0">
          <span className="text-[11px] font-bold tracking-widest text-slate-500 dark:text-slate-400 uppercase">
            {eyebrow}
          </span>
          <h2 id={titleId} className="text-xl font-bold text-slate-900 dark:text-slate-100 mt-1">
            {title}
          </h2>
          {description ? (
            <p id={descriptionId} className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {description}
            </p>
          ) : null}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close dialog"
          className="shrink-0 w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 dark:text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
        >
          <X size={17} />
        </button>
      </header>
      <div className="px-6 py-5 overflow-y-auto flex-1">{children}</div>
      {footer ? (
        <footer className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2 shrink-0">
          {footer}
        </footer>
      ) : null}
    </WorkspaceDialogLayer>
  );
}
