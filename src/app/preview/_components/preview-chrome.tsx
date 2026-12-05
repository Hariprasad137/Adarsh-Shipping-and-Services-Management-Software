"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeft,
  Bell,
  Check,
  Moon,
  Plug,
  Plus,
  Search,
  Settings,
  Ship,
  Sun,
} from "lucide-react";
import { useEffect, useState } from "react";
import { PulseAvatar } from "@/components/cadra/primitives";

const NAV_ITEMS = [
  { href: "/preview/dashboard", label: "Dashboard" },
  { href: "/preview/sales", label: "Sales" },
  { href: "/preview/operations", label: "Operations" },
  { href: "/preview/stock", label: "Stock" },
  { href: "/preview/accounting", label: "Accounting" },
  { href: "/preview/hr", label: "HR" },
  { href: "/preview/reporting", label: "Reporting" },
];

const RAIL_ITEMS = [
  { icon: Search, label: "Search" },
  { icon: Plus, label: "Quick create" },
  { icon: Plug, label: "Integrations" },
  { icon: Settings, label: "Settings" },
];

type PulseTheme = "light" | "dark";
type PulseAccent = "ocean" | "sage" | "coral" | "amber";

const ACCENTS: { id: PulseAccent; swatch: string }[] = [
  { id: "ocean", swatch: "#2563a8" },
  { id: "sage", swatch: "#23795a" },
  { id: "coral", swatch: "#b8482a" },
  { id: "amber", swatch: "#976806" },
];

const THEME_KEY = "pulseTheme";
const ACCENT_KEY = "pulseAccent";

function readStoredTheme(): PulseTheme {
  if (typeof window === "undefined") return "light";
  const value = window.localStorage.getItem(THEME_KEY);
  return value === "dark" ? "dark" : "light";
}

function readStoredAccent(): PulseAccent {
  if (typeof window === "undefined") return "ocean";
  const value = window.localStorage.getItem(ACCENT_KEY);
  return ACCENTS.some((a) => a.id === value) ? (value as PulseAccent) : "ocean";
}

function RailButton({ icon: Icon, label, onClick }: { icon: typeof Search; label: string; onClick?: () => void }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      className="pulse-press flex h-9 w-9 items-center justify-center rounded-xl text-white/60 hover:text-white hover:bg-white/10"
    >
      <Icon size={16} />
    </button>
  );
}

function PulseThemeToggle({ theme, onToggle }: { theme: PulseTheme; onToggle: () => void }) {
  return (
    <RailButton icon={theme === "dark" ? Sun : Moon} label="Toggle Pulse theme" onClick={onToggle} />
  );
}

function PulseAccentPicker({ accent, onSelect }: { accent: PulseAccent; onSelect: (accent: PulseAccent) => void }) {
  return (
    <div className="hidden sm:flex items-center gap-1.5 border-l border-(--pulse-border) pl-3" role="group" aria-label="Pulse accent">
      {ACCENTS.map((a) => {
        const active = a.id === accent;
        return (
          <button
            key={a.id}
            type="button"
            title={a.id}
            aria-label={`${a.id} accent`}
            aria-pressed={active}
            onClick={() => onSelect(a.id)}
            className="pulse-press flex h-5 w-5 items-center justify-center rounded-full ring-2 ring-offset-1 ring-offset-(--pulse-surface) transition-all"
            style={{ background: a.swatch, borderColor: active ? a.swatch : "transparent" }}
          >
            {active ? <Check size={11} className="text-white" /> : null}
          </button>
        );
      })}
    </div>
  );
}

export function PreviewChrome({
  orgName,
  userName,
  children,
}: {
  orgName: string;
  userName: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [theme, setTheme] = useState<PulseTheme>("light");
  const [accent, setAccent] = useState<PulseAccent>("ocean");

  useEffect(() => {
    setTheme(readStoredTheme());
    setAccent(readStoredAccent());
  }, []);

  function toggleTheme() {
    setTheme((current) => {
      const next = current === "dark" ? "light" : "dark";
      window.localStorage.setItem(THEME_KEY, next);
      return next;
    });
  }

  function selectAccent(next: PulseAccent) {
    setAccent(next);
    window.localStorage.setItem(ACCENT_KEY, next);
  }

  return (
    <div className="pulse-shell min-h-screen" data-pulse-theme={theme} data-pulse-accent={accent}>
      <div className="pulse-mesh" aria-hidden="true">
        <i className="pulse-mesh-a" />
        <i className="pulse-mesh-b" />
        <i className="pulse-mesh-c" />
      </div>
      <div className="flex min-h-screen">
        <aside className="hidden lg:flex w-16 shrink-0 flex-col items-center gap-2 bg-(--pulse-ink) py-5 pulse-in">
          <Link
            href="/dashboard"
            title="Back to Monolith"
            className="pulse-press mb-3 flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white hover:bg-white/20"
          >
            <ArrowLeft size={16} />
          </Link>
          <div className="flex-1 flex flex-col gap-1">
            {RAIL_ITEMS.map((item) => (
              <RailButton key={item.label} icon={item.icon} label={item.label} />
            ))}
          </div>
          <PulseThemeToggle theme={theme} onToggle={toggleTheme} />
        </aside>

        <div className="flex-1 min-w-0">
          <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-(--pulse-border) bg-(--pulse-canvas)/90 backdrop-blur px-8 sm:px-10 lg:px-16 py-3 pulse-in-fast">
            <div className="flex items-center gap-3 min-w-0">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-(--pulse-ink) text-(--pulse-canvas)">
                <Ship size={16} />
              </span>
              <div className="min-w-0 leading-tight">
                <p className="text-sm font-bold truncate">Pulse</p>
                <p className="text-xs text-(--pulse-ink-faint) truncate">{orgName}</p>
              </div>
            </div>

            <nav className="hidden md:flex items-center gap-1 rounded-2xl bg-(--pulse-surface-soft) p-1" aria-label="Preview modules">
              {NAV_ITEMS.map((item) => {
                const active = pathname?.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`pulse-nav-pill pulse-press rounded-xl px-3.5 py-2 text-sm font-semibold ${
                      active ? "bg-(--pulse-ink) text-(--pulse-canvas)" : "text-(--pulse-ink-soft) hover:text-(--pulse-ink)"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            <div className="flex items-center gap-3">
              <PulseAccentPicker accent={accent} onSelect={selectAccent} />
              <button
                type="button"
                aria-label="Notifications"
                className="pulse-press relative flex h-9 w-9 items-center justify-center rounded-xl text-(--pulse-ink-soft) hover:bg-(--pulse-surface-soft) hover:text-(--pulse-ink)"
              >
                <Bell size={16} />
                <span className="pulse-live-dot absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-(--pulse-accent) text-(--pulse-accent)" />
              </button>
              <PulseAvatar name={userName} size={34} className="pulse-pop" />
            </div>
          </header>

          <nav className="flex md:hidden items-center gap-1 overflow-x-auto px-4 py-2 border-b border-(--pulse-border)" aria-label="Preview modules (mobile)">
            {NAV_ITEMS.map((item) => {
              const active = pathname?.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-semibold ${
                    active ? "bg-(--pulse-ink) text-(--pulse-canvas)" : "bg-(--pulse-surface-soft) text-(--pulse-ink-soft)"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <main className="px-8 py-8 sm:px-10 lg:px-16 lg:py-10 max-w-425 mx-auto">{children}</main>
        </div>
      </div>
    </div>
  );
}
