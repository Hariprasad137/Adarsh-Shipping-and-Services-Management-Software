"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  Moon,
  Search,
  Sun,
} from "lucide-react";
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type { Caps } from "@/lib/rbac";
import {
  getBreadcrumbLabels,
  subscribeBreadcrumb,
} from "@/lib/breadcrumb-store";
import {
  getSearchCommandEntries,
  rankSearchCommandEntries,
} from "@/lib/navigation";
import { getPathLabel, segmentToLabel } from "@/lib/route-labels";
import { MonolithAppSidebar } from "@/components/navigation/monolith-app-sidebar";
import { MonolithSearchCommand } from "@/components/navigation/monolith-search-command";
import { DayRail } from "@/components/layout/day-rail";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { useIsMobile } from "@/hooks/use-mobile";
import {
  MonaDesktopPet,
  MonaGuidanceOverlay,
  MonaProvider,
  useMonaChat,
} from "@/modules/mona/components";
import {
  MONA_PET_OPEN_SEARCH_EVENT,
  dispatchMonaPetRoute,
} from "@/modules/mona/pet-events";
import { DevConsoleErrorBoundary } from "@/components/dev-console/dev-console-error-boundary";
import { DevConsoleProfiler } from "@/components/dev-console/dev-console-profiler";
import { markRouteChangeStart, recordRouteLoadPing } from "@/components/dev-console/dev-console-perf-tracker";

const MonaChat = dynamic(
  () => import("@/modules/mona/components").then((module) => module.MonaChat),
  { ssr: false },
);

const DevConsole = dynamic(
  () => import("@/components/dev-console/dev-console").then((module) => module.DevConsole),
  { ssr: false },
);

export type MonolithTheme = "light" | "dark";
export type MonolithAccent = "blue" | "green" | "amber" | "violet";

export interface MonolithAppShellProps {
  children: React.ReactNode;
  caps: Caps;
  enabledFeatureIds: string[];
  enabledModuleIds: string[];
  isPlatformAdmin: boolean;
  userId: string;
  userEmail: string;
  userName: string;
}

export const monolithThemes: {
  id: MonolithTheme;
  label: string;
  icon: typeof Sun;
}[] = [
  { id: "light", label: "Light", icon: Sun },
  { id: "dark", label: "Dark", icon: Moon },
];

export const monolithAccentThemes: {
  id: MonolithAccent;
  label: string;
}[] = [
  { id: "blue", label: "Blue" },
  { id: "green", label: "Green" },
  { id: "amber", label: "Amber" },
  { id: "violet", label: "Violet" },
];

/*
 * Each accent maps to a theme-scoped hue ramp defined in
 * frappe-ui-design-system.css. The values here are `var()` references, not
 * literal colors, so the SAME inline style resolves to the light ramp in light
 * mode and the brighter dark ramp under [data-theme="dark"].
 */
const ACCENT_HUE_STOPS: Record<
  MonolithAccent,
  {
    primary: string;
    hover: string;
    active: string;
    soft: string;
    softBorder: string;
    fg: string;
  }
> = {
  blue: {
    primary: "var(--mn-hue-blue)",
    hover: "var(--mn-hue-blue-hover)",
    active: "var(--mn-hue-blue-active)",
    soft: "var(--mn-hue-blue-soft)",
    softBorder: "var(--mn-hue-blue-soft-border)",
    fg: "var(--mn-hue-blue-fg)",
  },
  green: {
    primary: "var(--mn-hue-green)",
    hover: "var(--mn-hue-green-hover)",
    active: "var(--mn-hue-green-active)",
    soft: "var(--mn-hue-green-soft)",
    softBorder: "var(--mn-hue-green-soft-border)",
    fg: "var(--mn-hue-green-fg)",
  },
  amber: {
    primary: "var(--mn-hue-amber)",
    hover: "var(--mn-hue-amber-hover)",
    active: "var(--mn-hue-amber-active)",
    soft: "var(--mn-hue-amber-soft)",
    softBorder: "var(--mn-hue-amber-soft-border)",
    fg: "var(--mn-hue-amber-fg)",
  },
  violet: {
    primary: "var(--mn-hue-violet)",
    hover: "var(--mn-hue-violet-hover)",
    active: "var(--mn-hue-violet-active)",
    soft: "var(--mn-hue-violet-soft)",
    softBorder: "var(--mn-hue-violet-soft-border)",
    fg: "var(--mn-hue-violet-fg)",
  },
};

