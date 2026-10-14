"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { LockKeyhole, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ChaDialogLayer } from "@/modules/cha/components/workspace/cha-workspace";

interface AccessProhibitedCardProps {
  message: string;
  fallbackHref?: string;
}

export function AccessProhibitedCard({ message, fallbackHref = "/cha/jobs" }: AccessProhibitedCardProps) {
  const router = useRouter();
  const [isVisible, setIsVisible] = useState(true);
  const shouldReduceMotion = useReducedMotion();
  const transition = shouldReduceMotion ? { duration: 0 } : { duration: 0.24, ease: "easeOut" as const };

  const returnToPreviousPage = useCallback(() => {
    if (window.history.length > 1) {
      router.back();
      return;
    }

    router.replace(fallbackHref);
  }, [fallbackHref, router]);

  const dismiss = useCallback(() => {
    setIsVisible(false);
    window.setTimeout(returnToPreviousPage, shouldReduceMotion ? 0 : 180);
  }, [returnToPreviousPage, shouldReduceMotion]);

  useEffect(() => {
    const hideTimer = window.setTimeout(() => setIsVisible(false), 2800);
    const redirectTimer = window.setTimeout(returnToPreviousPage, 3000);

    return () => {
      window.clearTimeout(hideTimer);
      window.clearTimeout(redirectTimer);
    };
  }, [returnToPreviousPage]);

  return (
    <ChaDialogLayer
      open={isVisible}
      onClose={dismiss}
      size="compact"
      labelledBy="permission-denied-title"
    >
      <motion.div
        initial={shouldReduceMotion ? false : { opacity: 0 }}
        animate={isVisible ? { opacity: 1 } : { opacity: 0 }}
        transition={transition}
        aria-labelledby="permission-denied-title"
        aria-describedby="permission-denied-description"
        className="relative overflow-hidden px-6 py-7 text-center"
        >
          <Button
            type="button"
            aria-label="Close permission message"
            onClick={dismiss}
            className="absolute right-4 top-4 inline-flex size-9 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-400 shadow-sm transition-all hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:hover:border-rose-800 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
          >
            <X className="size-4" />
          </Button>

          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-rose-600 shadow-sm dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-400">
            <LockKeyhole className="size-7" strokeWidth={1.8} />
          </div>

          <h1
            id="permission-denied-title"
            className="mt-5 text-xl uppercase tracking-[0.16em] text-slate-900 dark:text-slate-100"
          >
            Permission Denied
          </h1>
          <p id="permission-denied-description" className="mx-auto mt-3 max-w-sm text-sm text-slate-500 dark:text-slate-400">
            You do not have permission to perform this action. You will be returned to the previous page in 3 seconds.
          </p>
          <p className="mx-auto mt-2 max-w-sm text-xs text-slate-500 dark:text-slate-400">{message}</p>

          <div className="mt-6 flex justify-center">
            <Button onClick={dismiss} className="gap-2 uppercase tracking-[0.14em]">
              Close
            </Button>
          </div>
      </motion.div>
    </ChaDialogLayer>
  );
}
