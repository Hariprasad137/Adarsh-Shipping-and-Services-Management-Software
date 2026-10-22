"use client";

import * as React from "react";
import { ChevronDown } from "lucide-react";
import { motion } from "framer-motion";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

const wrapperVariants = {
  open: {
    scaleY: 1,
    opacity: 1,
    transition: { when: "beforeChildren", staggerChildren: 0.05 },
  },
  closed: {
    scaleY: 0.95,
    opacity: 0,
    transition: {
      duration: 0.15,
      when: "afterChildren",
      staggerChildren: 0.03,
      staggerDirection: -1,
    },
  },
};

const iconVariants = {
  open: { rotate: 180 },
  closed: { rotate: 0 },
};

const itemVariants = {
  open: { opacity: 1, y: 0, transition: { duration: 0.15 } },
  closed: { opacity: 0, y: -8, transition: { duration: 0.1 } },
};

// Radix unmounts its Popper/Portal content synchronously on close, even with
// forceMount, so the close animation is played manually: Radix is kept
// "open" for this long after a close request while the exit variants run,
// then the real close is committed. Covers worst case: 4 items at 0.03s
// stagger (reverse) + 0.1s item exit + wrapper's own 0.15s "afterChildren" tween.
const CLOSE_ANIMATION_MS = 380;

type DropdownSelectOption = {
  value: string;
  label: string;
  disabled?: boolean;
};

export type DropdownSelectProps = {
  ariaLabel?: string;
  className?: string;
  contentClassName?: string;
  defaultValue?: string;
  disabled?: boolean;
  emptyMessage?: string;
  id?: string;
  name?: string;
  onValueChange?: (value: string) => void;
  options: DropdownSelectOption[];
  placeholder?: string;
  required?: boolean;
  searchable?: boolean;
  searchPlaceholder?: string;
  triggerClassName?: string;
  value?: string;
};