/** Writes accent colors as inline styles on <html> so they always win the cascade, regardless of [data-accent] selector specificity fights elsewhere. */
function applyAccentInlineStyles(root: HTMLElement, accent: MonolithAccent) {
  const stops = ACCENT_HUE_STOPS[accent];
  root.style.setProperty("--frappe-primary", stops.primary);
  root.style.setProperty("--frappe-primary-hover", stops.hover);
  root.style.setProperty("--frappe-primary-active", stops.active);
  root.style.setProperty("--frappe-primary-soft", stops.soft);
  root.style.setProperty("--frappe-primary-soft-border", stops.softBorder);
  // --mnx-accent-text / --mnx-accent-contrast (used app-wide for accent-colored
  // text and for text-on-solid-accent-fill) resolve through these two.
  root.style.setProperty("--frappe-primary-strong", stops.active);
  root.style.setProperty("--frappe-primary-foreground", stops.fg);
}

const MonolithThemeContext = createContext<{
  accent: MonolithAccent;
  selectAccent: (accent: MonolithAccent) => void;
  selectTheme: (theme: MonolithTheme) => void;
  theme: MonolithTheme;
} | null>(null);

export function MonolithThemePicker({
  allowedThemes,
  ariaLabel = "Dashboard theme",
}: {
  allowedThemes?: readonly MonolithTheme[];
  ariaLabel?: string;
}) {
  const themeContext = useContext(MonolithThemeContext);
  if (!themeContext) return null;

  const visibleThemes = allowedThemes
    ? monolithThemes.filter((item) => allowedThemes.includes(item.id))
    : monolithThemes;

  return (
    <div
      className="flex items-center p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 text-xs"
      role="group"
      aria-label={ariaLabel}
    >
      {visibleThemes.map((item) => {
        const Icon = item.icon;
        const isActive = themeContext.theme === item.id;
        return (
          // eslint-disable-next-line no-restricted-syntax -- Stitch-driven rebuild, plain Tailwind control by design.
          <button
            type="button"
            key={item.id}
            onClick={() => themeContext.selectTheme(item.id)}
            aria-pressed={isActive}
            title={`${item.label} theme`}
            className={`flex items-center space-x-1 px-2.5 py-1 rounded-md transition-colors ${
              isActive
                ? "bg-white dark:bg-slate-700 shadow-xs font-medium text-(--frappe-primary)"
                : "text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
            }`}
          >
            <Icon size={13} />
            <span className="hidden text-sm sm:inline">{item.label}</span>
          </button>
        );
      })}
    </div>
  );
}

function MonolithAccentPicker({
  ariaLabel = "Dashboard accent theme",
}: {
  ariaLabel?: string;
}) {
  const themeContext = useContext(MonolithThemeContext);
  if (!themeContext) return null;

  const swatchClasses: Record<MonolithAccent, { active: string; idle: string }> = {
    blue: { active: "bg-blue-500 ring-blue-300", idle: "bg-blue-500 ring-transparent hover:ring-blue-300" },
    green: { active: "bg-emerald-500 ring-emerald-300", idle: "bg-emerald-500 ring-transparent hover:ring-emerald-300" },
    amber: { active: "bg-amber-500 ring-amber-300", idle: "bg-amber-500 ring-transparent hover:ring-amber-300" },
    violet: { active: "bg-indigo-600 ring-indigo-200", idle: "bg-indigo-600 ring-transparent hover:ring-indigo-200" },
  };

  return (
    <div
      className="hidden sm:flex items-center space-x-1.5 border-l border-slate-200 dark:border-slate-700 pl-3"
      role="group"
      aria-label={ariaLabel}
    >
      {monolithAccentThemes.map((item) => {
        const isActive = themeContext.accent === item.id;
        return (
          // eslint-disable-next-line no-restricted-syntax -- Stitch-driven rebuild, plain Tailwind control by design.
          <button
            type="button"
            key={item.id}
            onClick={() => themeContext.selectAccent(item.id)}
            aria-pressed={isActive}
            title={`${item.label} accent`}
            className={`w-2.5 h-2.5 rounded-full ring-2 transition-all ${
              isActive ? swatchClasses[item.id].active : swatchClasses[item.id].idle
            }`}
          />
        );
      })}
    </div>
  );
}

function resolveThemeState(): {
  accent: MonolithAccent;
  theme: MonolithTheme;
} {
  if (typeof window === "undefined") {
    return { accent: "blue", theme: "light" };
  }

  const saved = window.localStorage.getItem("theme");
  const savedAccent = window.localStorage.getItem("themeAccent");

  const theme: MonolithTheme =
    saved === "light" || saved === "dark"
      ? saved
      : saved === "night" || saved === "violet"
        ? "dark"
        : "light";

  const accent: MonolithAccent =
    savedAccent === "blue" ||
    savedAccent === "green" ||
    savedAccent === "amber" ||
    savedAccent === "violet"
      ? savedAccent
      : saved === "violet"
        ? "violet"
        : "blue";

  return { accent, theme };
}

