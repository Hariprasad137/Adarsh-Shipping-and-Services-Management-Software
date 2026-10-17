"use client";

import { Card } from "@/components/ui/card";
import { Calendar, type CalendarDay } from "@/components/ui/calendar";
import React, { useState, useEffect } from "react";
import { Fingerprint } from "lucide-react";
import { toast } from "@/modules/notifications/client";

interface AttendanceCalendarProps {
  onFetchCalendar: (year: number, month: number) => Promise<any[]>;
}

export function AttendanceCalendar({ onFetchCalendar }: AttendanceCalendarProps) {
  const [currentDate, setCurrentDate] = useState(new Date(2026, 5, 15)); // Jun 15, 2026 from prompt details
  const [daysByDate, setDaysByDate] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(false);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth(); // 0-indexed

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const fetched = await onFetchCalendar(year, month + 1);

        // Build 30 days grid for June 2026 or appropriate month
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        const map: Record<string, any> = {};
        for (let dayNum = 1; dayNum <= daysInMonth; dayNum++) {
          const dayDateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(dayNum).padStart(2, "0")}`;
          const punchMatch = fetched.find((p: any) => p.date === dayDateStr);

          const weekdayIndex = new Date(year, month, dayNum).getDay();
          const isWeekend = weekdayIndex === 0 || weekdayIndex === 6;

          map[dayDateStr] = {
            dateStr: dayDateStr,
            day: dayNum,
            isWeekend,
            inAt: punchMatch?.inAt ? new Date(punchMatch.inAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : null,
            outAt: punchMatch?.outAt ? new Date(punchMatch.outAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : null,
            status: punchMatch ? punchMatch.status : (dayNum < 15 && !isWeekend ? "Absent" : isWeekend ? "Weekend" : "Yet to log"),
            totalBreak: punchMatch?.totalBreakMins || 0,
          };
        }
        setDaysByDate(map);
      } catch (err: any) {
        toast.error("Failed to load attendance calendar data");
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [currentDate, onFetchCalendar]);

  return (
    <Card className="p-6 select-none">
      {/* Calendar Header */}
      <div className="flex items-center gap-2 border-b border-slate-100 pb-4 mb-6">
        <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
          <Fingerprint className="size-5 text-(--mn-color-warning)" />
          Attendance Ledger
        </h3>
      </div>

      {/* Calendar Grid */}
      {loading ? (
        <div className="h-64 flex items-center justify-center text-xs text-slate-400">
          Syncing calendar data...
        </div>
      ) : (
        <Calendar
          month={currentDate}
          onMonthChange={setCurrentDate}
          renderDay={(day: CalendarDay) => {
            const record = daysByDate[formatDateKey(day.date)];
            if (!record) return null;
            return (
              <div className="w-full space-y-1">
                <span className={`inline-block text-[9.5px] font-bold px-1.5 py-0.2 rounded-full ${
                  record.status === "PRESENT" || record.inAt
                    ? "bg-emerald-50 text-emerald-600 border border-emerald-100"
                    : record.status === "Absent"
                    ? "bg-rose-50 text-rose-500 border border-rose-100 animate-pulse"
                    : "bg-slate-50 text-slate-400 border border-slate-100"
                }`}>
                  {record.inAt ? "Logged" : record.status}
                </span>
                <div className="text-[10.5px]">
                  {record.inAt ? (
                    <>
                      <p className="text-slate-600 font-medium">In: <span className="font-bold text-slate-800">{record.inAt}</span></p>
                      <p className="text-slate-600 font-medium">Out: <span className="font-bold text-slate-800">{record.outAt || "--:--"}</span></p>
                    </>
                  ) : (
                    <p className="text-slate-400 italic font-medium">No punches logged</p>
                  )}
                </div>
              </div>
            );
          }}
          dayClassName={(day: CalendarDay) =>
            day.isToday ? "bg-(--mn-color-warning)/5 border-(--mn-color-warning)" : ""
          }
        />
      )}
    </Card>
  );
}

function formatDateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
