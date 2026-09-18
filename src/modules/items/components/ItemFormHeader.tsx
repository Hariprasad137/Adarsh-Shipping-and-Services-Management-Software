"use client";

import { CrmButton } from "@/modules/crm/components";

import React from "react";
import { X } from "lucide-react";
import { useRouter } from "next/navigation";

interface ItemFormHeaderProps {
  title?: string;
  backPath?: string;
  onClose?: () => void;
}

export function ItemFormHeader({
  title = "New Item",
  backPath = "/crm/items",
  onClose,
}: ItemFormHeaderProps) {
  const router = useRouter();

  const handleClose = () => {
    if (onClose) {
      onClose();
    } else {
      router.push(backPath);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex-shrink-0">
      <div className="flex items-center justify-between px-6 py-3">
        <h1 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{title}</h1>
        <CrmButton
          type="button"
          onClick={handleClose}
          className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
          aria-label="Close form"
        >
          <X size={15} />
        </CrmButton>
      </div>
    </div>
  );
}