export function MonolithThemeProvider({
  children,
  dashboardShell = false,
}: {
  children: React.ReactNode;
  dashboardShell?: boolean;
}) {
  const [theme, setTheme] = useState<MonolithTheme>("light");
  const [accent, setAccent] = useState<MonolithAccent>("blue");
  const [themeLoaded, setThemeLoaded] = useState(false);
  const documentStateRef = useRef<{
    colorScheme: string;
    dashboardShell?: string;
    dashboardTheme?: string;
    themeClasses: string[];
  } | null>(null);

  useEffect(() => {
    const frameId = window.requestAnimationFrame(() => {
      const resolvedState = resolveThemeState();
      setTheme(resolvedState.theme);
      setAccent(resolvedState.accent);
      setThemeLoaded(true);
    });
    return () => window.cancelAnimationFrame(frameId);
  }, []);

  useEffect(() => {
    if (!themeLoaded) return;
    window.localStorage.setItem("theme", theme);
    window.localStorage.setItem("themeAccent", accent);
    window.dispatchEvent(new Event("themechange"));
  }, [accent, theme, themeLoaded]);

  useEffect(() => {
    const root = document.documentElement;
    documentStateRef.current = {
      colorScheme: root.style.colorScheme,
      dashboardShell: root.dataset.dashboardShell,
      dashboardTheme: root.dataset.dashboardTheme,
      themeClasses: [
        "theme-light",
        "theme-night",
        "theme-violet",
        "light",
        "night",
        "violet",
        "dark",
      ].filter((className) => root.classList.contains(className)),
    };

    return () => {
      const previousState = documentStateRef.current;
      if (!previousState) return;

      if (previousState.dashboardShell) {
        root.dataset.dashboardShell = previousState.dashboardShell;
      } else {
        delete root.dataset.dashboardShell;
      }
      if (previousState.dashboardTheme) {
        root.dataset.dashboardTheme = previousState.dashboardTheme;
      } else {
        delete root.dataset.dashboardTheme;
      }

      root.classList.remove(
        "theme-light",
        "theme-night",
        "theme-violet",
        "light",
        "night",
        "violet",
        "dark",
      );
      if (previousState.themeClasses.length > 0) {
        root.classList.add(...previousState.themeClasses);
      }
      root.style.colorScheme = previousState.colorScheme;
      documentStateRef.current = null;
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (dashboardShell) {
      root.dataset.dashboardShell = "true";
    } else {
      delete root.dataset.dashboardShell;
    }
    root.dataset.dashboardTheme = theme;
    root.dataset.theme = theme;
    root.dataset.accent = accent;
    applyAccentInlineStyles(root, accent);
    root.classList.remove(
      "theme-light",
      "theme-night",
      "theme-violet",
      "light",
      "night",
      "violet",
      "dark",
    );
    root.classList.add(
      theme,
      theme === "light"
        ? "theme-light"
        : accent === "violet"
          ? "theme-violet"
          : "theme-night",
    );
    root.style.colorScheme = theme === "light" ? "light" : "dark";
  }, [accent, dashboardShell, theme]);

  return (
    <MonolithThemeContext.Provider
      value={{
        accent,
        selectAccent: setAccent,
        selectTheme: setTheme,
        theme,
      }}
    >
      {children}
    </MonolithThemeContext.Provider>
  );
}

export function MonolithAppShell(props: MonolithAppShellProps) {
  return (
    <MonaProvider>
      <MonolithThemeProvider dashboardShell>
        <MonolithAppShellBody {...props} />
      </MonolithThemeProvider>
      <MonaDesktopPet />
      <MonaChat />
      <MonaGuidanceOverlay />
      {props.caps["system.dev_console.access"] ? (
        <DevConsole
          userEmail={props.userEmail}
          userRole={props.isPlatformAdmin ? "Platform admin" : undefined}
        />
      ) : null}
    </MonaProvider>
  );
}

function MonolithAppShellBody({
  children,
  caps,
  enabledFeatureIds,
  enabledModuleIds,
  isPlatformAdmin,
  userId,
  userEmail,
  userName,
}: MonolithAppShellProps) {
  const pathname = usePathname();
  // Dynamic-route pages (journal-entries/[id], employees/[id], …) push a human
  // label for their id segment via <BreadcrumbLabel>. Prefer that over the
  // raw cuid the segment fallback would otherwise render.
  const breadcrumbLabels = useSyncExternalStore(
    subscribeBreadcrumb,
    getBreadcrumbLabels,
    getBreadcrumbLabels,
  );
  const lastSegment =
    pathname.split("/").filter(Boolean).at(-1) ?? "dashboard";
  const contextLabel =
    getPathLabel(pathname) ??
    breadcrumbLabels[lastSegment] ??
    segmentToLabel(lastSegment);
  const { toggleChat } = useMonaChat();
  const themeContext = useContext(MonolithThemeContext);
  if (!themeContext) {
    throw new Error("MonolithAppShellBody requires MonolithThemeProvider.");
  }
  const { theme } = themeContext;
  const isMobile = useIsMobile();
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const searchEntries = useMemo(
    () => getSearchCommandEntries(caps, enabledModuleIds, enabledFeatureIds),
    [caps, enabledFeatureIds, enabledModuleIds],
  );

  const filteredSearchEntries = useMemo(
    () => rankSearchCommandEntries(searchEntries, query),
    [query, searchEntries],
  );

  useEffect(() => {
    function handleKeyboard(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "m") {
        event.preventDefault();
        toggleChat();
      }
      if (event.key === "Escape") {
        setSearchOpen(false);
      }
    }

    window.addEventListener("keydown", handleKeyboard);
    return () => window.removeEventListener("keydown", handleKeyboard);
  }, [toggleChat]);

  useEffect(() => {
    function handleOpenSearch() {
      setSearchOpen(true);
    }

    window.addEventListener(MONA_PET_OPEN_SEARCH_EVENT, handleOpenSearch);
    return () => window.removeEventListener(MONA_PET_OPEN_SEARCH_EVENT, handleOpenSearch);
  }, []);

  useEffect(() => {
    markRouteChangeStart();
    if (caps["system.dev_console.access"]) recordRouteLoadPing(pathname);
    dispatchMonaPetRoute({ contextLabel, pathname });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only fire on pathname change
  }, [pathname]);

  return (
    <SidebarProvider
      defaultOpen={false}
      className="mnx-dashboard-shell"
      data-theme={theme}
    >
      <MonolithAppSidebar
        caps={caps}
        enabledFeatureIds={enabledFeatureIds}
        enabledModuleIds={enabledModuleIds}
        isPlatformAdmin={isPlatformAdmin}
        userEmail={userEmail}
        userId={userId}
        userName={userName}
      />

      <SidebarInset className="mnx-dashboard-frame">
        <header className="h-16 bg-white dark:bg-slate-900 border-b border-slate-200/80 dark:border-slate-800 px-6 flex items-center justify-between flex-shrink-0">
          <div className="flex min-w-0 items-center space-x-2.5 text-xs font-medium">
            {isMobile ? (
              <SidebarTrigger className="text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800" />
            ) : null}
            <span className="hidden text-slate-400 dark:text-slate-500 sm:inline">Monolith</span>
            <span className="hidden text-slate-300 dark:text-slate-600 sm:inline">/</span>
            <span className="truncate text-slate-900 dark:text-white font-semibold tracking-wide">{contextLabel}</span>
          </div>

          <div className="flex items-center space-x-4">
            {/* eslint-disable-next-line no-restricted-syntax -- Stitch-driven rebuild, plain Tailwind control by design. */}
            <button
              type="button"
              data-workpet-target="topbar-global-search"
              onClick={() => setSearchOpen(true)}
              className="relative hidden sm:flex sm:w-64 lg:w-72 items-center text-xs pl-9 pr-8 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-white dark:hover:bg-slate-700 text-slate-400 dark:text-slate-500 transition-colors"
            >
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
              <span>Search workspaces…</span>
              <kbd className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-500 px-1.5 py-0.5 rounded font-mono font-medium">
                ⌘K
              </kbd>
            </button>
            {/* eslint-disable-next-line no-restricted-syntax -- Stitch-driven rebuild, plain Tailwind control by design. */}
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search workspaces"
              className="sm:hidden p-2 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <Search size={16} />
            </button>

            <Link
              className="relative p-2 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              href="/notifications"
              aria-label="Notifications"
            >
              <Bell size={16} />
              <span className="w-1.5 h-1.5 rounded-full absolute top-2 right-2 bg-(--frappe-primary)" />
            </Link>

            <MonolithThemePicker />
            <MonolithAccentPicker />
          </div>
        </header>

        <main className="mnx-dashboard-main">
          {caps["system.dev_console.access"] ? (
            <DevConsoleErrorBoundary>
              <DevConsoleProfiler id={contextLabel}>{children}</DevConsoleProfiler>
            </DevConsoleErrorBoundary>
          ) : (
            children
          )}
        </main>
      </SidebarInset>

      {searchOpen ? (
        <MonolithSearchCommand
          entries={filteredSearchEntries}
          open={searchOpen}
          query={query}
          onClose={() => setSearchOpen(false)}
          onOpenChange={setSearchOpen}
          onQueryChange={setQuery}
        />
      ) : null}

      <DayRail />
    </SidebarProvider>
  );
}
