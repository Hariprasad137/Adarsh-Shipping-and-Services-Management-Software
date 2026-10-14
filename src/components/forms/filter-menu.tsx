"use client";

import Link from "next/link";
import { ChevronDown, ChevronRight, ListFilter } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

export type FilterMenuProps = {
  activeCount?: number;
  ariaLabel?: string;
  children: React.ReactNode;
  contentClassName?: string;
  label?: string;
  onOpenChange: (open: boolean) => void;
  open: boolean;
  title?: string;
};

export type FilterMenuCategory = {
  active?: boolean;
  key: string;
  label: string;
  value: string;
};

export type FilterMenuPanelOption = {
  key: string;
  label: string;
  note?: string;
  selected: boolean;
  onSelect: () => void;
};

export type FilterMenuPanelSection = FilterMenuCategory & {
  emptyLabel?: string;
  options: FilterMenuPanelOption[];
  viewAllLabel?: string;
  onViewAll?: () => void;
};

export type FilterActiveLink = {
  href: string;
  key: string;
  label: string;
};

export function FilterMenu({
  activeCount,
  ariaLabel = "Open filters",
  children,
  contentClassName = "w-[360px]",
  label = "Filter",
  onOpenChange,
  open,
}: FilterMenuProps) {
  return (
    <DropdownMenu modal={false} open={open} onOpenChange={onOpenChange}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={ariaLabel}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
        >
          <ListFilter size={14} aria-hidden="true" />
          {label ? <span>{label}</span> : null}
          {typeof activeCount === "number" && activeCount > 0 ? (
            <i
              aria-label={`${activeCount} active filters`}
              className="not-italic inline-flex items-center justify-center min-w-[1.1rem] h-[1.1rem] px-1 rounded-full bg-indigo-600 text-white text-[10px] font-bold"
            >
              {activeCount}
            </i>
          ) : null}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        side="bottom"
        sideOffset={8}
        className={cn(
          "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xl z-50 p-4",
          contentClassName,
        )}
      >
        {children}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function CategorizedFilterMenuPanel({
  activeCategoryKey,
  className,
  footer,
  headerActionLabel,
  onHeaderAction,
  onActiveCategoryChange,
  sections,
  title = "Filters",
}: {
  activeCategoryKey: string;
  className?: string;
  footer?: React.ReactNode;
  headerActionLabel?: React.ReactNode;
  onHeaderAction?: () => void;
  onActiveCategoryChange: (key: string) => void;
  sections: FilterMenuPanelSection[];
  title?: React.ReactNode;
}) {
  return (
    <div className={cn("w-full", className)}>
      <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
        <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider">
          {title}
        </h3>
        {headerActionLabel ? (
          <button
            type="button"
            onClick={onHeaderAction}
            className="text-xs font-semibold px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            {headerActionLabel}
          </button>
        ) : null}
      </div>
      <div className="divide-y divide-slate-100 dark:divide-slate-800">
        {sections.map((section) => {
          const isOpen = section.key === activeCategoryKey;

          return (
            <section key={section.key}>
              <button
                type="button"
                className="w-full flex items-center justify-between gap-3 py-2.5 text-left"
                aria-expanded={isOpen}
                onClick={() => onActiveCategoryChange(isOpen ? "" : section.key)}
              >
                <span className="flex items-center gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-200">
                  {isOpen ? (
                    <ChevronDown size={14} className="text-slate-400 dark:text-slate-500" aria-hidden="true" />
                  ) : (
                    <ChevronRight size={14} className="text-slate-400 dark:text-slate-500" aria-hidden="true" />
                  )}
                  <span>{section.label}</span>
                </span>
                <span className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 shrink-0">
                  {section.active ? (
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
                  ) : null}
                  <span className="truncate max-w-36">{section.value}</span>
                </span>
              </button>
              {isOpen ? (
                <div className="pb-3">
                  <div className="space-y-1 max-h-56 overflow-y-auto">
                    {section.options.length > 0 ? (
                      section.options.map((option) => (
                        <label
                          key={option.key}
                          className="flex items-center gap-2.5 px-2 py-1.5 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={option.selected}
                            onChange={option.onSelect}
                            className="w-4 h-4 accent-indigo-600 shrink-0"
                          />
                          <span className="min-w-0">
                            <span className="block text-sm text-slate-800 dark:text-slate-200 truncate">
                              {option.label}
                            </span>
                            {option.note ? (
                              <span className="block text-[11px] text-slate-400 dark:text-slate-500 truncate">
                                {option.note}
                              </span>
                            ) : null}
                          </span>
                        </label>
                      ))
                    ) : (
                      <p className="text-xs text-slate-400 dark:text-slate-500 px-2 py-1.5">
                        {section.emptyLabel ?? "No filters found."}
                      </p>
                    )}
                  </div>
                  {section.viewAllLabel ? (
                    <button
                      type="button"
                      onClick={section.onViewAll}
                      className="mt-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 px-2"
                    >
                      {section.viewAllLabel}
                    </button>
                  ) : null}
                </div>
              ) : null}
            </section>
          );
        })}
      </div>
      {footer ? <div className="pt-3 border-t border-slate-100 dark:border-slate-800">{footer}</div> : null}
    </div>
  );
}

export function FilterActiveLinks({
  className,
  clearHref,
  clearLabel = "Clear All",
  links,
}: {
  className?: string;
  clearHref?: string;
  clearLabel?: string;
  links: FilterActiveLink[];
}) {
  if (links.length === 0 && !clearHref) {
    return null;
  }

  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      {links.map((link) => (
        <Link
          key={link.key}
          href={link.href}
          className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
        >
          {link.label}
        </Link>
      ))}
      {clearHref ? (
        <Link
          href={clearHref}
          className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300"
        >
          {clearLabel}
        </Link>
      ) : null}
    </div>
  );
}