export function DropdownSelect({
  ariaLabel,
  className,
  contentClassName,
  defaultValue = "",
  disabled,
  emptyMessage = "No matching options found.",
  id,
  name,
  onValueChange,
  options,
  placeholder = "Select an option",
  required,
  searchable = true,
  searchPlaceholder = "Type to filter options...",
  triggerClassName,
  value,
}: DropdownSelectProps) {
  const isControlled = value !== undefined;
  const searchInputId = React.useId();
  const searchInputRef = React.useRef<HTMLInputElement>(null);
  const contentRef = React.useRef<HTMLDivElement>(null);
  const [uncontrolledValue, setUncontrolledValue] =
    React.useState(defaultValue);
  const [open, setOpen] = React.useState(false);
  const [isClosing, setIsClosing] = React.useState(false);
  const closeTimerRef = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  const [searchQuery, setSearchQuery] = React.useState("");
  const selectedValue = isControlled ? value : uncontrolledValue;
  const selectedOption = options.find(
    (option) => option.value === selectedValue,
  );
  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredOptions = React.useMemo(() => {
    if (!searchable || normalizedQuery.length === 0) return options;
    return options.filter((option) => {
      const normalizedLabel = option.label.toLowerCase();
      const normalizedValue = option.value.toLowerCase();
      return (
        normalizedLabel.includes(normalizedQuery) ||
        normalizedValue.includes(normalizedQuery)
      );
    });
  }, [normalizedQuery, options, searchable]);

  React.useEffect(() => {
    if (!open || !searchable) return;

    const frame = window.requestAnimationFrame(() => {
      const input = searchInputRef.current;
      if (!input) return;
      input.focus();
      const nextPosition = input.value.length;
      input.setSelectionRange(nextPosition, nextPosition);
    });

    return () => window.cancelAnimationFrame(frame);
  }, [open, searchable]);

  React.useEffect(() => {
    return () => window.clearTimeout(closeTimerRef.current);
  }, []);

  function requestClose() {
    window.clearTimeout(closeTimerRef.current);
    setIsClosing(true);
    setSearchQuery("");
    closeTimerRef.current = setTimeout(() => {
      setOpen(false);
      setIsClosing(false);
    }, CLOSE_ANIMATION_MS);
  }

  function handleValueChange(nextValue: string) {
    if (!isControlled) setUncontrolledValue(nextValue);
    onValueChange?.(nextValue);
    requestClose();
  }

  function handleOpenChange(nextOpen: boolean) {
    if (nextOpen) {
      window.clearTimeout(closeTimerRef.current);
      setIsClosing(false);
      setOpen(true);
      return;
    }
    if (!isClosing) requestClose();
  }

  function focusSelectableItem(direction: "first" | "last") {
    const items = contentRef.current?.querySelectorAll<HTMLElement>(
      "[role='menuitemradio']:not([data-disabled])",
    );
    if (!items || items.length === 0) return;
    const target = direction === "first" ? items[0] : items[items.length - 1];
    target?.focus();
  }

  function handleTriggerKeyDown(event: React.KeyboardEvent<HTMLButtonElement>) {
    if (!searchable || disabled) return;

    if (
      event.key.length === 1 &&
      !event.altKey &&
      !event.ctrlKey &&
      !event.metaKey
    ) {
      event.preventDefault();
      setSearchQuery((currentQuery) => `${currentQuery}${event.key}`);
      setOpen(true);
    }
  }

  function handleSearchKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      focusSelectableItem("first");
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      focusSelectableItem("last");
      return;
    }

    if (event.key !== "Escape") {
      event.stopPropagation();
    }
  }

  return (
    <div className={cn("relative", className)}>
      {name ? (
        <select
          aria-hidden="true"
          className="hidden"
          disabled={disabled}
          name={name}
          required={required}
          tabIndex={-1}
          value={selectedValue}
          onChange={() => undefined}
        >
          {!options.some((option) => option.value === "") ? (
            <option value="">{placeholder}</option>
          ) : null}
          {options.map((option) => (
            <option
              key={option.value}
              disabled={option.disabled}
              value={option.value}
            >
              {option.label}
            </option>
          ))}
        </select>
      ) : null}
      <DropdownMenu modal={false} open={open} onOpenChange={handleOpenChange}>
        <DropdownMenuTrigger asChild>
          <button
            id={id}
            aria-label={ariaLabel}
            type="button"
            disabled={disabled}
            onKeyDown={handleTriggerKeyDown}
            className={cn(
              "flex items-center justify-between gap-2 w-full px-3 py-2.5 text-sm text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:border-slate-300 dark:hover:border-slate-700 focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary/30 disabled:opacity-60 disabled:cursor-not-allowed [&_svg]:size-4 [&_svg]:text-slate-400 dark:[&_svg]:text-slate-500 [&_svg]:shrink-0",
              triggerClassName,
            )}
          >
            <span className={cn("truncate", !selectedOption && "text-slate-400 dark:text-slate-500")}>
              {selectedOption?.label ?? placeholder}
            </span>
            <motion.span
              animate={open && !isClosing ? "open" : "closed"}
              variants={iconVariants}
              transition={{ duration: 0.2 }}
              className="inline-flex"
            >
              <ChevronDown aria-hidden="true" />
            </motion.span>
          </button>
        </DropdownMenuTrigger>
        {open ? (
          <DropdownMenuContent
            align="start"
            asChild
            className={cn(
              "w-(--radix-dropdown-menu-trigger-width) bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-xl z-50 p-1.5",
              contentClassName,
            )}
          >
            <motion.div
              ref={contentRef}
              initial="closed"
              animate={isClosing ? "closed" : "open"}
              variants={wrapperVariants}
              style={{ transformOrigin: "top" }}
            >
              {searchable ? (
                  <div className="px-1 pb-1.5 mb-1 border-b border-slate-100 dark:border-slate-800">
                    <label className="sr-only" htmlFor={searchInputId}>
                      Filter options
                    </label>
                    <input
                      id={searchInputId}
                      ref={searchInputRef}
                      type="text"
                      value={searchQuery}
                      placeholder={searchPlaceholder}
                      className="w-full px-2.5 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 outline-none placeholder:text-slate-400 dark:placeholder:text-slate-500"
                      onChange={(event) => setSearchQuery(event.target.value)}
                      onKeyDown={handleSearchKeyDown}
                    />
                  </div>
                ) : null}
                <DropdownMenuRadioGroup
                  value={selectedValue}
                  onValueChange={handleValueChange}
                >
                  {filteredOptions.map((option) => (
                    <DropdownMenuRadioItem
                      key={option.value}
                      className="pl-2.5 pr-2.5 py-2 rounded-lg text-sm text-slate-700 dark:text-slate-200 cursor-pointer data-highlighted:bg-slate-100 dark:data-highlighted:bg-slate-800 data-[state=checked]:bg-primary/5 data-[state=checked]:font-semibold data-[state=checked]:text-primary [&>span:first-child]:hidden"
                      value={option.value}
                      disabled={option.disabled}
                    >
                      <motion.span variants={itemVariants} className="block">
                        {option.label}
                      </motion.span>
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
                {filteredOptions.length === 0 ? (
                  <div
                    className="px-2.5 py-2 text-xs text-slate-400 dark:text-slate-500"
                    role="status"
                    aria-live="polite"
                  >
                    {emptyMessage}
                  </div>
                ) : null}
            </motion.div>
          </DropdownMenuContent>
        ) : null}
      </DropdownMenu>
    </div>
  );
}
