"use client";

import { useEffect, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

const AVATAR_TONES = [
  { bg: "#dbe6fb", fg: "#1d3a6e" },
  { bg: "#fde2d0", fg: "#8a3a10" },
  { bg: "#dff3e3", fg: "#1f6b3f" },
  { bg: "#f3dcee", fg: "#7c2a67" },
  { bg: "#fbe8b8", fg: "#7a5a06" },
];

function toneForString(value: string) {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) hash = (hash * 31 + value.charCodeAt(i)) >>> 0;
  return AVATAR_TONES[hash % AVATAR_TONES.length];
}

export function PulseAvatar({
  name,
  size = 32,
  className,
}: {
  name: string;
  size?: number;
  className?: string;
}) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
  const tone = toneForString(name || "?");
  return (
    <span
      className={cn("inline-flex shrink-0 items-center justify-center rounded-full font-bold", className)}
      style={{ width: size, height: size, fontSize: size * 0.38, background: tone.bg, color: tone.fg }}
    >
      {initials || "?"}
    </span>
  );
}

export function PulsePill({
  children,
  tone = "neutral",
  className,
}: {
  children: ReactNode;
  tone?: "neutral" | "good" | "warn" | "bad" | "accent";
  className?: string;
}) {
  const toneClass = {
    neutral: "bg-(--pulse-surface-soft) text-(--pulse-ink-soft)",
    good: "bg-(--pulse-good-soft) text-(--pulse-good)",
    warn: "bg-(--pulse-warn-soft) text-(--pulse-warn)",
    bad: "bg-(--pulse-bad-soft) text-(--pulse-bad)",
    accent: "bg-(--pulse-accent-soft) text-(--pulse-accent-strong)",
  }[tone];
  return (
    <span className={cn("inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold", toneClass, className)}>
      {children}
    </span>
  );
}

export function PulseSparkline({
  values,
  color = "currentColor",
  width = 96,
  height = 32,
  className,
}: {
  values: number[];
  color?: string;
  width?: number;
  height?: number;
  className?: string;
}) {
  if (values.length < 2) return null;
  const max = Math.max(...values);
  const min = Math.min(...values);
  const range = max - min || 1;
  const points = values.map((v, i) => {
    const x = (i / (values.length - 1)) * (width - 4) + 2;
    const y = height - 4 - ((v - min) / range) * (height - 8);
    return `${x},${y}`;
  });
  const path = `M${points.join(" L")}`;
  return (
    <svg viewBox={`0 0 ${width} ${height}`} width={width} height={height} className={className} aria-hidden="true">
      <path
        d={path}
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="pulse-draw-line"
        style={{ ["--pulse-dash" as string]: 260 }}
      />
    </svg>
  );
}

export function PulseStatCard({
  icon,
  label,
  value,
  caption,
  trend,
  spark,
  accentColor,
  variant = "plain",
  className,
}: {
  icon?: ReactNode;
  label: string;
  value: ReactNode;
  caption?: ReactNode;
  trend?: ReactNode;
  spark?: number[];
  accentColor?: string;
  variant?: "plain" | "dark" | "tint";
  className?: string;
}) {
  const cardClass = variant === "dark" ? "pulse-card-dark" : variant === "tint" ? "pulse-card-tint" : "pulse-card";
  const mutedClass = variant === "plain" ? "text-(--pulse-ink-soft)" : "opacity-70";
  return (
    <div className={cn(cardClass, "pulse-hover-lift p-5 flex flex-col justify-between min-h-27", className)}>
      <div className="flex items-center justify-between gap-2">
        <span className={cn("flex items-center gap-1.5 text-sm font-medium", mutedClass)}>
          {icon ? (
            <span
              className="flex h-6 w-6 items-center justify-center rounded-full [&_svg]:size-3.5"
              style={accentColor ? { background: `${accentColor}22`, color: accentColor } : undefined}
            >
              {icon}
            </span>
          ) : null}
          {label}
        </span>
        {trend}
      </div>
      <div className="mt-2 flex items-end justify-between gap-3">
        <span className="text-2xl font-bold tracking-tight">{value}</span>
        {spark && spark.length > 1 ? <PulseSparkline values={spark} color={accentColor ?? "var(--pulse-accent)"} /> : null}
      </div>
      {caption ? <div className={cn("mt-1 text-xs", mutedClass)}>{caption}</div> : null}
    </div>
  );
}

export function PulsePanel({
  icon,
  title,
  action,
  children,
  className,
  bodyClassName,
}: {
  icon?: ReactNode;
  title: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section className={cn("pulse-card pulse-hover-lift overflow-hidden", className)}>
      <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-(--pulse-border)">
        <div className="flex items-center gap-2 min-w-0">
          {icon ? <span className="text-(--pulse-ink-soft) [&_svg]:size-4">{icon}</span> : null}
          <h2 className="text-sm font-semibold text-(--pulse-ink) truncate">{title}</h2>
        </div>
        {action}
      </div>
      <div className={cn("p-5", bodyClassName)}>{children}</div>
    </section>
  );
}

