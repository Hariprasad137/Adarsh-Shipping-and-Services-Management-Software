"use client";

import { useMemo, useState } from "react";
import { format } from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  OperationalDataTable,
  OperationalDataTableHeader,
} from "@/components/data-display/operational-data-table";
import { ButtonLink } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { WorkspaceDialog } from "@/components/layout/workspace-dialog";
import { Calendar } from "@/components/ui/calendar";

type Entry = {
  id: string;
  employeeName: string;
  leaveTypeName: string;
  fromDate: string;
  toDate: string;
  status: string;
};

const STATUS_VARIANT: Record<string, "success" | "warning" | "secondary"> = {
  pending: "warning",
  pending_approval: "warning",
  approved: "success",
};

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function toDateOnly(iso: string) {
  const d = new Date(iso);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

export function TeamCalendarClient({
  monthLabel,
  monthStart,
  prevMonthHref,
  nextMonthHref,
  reports,
  entries,
}: {
  monthLabel: string;
  monthStart: string;
  monthEnd: string;
  prevMonthHref: string;
  nextMonthHref: string;
  reports: { id: string; name: string }[];
  entries: Entry[];
}) {
  const [activeDay, setActiveDay] = useState<string | null>(null);

  // Detect overlapping leave (two or more team members out on the same
  // days) — a staffing-availability warning per spec §29.
  const overlapWarnings = useMemo(() => {
    const warnings: string[] = [];
    for (let i = 0; i < entries.length; i++) {
      for (let j = i + 1; j < entries.length; j++) {
        const a = entries[i];
        const b = entries[j];
        if (a.employeeName === b.employeeName) continue;
        const overlap = new Date(a.fromDate) <= new Date(b.toDate) && new Date(b.fromDate) <= new Date(a.toDate);
        if (overlap) {
          warnings.push(`${a.employeeName} and ${b.employeeName} have overlapping leave`);
        }
      }
    }
    return [...new Set(warnings)];
  }, [entries]);

  const entriesByDay = useMemo(() => {
    const start = toDateOnly(monthStart);
    const map = new Map<string, Entry[]>();
    for (const e of entries) {
      const from = toDateOnly(e.fromDate);
      const to = toDateOnly(e.toDate);
      for (let d = new Date(from); d <= to; d.setUTCDate(d.getUTCDate() + 1)) {
        if (d.getUTCMonth() !== start.getUTCMonth()) continue;
        const key = d.toISOString().slice(0, 10);
        const list = map.get(key) ?? [];
        list.push(e);
        map.set(key, list);
      }
    }
    return map;
  }, [monthStart, entries]);

  const calendarMonth = useMemo(() => toDateOnly(monthStart), [monthStart]);
  const dialogEntries = activeDay ? entriesByDay.get(activeDay) ?? [] : [];

  return (
    <div className="space-y-4">
      <OperationalDataTable>
        <OperationalDataTableHeader
          eyebrow="Leave management"
          title={`Team Leave Calendar — ${monthLabel}`}
          actions={
            <div className="flex items-center gap-1">
              <ButtonLink href={prevMonthHref} variant="outline" mode="icon" aria-label="Previous month">
                <ChevronLeft size={16} />
              </ButtonLink>
              <ButtonLink href={nextMonthHref} variant="outline" mode="icon" aria-label="Next month">
                <ChevronRight size={16} />
              </ButtonLink>
            </div>
          }
        />

        {overlapWarnings.length > 0 && (
          <div role="status" className="rounded-xl border border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/40 px-4 py-3 text-xs text-amber-800 dark:text-amber-300 space-y-0.5">
            {overlapWarnings.map((w) => (
              <p key={w} className="m-0">⚠ {w}</p>
            ))}
          </div>
        )}

        {reports.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400 py-10 text-center">No direct reports.</p>
        ) : (
          <div className="rounded-xl border border-slate-200/90 dark:border-slate-800 overflow-hidden p-2">
            <Calendar
              month={calendarMonth}
              weekStartsOn={0}
              weekdayLabels={WEEKDAYS}
              header={false}
              cellMinHeight={112}
              onSelectDay={(date) => {
                const key = format(date, "yyyy-MM-dd");
                if ((entriesByDay.get(key)?.length ?? 0) > 0) setActiveDay(key);
              }}
              renderDay={(day) => {
                const key = format(day.date, "yyyy-MM-dd");
                const dayEntries = entriesByDay.get(key) ?? [];
                if (dayEntries.length === 0) return null;
                return (
                  <>
                    {dayEntries.slice(0, 2).map((e) => (
                      <Badge key={e.id} variant={STATUS_VARIANT[e.status.toLowerCase()] ?? "secondary"} className="block w-full truncate text-left">
                        {e.employeeName}
                      </Badge>
                    ))}
                    {dayEntries.length > 2 && (
                      <span className="block text-[11px] font-medium text-(--frappe-primary)">
                        +{dayEntries.length - 2} more
                      </span>
                    )}
                  </>
                );
              }}
            />
          </div>
        )}
      </OperationalDataTable>

      <WorkspaceDialog
        open={activeDay !== null}
        onClose={() => setActiveDay(null)}
        eyebrow="Leave management"
        title={activeDay ? new Date(activeDay).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" }) : ""}
        size="compact"
      >
        <ul className="space-y-2">
          {dialogEntries.map((e) => (
            <li key={e.id} className="flex items-center justify-between gap-3 text-sm">
              <span className="font-medium text-slate-800 dark:text-slate-100">{e.employeeName}</span>
              <Badge variant={STATUS_VARIANT[e.status.toLowerCase()] ?? "secondary"}>{e.leaveTypeName}</Badge>
            </li>
          ))}
        </ul>
      </WorkspaceDialog>
    </div>
  );
}
