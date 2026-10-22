"use client";

import * as React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { useLiveSnapshot } from "./use-live-snapshot";
import { AmbientGlobe } from "@/components/three/ambient-globe";

const TONE_HEX: Record<string, string> = {
  accent: "var(--frappe-primary)",
  info: "#0ea5e9",
  success: "#10b981",
  warning: "#f59e0b",
  danger: "#f43f5e",
  neutral: "#94a3b8",
};

export type ChartTone = "accent" | "info" | "success" | "warning" | "danger" | "neutral";

/**
 * Real SVG line + gradient-area trend chart. Scales to the series' own
 * min/max — never hardcode curve coordinates. Per docs/STITCH_UI_DESIGN_SYSTEM.md
 * §2 "Trend line/area chart" pattern.
 */
export function TrendAreaChart({
  series,
  tone = "accent",
  height = 96,
  className,
  showLabels = true,
  showEmptyState = true,
}: {
  series: Array<{ label: string; value: number }>;
  tone?: ChartTone;
  height?: number;
  className?: string;
  showLabels?: boolean;
  showEmptyState?: boolean;
}) {
  const gradientId = React.useId();
  const allZero = series.length === 0 || series.every((d) => d.value === 0);

  if (allZero) {
    if (!showEmptyState) return <div className={className} style={{ height }} aria-hidden="true" />;
    return (
      <div
        className={cn(
          "flex items-center justify-center rounded-xl border border-dashed border-slate-200 dark:border-slate-800 text-xs text-slate-400 dark:text-slate-500",
          className,
        )}
        style={{ height }}
      >
        No activity in this period yet
      </div>
    );
  }

  const chartW = 280;
  const chartH = height;
  const values = series.map((d) => d.value);
  const maxValue = Math.max(...values);
  const minValue = Math.min(0, ...values);
  const range = maxValue - minValue || 1;
  const stepX = series.length > 1 ? chartW / (series.length - 1) : chartW;

  const points = series.map(
    (d, i) => `${i * stepX},${chartH - ((d.value - minValue) / range) * chartH}`,
  );
  const linePath = `M${points.join(" L")}`;
  const areaPath = `${linePath} L${chartW},${chartH} L0,${chartH} Z`;
  const color = TONE_HEX[tone];

  return (
    <div className={cn("w-full", className)} role="img" aria-label="Trend chart">
      <svg
        viewBox={`0 0 ${chartW} ${chartH}`}
        preserveAspectRatio="none"
        className="w-full transition-[d] duration-500 ease-out"
        style={{ height }}
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.28} />
            <stop offset="100%" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        <path d={areaPath} fill={`url(#${gradientId})`} className="transition-all duration-500 ease-out" />
        <path
          d={linePath}
          fill="none"
          stroke={color}
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="transition-all duration-500 ease-out"
        />
      </svg>
      {showLabels ? (
        <div className="mt-1.5 flex justify-between text-[10px] text-slate-400 dark:text-slate-500">
          <span>{series[0]?.label}</span>
          <span>{series[series.length - 1]?.label}</span>
        </div>
      ) : null}
    </div>
  );
}

/**
 * Real SVG stacked-arc donut. Per Stitch §2 "Donut chart" pattern — segment
 * lengths come from real percentages, never hardcoded.
 */
