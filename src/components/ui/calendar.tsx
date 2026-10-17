"use client";

import * as React from "react";
import {
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  addDays,
  addMonths,
  subMonths,
  isSameMonth,
  isSameDay,
  isToday as dateIsToday,
  isWeekend,
  format,
} from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

/**
 * Calendar — the single canonical month-grid primitive for the whole
 * Monolith Engine. Every "calendar" screen (communication, attendance,
 * leave) renders through this instead of reimplementing month-grid math
 * and its own cell styling.
 *
 * The grid/nav/token styling is fixed; what goes inside each day cell is
 * fully caller-defined via `renderDay`, so this covers event chips, leave
 * badges, attendance status, or a bare date picker equally.
 */

export interface CalendarDay {
  date: Date;
  isCurrentMonth: boolean;
  isToday: boolean;
  isWeekend: boolean;
  isSelected: boolean;
}

const DEFAULT_WEEKDAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function getMonthGridDays(month: Date, weekStartsOn: 0 | 1 = 1): Date[] {
  const monthStart = startOfMonth(month);
  const monthEnd = endOfMonth(month);
  const gridStart = startOfWeek(monthStart, { weekStartsOn });
  const gridEnd = endOfWeek(monthEnd, { weekStartsOn });

  const days: Date[] = [];
  let cursor = gridStart;
  while (cursor <= gridEnd) {
    days.push(cursor);
    cursor = addDays(cursor, 1);
  }
  return days;
}

export interface CalendarProps {
  /** Any date within the month to display. */
  month: Date;
  onMonthChange?: (next: Date) => void;
  weekStartsOn?: 0 | 1;
  selectedDate?: Date | null;
  onSelectDay?: (date: Date) => void;
  /** Content rendered below the day number inside each cell. */
  renderDay?: (day: CalendarDay) => React.ReactNode;
  /** Extra classes for one cell, merged with the base cell styling. */
  dayClassName?: (day: CalendarDay) => string;
  weekdayLabels?: string[];
  /** Built-in prev/next/month-year header. Default true. */
  header?: boolean;
  className?: string;
  /** Fixed per-cell min-height; default gives room for a couple of chips. */
  cellMinHeight?: number;
}

export function Calendar({
  month,
  onMonthChange,
  weekStartsOn = 1,
  selectedDate,
  onSelectDay,
  renderDay,
  dayClassName,
  weekdayLabels = DEFAULT_WEEKDAY_LABELS,
  header = true,
  className,
  cellMinHeight = 88,
}: CalendarProps) {
  const gridDays = React.useMemo(
    () => getMonthGridDays(month, weekStartsOn),
    [month, weekStartsOn],
  );

  return (
    <div className={cn("mnx-calendar", className)}>
      {header ? (
        <div className="flex items-center justify-between pb-3">
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Previous month"
            onClick={() => onMonthChange?.(subMonths(month, 1))}
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
          </Button>
          <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
            {format(month, "MMMM yyyy")}
          </span>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Next month"
            onClick={() => onMonthChange?.(addMonths(month, 1))}
          >
            <ChevronRight className="size-4" aria-hidden="true" />
          </Button>
        </div>
      ) : null}

      <div className="grid grid-cols-7 gap-1 pb-1 text-center text-[10px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
        {weekdayLabels.map((label) => (
          <div key={label}>{label}</div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {gridDays.map((date) => {
          const day: CalendarDay = {
            date,
            isCurrentMonth: isSameMonth(date, month),
            isToday: dateIsToday(date),
            isWeekend: isWeekend(date),
            isSelected: Boolean(selectedDate && isSameDay(date, selectedDate)),
          };

          const Cell = onSelectDay ? "button" : "div";

          return (
            <Cell
              key={date.toISOString()}
              type={onSelectDay ? "button" : undefined}
              onClick={onSelectDay ? () => onSelectDay(date) : undefined}
              className={cn(
                "flex flex-col items-start gap-1 rounded-lg border border-slate-200/80 p-1.5 text-left transition-colors dark:border-slate-800",
                day.isCurrentMonth
                  ? "bg-white dark:bg-slate-900"
                  : "bg-slate-50 text-slate-400 dark:bg-slate-900/40 dark:text-slate-600",
                day.isWeekend && day.isCurrentMonth && "bg-slate-50/80 dark:bg-slate-900/60",
                day.isSelected && "border-(--frappe-primary) ring-1 ring-(--frappe-primary)",
                onSelectDay && "cursor-pointer hover:border-(--frappe-primary)/50",
                dayClassName?.(day),
              )}
              style={{ minHeight: cellMinHeight }}
            >
              <span
                className={cn(
                  "flex size-6 items-center justify-center rounded-full text-xs font-semibold",
                  day.isToday
                    ? "bg-(--frappe-primary) text-white"
                    : "text-slate-700 dark:text-slate-300",
                )}
              >
                {format(date, "d")}
              </span>
              {renderDay ? (
                <div className="w-full min-w-0 flex-1 space-y-1">{renderDay(day)}</div>
              ) : null}
            </Cell>
          );
        })}
      </div>
    </div>
  );
}