export function PulseProgressBar({
  percent,
  tone = "accent",
  className,
}: {
  percent: number;
  tone?: "accent" | "good" | "warn" | "bad";
  className?: string;
}) {
  const clamped = Math.max(0, Math.min(100, percent));
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setWidth(clamped));
    return () => cancelAnimationFrame(frame);
  }, [clamped]);
  const fillClass = {
    accent: "bg-(--pulse-accent)",
    good: "bg-(--pulse-good)",
    warn: "bg-(--pulse-warn)",
    bad: "bg-(--pulse-bad)",
  }[tone];
  return (
    <div className={cn("h-1.5 w-full rounded-full bg-(--pulse-surface-soft) overflow-hidden", className)}>
      <div className={cn("h-full rounded-full pulse-progress-fill", fillClass)} style={{ width: `${width}%` }} />
    </div>
  );
}

export function PulseCountUp({
  value,
  prefix = "",
  suffix = "",
  decimals = 0,
  durationMs = 900,
  className,
}: {
  value: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  durationMs?: number;
  className?: string;
}) {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    let frame: number;
    const start = performance.now();
    const from = 0;
    function tick(now: number) {
      const elapsed = now - start;
      const progress = Math.min(1, elapsed / durationMs);
      const eased = 1 - (1 - progress) ** 3;
      setDisplay(from + (value - from) * eased);
      if (progress < 1) frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, durationMs]);

  const formatted = decimals > 0 ? display.toFixed(decimals) : Math.round(display).toLocaleString("en-IN");
  return (
    <span className={className}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}

export function PulseLiveClock({ initialIso }: { initialIso: string }) {
  const [now, setNow] = useState(() => new Date(initialIso));
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(id);
  }, []);
  return (
    <span className="font-mono tabular-nums">
      {now.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
    </span>
  );
}

export function PulseSegmented<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: string }[];
}) {
  return (
    <div className="inline-flex items-center gap-0.5 rounded-xl bg-(--pulse-surface-soft) p-1">
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            className={cn(
              "px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors pulse-press",
              active ? "bg-(--pulse-surface) text-(--pulse-ink) shadow-sm" : "text-(--pulse-ink-soft) hover:text-(--pulse-ink)",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

const TIMELINE_TONES = ["#4338ca", "#be123c", "#0f766e", "#b2680a", "#64748b"];

export function PulseDayTimeline({
  events,
  nowIso,
  startHour = 7,
  endHour = 18,
}: {
  events: { id: string; label: string; time: string }[];
  nowIso: string;
  startHour?: number;
  endHour?: number;
}) {
  const span = endHour - startHour;
  function percentFor(iso: string) {
    const d = new Date(iso);
    const hours = d.getHours() + d.getMinutes() / 60;
    return Math.max(0, Math.min(100, ((hours - startHour) / span) * 100));
  }
  const nowPercent = percentFor(nowIso);
  const hourMarks = Array.from({ length: Math.floor(span / 2) + 1 }, (_, i) => startHour + i * 2);

  return (
    <div className="relative mt-6 pt-2">
      <div className="relative h-0.5 w-full rounded-full bg-(--pulse-border)">
        <div className="absolute inset-y-0 left-0 rounded-full bg-(--pulse-accent)" style={{ width: `${nowPercent}%` }} />
        {events.map((event, i) => (
          <span
            key={event.id}
            title={event.label}
            className="pulse-pop absolute top-1/2 h-2.5 w-2.5 -translate-y-1/2 -translate-x-1/2 rounded-full ring-2 ring-(--pulse-surface)"
            style={{ left: `${percentFor(event.time)}%`, background: TIMELINE_TONES[i % TIMELINE_TONES.length] }}
          />
        ))}
        <span
          className="absolute top-1/2 flex -translate-y-1/2 -translate-x-1/2 items-center rounded-full bg-(--pulse-ink) px-2 py-0.5 text-[10px] font-bold text-(--pulse-canvas) whitespace-nowrap"
          style={{ left: `${nowPercent}%` }}
        >
          {new Date(nowIso).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}
        </span>
      </div>
      <div className="mt-3 flex justify-between text-xs text-(--pulse-ink-faint)">
        {hourMarks.map((h) => (
          <span key={h}>{h % 12 === 0 ? 12 : h % 12}{h < 12 ? "am" : "pm"}</span>
        ))}
      </div>
    </div>
  );
}

export function PulseEmpty({ icon, title, detail }: { icon?: ReactNode; title: string; detail?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-10 text-center">
      {icon ? <span className="mb-2 text-(--pulse-ink-faint) [&_svg]:size-6">{icon}</span> : null}
      <p className="text-sm font-medium text-(--pulse-ink-soft)">{title}</p>
      {detail ? <p className="mt-0.5 text-xs text-(--pulse-ink-faint)">{detail}</p> : null}
    </div>
  );
}
