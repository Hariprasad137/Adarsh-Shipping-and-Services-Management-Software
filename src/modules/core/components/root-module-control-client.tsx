"use client";

import { startTransition, useMemo, useState } from "react";
import { Power, Search, Sparkles } from "lucide-react";
import { toast } from "sonner";
import {
  MANAGED_ROUTE_PREFIXES,
  type FeatureControlItem,
  type ManagedFeatureId,
  type ModuleControlItem,
  type ToggleableModuleSectionId,
} from "@/modules/core/organisation/module-config";

const ROUTE_BY_MODULE_ID: Partial<Record<ToggleableModuleSectionId, string>> =
  Object.fromEntries(MANAGED_ROUTE_PREFIXES.map((r) => [r.sectionId, r.prefix]));

export function RootModuleControlClient({
  initialFeatureItems,
  initialEnabledFeatureIds,
  initialItems,
  initialEnabledModuleIds,
}: {
  initialFeatureItems: readonly FeatureControlItem[];
  initialEnabledFeatureIds: readonly ManagedFeatureId[];
  initialItems: readonly ModuleControlItem[];
  initialEnabledModuleIds: readonly ToggleableModuleSectionId[];
}) {
  const [enabledModuleIds, setEnabledModuleIds] = useState<
    ToggleableModuleSectionId[]
  >([...initialEnabledModuleIds]);
  const [enabledFeatureIds, setEnabledFeatureIds] = useState<ManagedFeatureId[]>(
    [...initialEnabledFeatureIds],
  );
  const [savingModuleId, setSavingModuleId] =
    useState<ToggleableModuleSectionId | null>(null);
  const [savingFeatureId, setSavingFeatureId] =
    useState<ManagedFeatureId | null>(null);
  const [query, setQuery] = useState("");
  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return initialItems;
    return initialItems.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q),
    );
  }, [initialItems, query]);
  const enabledSet = useMemo(
    () => new Set(enabledModuleIds),
    [enabledModuleIds],
  );
  const enabledFeatureSet = useMemo(
    () => new Set(enabledFeatureIds),
    [enabledFeatureIds],
  );

  async function save(
    nextEnabled: ToggleableModuleSectionId[],
    nextEnabledFeatures: ManagedFeatureId[],
    moduleId: ToggleableModuleSectionId,
  ) {
    setSavingModuleId(moduleId);

    try {
      const response = await fetch("/api/admin/modules", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          enabledModuleIds: nextEnabled,
          enabledFeatureIds: nextEnabledFeatures,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to update module visibility.");
      }

      const payload = (await response.json()) as {
        enabledFeatureIds: ManagedFeatureId[];
        enabledModuleIds: ToggleableModuleSectionId[];
      };

      startTransition(() => {
        setEnabledModuleIds(payload.enabledModuleIds);
        setEnabledFeatureIds(payload.enabledFeatureIds);
      });
      toast.success("Module visibility updated for all users.", { position: "bottom-left" });
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to update module visibility.",
        { position: "bottom-left" },
      );
    } finally {
      setSavingModuleId(null);
    }
  }

  async function saveFeature(
    nextEnabledFeatures: ManagedFeatureId[],
    featureId: ManagedFeatureId,
  ) {
    setSavingFeatureId(featureId);

    try {
      const response = await fetch("/api/admin/modules", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          enabledModuleIds,
          enabledFeatureIds: nextEnabledFeatures,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to update feature visibility.");
      }

      const payload = (await response.json()) as {
        enabledFeatureIds: ManagedFeatureId[];
        enabledModuleIds: ToggleableModuleSectionId[];
      };

      startTransition(() => {
        setEnabledModuleIds(payload.enabledModuleIds);
        setEnabledFeatureIds(payload.enabledFeatureIds);
      });
      toast.success("Module visibility updated for all users.", { position: "bottom-left" });
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to update feature visibility.",
        { position: "bottom-left" },
      );
    } finally {
      setSavingFeatureId(null);
    }
  }

  return (
    <div className="space-y-4">
      {/* Module search */}
      <div className="relative max-w-sm">
        <Search
          size={14}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500"
          aria-hidden="true"
        />
        {/* eslint-disable-next-line no-restricted-syntax -- lightweight local filter, matches todo/notifications filter-row idiom */}
        <input
          type="text"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Filter modules by name or description…"
          aria-label="Filter modules"
          className="w-full py-2 pl-9 pr-3 text-xs bg-slate-50 dark:bg-slate-800 hover:bg-white dark:hover:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-(--frappe-primary-soft-border) focus:border-(--frappe-primary) transition-colors"
        />
      </div>

      {/* Module grid */}
      {filteredItems.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-lg p-6 text-center text-sm text-slate-500 dark:text-slate-400 shadow-xs">
          No modules match &ldquo;{query}&rdquo;.
        </div>
      ) : null}
      <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-3">
        {filteredItems.map((item) => {
          const isEnabled = enabledSet.has(item.id);
          const isSaving = savingModuleId === item.id;
          const childFeatures = initialFeatureItems.filter(
            (feature) => feature.parentModuleId === item.id,
          );
          const nextEnabled = isEnabled
            ? enabledModuleIds.filter((value) => value !== item.id)
            : [...enabledModuleIds, item.id];

          return (
            <div
              key={item.id}
              data-module-enabled={isEnabled}
              role="button"
              tabIndex={0}
              aria-pressed={isEnabled}
              aria-label={
                isSaving
                  ? "Saving…"
                  : isEnabled
                    ? `${item.label} — enabled, click to disable`
                    : `${item.label} — disabled, click to enable`
              }
              onClick={() => {
                if (!isSaving) void save(nextEnabled, enabledFeatureIds, item.id);
              }}
              onKeyDown={(event) => {
                if ((event.key === "Enter" || event.key === " ") && !isSaving) {
                  event.preventDefault();
                  void save(nextEnabled, enabledFeatureIds, item.id);
                }
              }}
              aria-disabled={isSaving}
              className={`bg-white dark:bg-slate-900 border rounded-lg p-4 shadow-xs flex cursor-pointer flex-col gap-2.5 transition-colors aria-disabled:cursor-wait aria-disabled:opacity-70 ${
                isEnabled
                  ? "border-slate-200/90 dark:border-slate-800 hover:border-(--frappe-primary-soft-border)"
                  : "border-amber-200/70 dark:border-amber-900 hover:border-amber-300 dark:hover:border-amber-800"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                    {item.label}
                  </h3>
                </div>
                <span
                  className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                    isEnabled
                      ? "bg-red-500/10 shadow-[0_0_10px_2px_rgba(239,68,68,0.5)]"
                      : "bg-slate-100 dark:bg-slate-800"
                  }`}
                  aria-hidden="true"
                >
                  <Power
                    size={14}
                    className={isEnabled ? "text-red-500" : "text-slate-400 dark:text-slate-600"}
                  />
                </span>
              </div>

              {item.description ? (
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  {item.description}
                </p>
              ) : null}

              {ROUTE_BY_MODULE_ID[item.id] ? (
                <p className="font-mono text-[11px] text-slate-400 dark:text-slate-500">
                  Route: <span className="text-slate-600 dark:text-slate-300">{ROUTE_BY_MODULE_ID[item.id]}</span>
                </p>
              ) : null}

              {childFeatures.length > 0 ? (
                <div className="space-y-1.5 border-t border-slate-100 dark:border-slate-800 pt-2.5">
                  {childFeatures.map((feature) => {
                    const featureEnabled = enabledFeatureSet.has(feature.id);
                    const featureSaving = savingFeatureId === feature.id;
                    const nextEnabledFeatures = featureEnabled
                      ? enabledFeatureIds.filter((value) => value !== feature.id)
                      : [...enabledFeatureIds, feature.id];

                    return (
                      <div
                        key={feature.id}
                        className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-2.5"
                      >
                        <div className="flex min-w-0 items-start gap-2">
                          <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
                            <Sparkles size={11} className="text-slate-400 dark:text-slate-500" />
                          </span>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                              {feature.label}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              {feature.description}
                            </p>
                          </div>
                        </div>
                        {/* eslint-disable-next-line no-restricted-syntax -- compact pill toggle, not a canonical Button shape */}
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            void saveFeature(nextEnabledFeatures, feature.id);
                          }}
                          disabled={featureSaving || !isEnabled}
                          className={`h-6 min-w-11 shrink-0 rounded-md border px-2 text-[10px] font-mono font-semibold whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                            featureEnabled
                              ? "bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-rose-600 hover:border-rose-200 dark:hover:border-rose-900"
                              : "bg-(--frappe-primary) border-transparent text-white hover:bg-(--frappe-primary-hover)"
                          }`}
                        >
                          {featureSaving ? "…" : featureEnabled ? "ON" : "OFF"}
                        </button>
                      </div>
                    );
                  })}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