export function DonutChart({
  segments,
  centerLabel,
  size = 128,
  className,
}: {
  segments: Array<{ label: string; value: number; tone?: ChartTone }>;
  centerLabel?: React.ReactNode;
  size?: number;
  className?: string;
}) {
  const total = segments.reduce((sum, s) => sum + s.value, 0);
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  let offsetAccum = 0;

  return (
    <div className={cn("flex items-center gap-4", className)}>
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg viewBox="0 0 100 100" className="-rotate-90" style={{ width: size, height: size }}>
          <circle
            cx="50"
            cy="50"
            fill="none"
            r={radius}
            stroke="currentColor"
            className="text-slate-100 dark:text-slate-800"
            strokeWidth="12"
          />
          {total > 0
            ? segments.map((seg) => {
                const length = (seg.value / total) * circumference;
                const dashOffset = circumference - offsetAccum;
                offsetAccum += length;
                return (
                  <circle
                    key={seg.label}
                    cx="50"
                    cy="50"
                    fill="none"
                    r={radius}
                    stroke={TONE_HEX[seg.tone ?? "neutral"]}
                    strokeDasharray={`${length} ${circumference}`}
                    strokeDashoffset={dashOffset}
                    strokeWidth="12"
                    className="transition-all duration-500 ease-out"
                  />
                );
              })
            : null}
        </svg>
        {centerLabel ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            {centerLabel}
          </div>
        ) : null}
      </div>
      <ul className="space-y-1.5 text-xs">
        {segments.map((seg) => (
          <li key={seg.label} className="flex items-center gap-2">
            <span
              className="size-2 shrink-0 rounded-full"
              style={{ backgroundColor: TONE_HEX[seg.tone ?? "neutral"] }}
            />
            <span className="font-medium text-slate-600 dark:text-slate-300">{seg.label}</span>
            <strong className="font-bold text-slate-800 dark:text-slate-100">
              {total === 0 ? 0 : Math.round((seg.value / total) * 100)}%
            </strong>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Radial progress ring (capacity/percentage tile). Per Stitch §2 pattern —
 * 0.88 scales a 0-100 percent to the r=14 ring's ~88-unit circumference.
 */
export function RadialProgressRing({
  percent,
  tone = "accent",
  size = 56,
  label,
  className,
}: {
  percent: number;
  tone?: ChartTone;
  size?: number;
  label?: React.ReactNode;
  className?: string;
}) {
  const clamped = Math.max(0, Math.min(100, percent));

  return (
    <div className={cn("relative shrink-0", className)} style={{ width: size, height: size }}>
      <svg viewBox="0 0 36 36" className="-rotate-90" style={{ width: size, height: size }}>
        <circle
          cx="18"
          cy="18"
          fill="none"
          r="14"
          stroke="currentColor"
          className="text-slate-100 dark:text-slate-800"
          strokeWidth="3.5"
        />
        <circle
          cx="18"
          cy="18"
          fill="none"
          r="14"
          stroke={TONE_HEX[tone]}
          strokeDasharray={`${clamped * 0.88} 100`}
          strokeWidth="3.5"
          strokeLinecap="round"
          className="transition-all duration-500 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center text-xs font-bold text-slate-800 dark:text-slate-100">
        {label ?? `${Math.round(clamped)}%`}
      </div>
    </div>
  );
}

/**
 * Number that briefly pulses/highlights when its value changes — pairs with
 * useLiveSnapshot so a polled KPI tile visibly "arrives" rather than just
 * silently re-rendering. No fake tween — the number itself is always the
 * real latest value, this only animates the visual transition.
 */
export function LiveNumber({
  value,
  format,
  className,
}: {
  value: number;
  format?: (value: number) => string;
  className?: string;
}) {
  const [pulse, setPulse] = React.useState(false);
  const prevRef = React.useRef(value);

  React.useEffect(() => {
    if (prevRef.current !== value) {
      prevRef.current = value;
      setPulse(true);
      const timeout = setTimeout(() => setPulse(false), 600);
      return () => clearTimeout(timeout);
    }
  }, [value]);

  return (
    <span
      className={cn(
        "inline-block transition-colors duration-500",
        pulse && "text-(--frappe-primary)",
        className,
      )}
    >
      {format ? format(value) : value}
    </span>
  );
}

/** Small pulsing dot + "Live" caption for a panel header — real-time signal. */
export function LiveIndicator({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400", className)}>
      <span className="relative flex size-2">
        <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-75" />
        <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
      </span>
      Live
    </span>
  );
}

/**
 * One self-contained "live" metric tile — sized and styled to drop straight
 * into an existing KPI grid as just another tile, not a second stacked
 * panel. Carries its own sparkline background and a tiny decorative 3D
 * accent (AmbientGlobe), polls via useLiveSnapshot internally so callers
 * only pass an action + initial value. This replaces the separate
 * "hero strip" pattern — one tile, not a duplicate row of the same numbers.
 */
export function LiveMetricTile<T>({
  action,
  initial,
  icon: Icon,
  label,
  value,
  detail,
  tone = "accent",
  accentColor,
  trend,
  href,
}: {
  action: () => Promise<T>;
  initial: T;
  icon: React.ComponentType<{ "aria-hidden"?: boolean; size?: number }>;
  label: string;
  value: (data: T) => React.ReactNode;
  detail?: (data: T) => React.ReactNode;
  tone?: ChartTone;
  accentColor?: string;
  trend?: (data: T) => Array<{ label: string; value: number }>;
  href?: string;
}) {
  const { data } = useLiveSnapshot(action, initial, 25000);
  const series = trend?.(data) ?? [];
  const toneClass: Record<ChartTone, string> = {
    accent: "bg-(--frappe-primary-soft) text-(--frappe-primary)",
    info: "bg-sky-50 text-sky-700 dark:bg-sky-500/10 dark:text-sky-400",
    success: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400",
    warning: "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400",
    danger: "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-400",
    neutral: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
  };

  const body = (
    <>
      {accentColor ? (
        <div className="pointer-events-none absolute -right-3 -top-3 h-16 w-16 opacity-40">
          <AmbientGlobe accentColor={accentColor} className="h-full w-full" />
        </div>
      ) : null}
      <div className="flex items-start justify-between gap-2">
        <span className={cn("flex h-7 w-7 shrink-0 items-center justify-center rounded-lg", toneClass[tone])}>
          <Icon aria-hidden size={15} />
        </span>
        <LiveIndicator />
      </div>
      <div>
        <span className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">
          {label}
        </span>
        <p className="mt-0.5 text-xl font-bold text-slate-800 dark:text-slate-100">{value(data)}</p>
        {detail ? <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{detail(data)}</p> : null}
      </div>
      {series.length > 0 ? (
        <TrendAreaChart series={series} tone={tone} height={28} showLabels={false} showEmptyState={false} className="-mb-1" />
      ) : null}
    </>
  );
  const tileClassName =
    "relative overflow-hidden flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-xs hover:border-(--frappe-primary-soft-border) transition-colors";

  if (href) {
    return (
      <Link href={href} className={tileClassName}>
        {body}
      </Link>
    );
  }
  return <div className={tileClassName}>{body}</div>;
}
