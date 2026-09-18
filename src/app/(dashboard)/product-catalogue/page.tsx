"use client";

import type { KeyboardEvent } from "react";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import * as LucideIcons from "lucide-react";
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  BadgeCheck,
  Building2,
  Code2,
  Database,
  GitMerge,
  Layers3,
  Lightbulb,
  Printer,
  Search,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  benefits,
  ctaContent,
  detailedWorkflowStages,
  moduleInteractions,
  modules,
  problems,
  productOverview,
  solutions,
} from "@/lib/catalogue-data";

type CatalogueView = "timeline" | "blueprint";

const categoryByModuleId: Record<string, string> = {
  hrms: "HR & People",
  ams: "HR & People",
  lms: "HR & People",
  crm: "Commercial & Sales",
  communication: "Commercial & Sales",
  attendance: "Logistics & Supply",
  "ams-assets": "Logistics & Supply",
  expense: "Finance & Audit",
  accounting: "Finance & Audit",
};

const categories = [...new Set(Object.values(categoryByModuleId))];

const statusStyle: Record<string, { badge: string; dot: string }> = {
  Implemented: {
    badge: "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800",
    dot: "bg-emerald-500",
  },
  Partial: {
    badge: "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800",
    dot: "bg-amber-500",
  },
  Planned: {
    badge: "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700",
    dot: "bg-slate-400",
  },
};

const capabilityStripes = ["bg-sky-500", "bg-purple-600", "bg-emerald-600", "bg-amber-600"];
const capabilityIconBg = [
  "bg-sky-50 dark:bg-sky-950/40 text-sky-600 dark:text-sky-400",
  "bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400",
  "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400",
  "bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400",
];
const capabilityIcons = [ShieldCheck, Sparkles, ShieldCheck, BadgeCheck];

function moduleStatusVariant(status: string) {
  return statusStyle[status] ?? statusStyle.Planned!;
}

function DynamicIcon({ name, size = 18 }: { name: string; size?: number }) {
  const icons = LucideIcons as unknown as Record<string, LucideIcons.LucideIcon>;
  const Icon = icons[name] ?? Layers3;
  return <Icon size={size} aria-hidden="true" />;
}

function CardShell({ className = "", children }: { className?: string; children: React.ReactNode }) {
  return (
    <div className={`bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs ${className}`}>
      {children}
    </div>
  );
}

function SectionHeading({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div className="flex items-center gap-3">
      <div className="w-1.5 h-8 rounded-full bg-(--frappe-primary)" />
      <div>
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 block">{eyebrow}</span>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">{title}</h2>
      </div>
    </div>
  );
}

export default function ProductCataloguePage() {
  const router = useRouter();
  const [activeModuleId, setActiveModuleId] = useState("ams");
  const [activeStageId, setActiveStageId] = useState("due_notified");
  const [view, setView] = useState<CatalogueView>("timeline");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null);

  const filteredModules = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return modules.filter((module) => {
      if (statusFilter !== "all" && module.status !== statusFilter) return false;
      if (categoryFilter && categoryByModuleId[module.id] !== categoryFilter) return false;
      if (!query) return true;
      return (
        module.name.toLowerCase().includes(query)
        || module.shortDescription.toLowerCase().includes(query)
        || module.keyFeatures.some((feature) => feature.toLowerCase().includes(query))
        || module.lifecycleGuide.functions.some((fn) => fn.name.toLowerCase().includes(query))
      );
    });
  }, [searchQuery, statusFilter, categoryFilter]);

  const activeModule = modules.find((module) => module.id === activeModuleId) ?? modules[0]!;
  const currentStages = detailedWorkflowStages.filter((stage) => stage.moduleId === activeModule.id);
  const activeStage =
    currentStages.find((stage) => stage.stageId === activeStageId) ?? currentStages[0] ?? detailedWorkflowStages[0]!;

  function selectModule(moduleId: string) {
    setActiveModuleId(moduleId);
    const firstStage = detailedWorkflowStages.find((stage) => stage.moduleId === moduleId);
    if (firstStage) setActiveStageId(firstStage.stageId);
  }

  function selectFilteredModule(moduleId: string) {
    selectModule(moduleId);
    setSearchQuery("");
    setStatusFilter("all");
    setCategoryFilter(null);
    window.requestAnimationFrame(() => {
      document.getElementById("catalogue-workflow")?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  function handleModuleCardKeyDown(event: KeyboardEvent<HTMLElement>, moduleId: string) {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    selectFilteredModule(moduleId);
  }

  return (
    <div className="space-y-8">
      {/* Hero header */}
      <section className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-start gap-4">
          <div className="w-14 h-14 rounded-2xl bg-(--frappe-primary-soft) border border-(--frappe-primary-soft-border) flex items-center justify-center text-(--frappe-primary) shadow-xs shrink-0">
            <Layers3 size={26} />
          </div>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[11px] font-bold tracking-wider uppercase px-2 py-0.5 rounded border bg-(--frappe-primary-soft) text-(--frappe-primary-strong) border-(--frappe-primary-soft-border)">
                Enterprise System Manual
              </span>
            </div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">Product Catalogue &amp; Architecture</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-2xl leading-relaxed">
              Browse operational modules, automated workflows, governance controls, and integrated enterprise toolchains deployed across the group.
            </p>
          </div>
        </div>
        {/* eslint-disable-next-line no-restricted-syntax -- Stitch-driven rebuild, plain Tailwind control by design. */}
        <button
          type="button"
          onClick={() => window.print()}
          className="print:hidden inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-(--frappe-primary) hover:bg-(--frappe-primary-hover) shadow-sm transition-colors shrink-0 self-start md:self-auto"
        >
          <Printer size={15} />
          <span>Export brochure</span>
        </button>
      </section>

      {/* Filter + search + grid */}
      <section className="print:hidden bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
          <div className="relative flex-1">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-1" htmlFor="module-search">
              Search Modules &amp; Workflows
            </label>
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                id="module-search"
                type="text"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search modules, features, or functions..."
                className="w-full pl-9 pr-4 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-(--frappe-primary-soft-border) focus:border-(--frappe-primary) transition-colors"
              />
            </div>
          </div>
          <div className="w-full lg:w-72">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-1" htmlFor="status-filter">
              Delivery Status
            </label>
            <select
              id="status-filter"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className="w-full appearance-none pl-3 pr-9 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-700 dark:text-slate-300 font-medium focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-(--frappe-primary-soft-border) focus:border-(--frappe-primary) transition-colors"
            >
              <option value="all">All statuses</option>
              <option value="Implemented">Implemented</option>
              <option value="Partial">Partial</option>
              <option value="Planned">Planned</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 mr-1">Categories:</span>
          {/* eslint-disable-next-line no-restricted-syntax -- Stitch-driven rebuild, plain Tailwind control by design. */}
          <button
            type="button"
            onClick={() => setCategoryFilter(null)}
            className={`px-3 py-1 rounded-lg text-xs font-semibold border transition-colors ${
              categoryFilter === null
                ? "bg-(--frappe-primary-soft) text-(--frappe-primary-strong) border-(--frappe-primary-soft-border)"
                : "bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 border-slate-200 dark:border-slate-700"
            }`}
          >
            All Modules ({modules.length})
          </button>
          {categories.map((category) => {
            const count = modules.filter((module) => categoryByModuleId[module.id] === category).length;
            return (
              // eslint-disable-next-line no-restricted-syntax -- Stitch-driven rebuild, plain Tailwind control by design.
              <button
                type="button"
                key={category}
                onClick={() => setCategoryFilter(category)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold border transition-colors ${
                  categoryFilter === category
                    ? "bg-(--frappe-primary-soft) text-(--frappe-primary-strong) border-(--frappe-primary-soft-border)"
                    : "bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 border-slate-200 dark:border-slate-700"
                }`}
              >
                {category} ({count})
              </button>
            );
          })}
        </div>
      </section>

      {filteredModules.length === 0 ? (
        <CardShell className="p-10 flex flex-col items-center text-center">
          <Search size={22} className="text-slate-400 mb-2" />
          <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">No modules found</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Try a broader search or change the delivery-status filter.</p>
        </CardShell>
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredModules.map((module) => {
            const status = moduleStatusVariant(module.status);
            return (
              <article
                key={module.id}
                role="button"
                tabIndex={0}
                onClick={() => selectFilteredModule(module.id)}
                onKeyDown={(event) => handleModuleCardKeyDown(event, module.id)}
                className="group bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-xs hover:shadow-md hover:border-(--frappe-primary-soft-border) transition-all flex flex-col justify-between cursor-pointer"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-11 h-11 rounded-xl bg-(--frappe-primary-soft) border border-(--frappe-primary-soft-border) flex items-center justify-center text-(--frappe-primary)">
                      <DynamicIcon name={module.iconName} size={20} />
                    </div>
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${status.badge}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${status.dot}`} />
                      {module.status}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 group-hover:text-(--frappe-primary) transition-colors">
                    {module.name}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 line-clamp-2 leading-relaxed">{module.shortDescription}</p>
                </div>
                <div className="pt-5 mt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <span className="text-xs font-semibold text-(--frappe-primary) flex items-center gap-1.5">
                    <span>{module.keyFeatures[0]}</span>
                    <ArrowRight size={14} className="transition-transform group-hover:translate-x-1" />
                  </span>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* Engine hero */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start pt-4">
        <div className="lg:col-span-7 space-y-5">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-400 border border-sky-200/80 dark:border-sky-800 shadow-xs">
            <span className="w-1.5 h-1.5 rounded-full bg-sky-500 animate-pulse" />
            {productOverview.tagline}
          </div>
          <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-white uppercase font-mono">
            {productOverview.name}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-2xl">{productOverview.description}</p>
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur shadow-xs">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1 flex items-center gap-1.5">
              <Lightbulb size={14} className="text-(--frappe-primary)" />
              Business Outcome
            </div>
            <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed font-medium">{productOverview.keyBusinessValue}</p>
          </div>
          <div className="flex flex-wrap items-center gap-3 pt-1 print:hidden">
            <Link
              href="#catalogue-workflow"
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-lg text-white bg-(--frappe-primary) hover:bg-(--frappe-primary-hover) shadow-sm transition-all"
            >
              Explore workflows
              <ArrowRight size={14} />
            </Link>
            <Link
              href="#catalogue-benefits"
              className="inline-flex items-center justify-center px-4 py-2.5 text-xs font-semibold rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 shadow-xs transition-colors"
            >
              Review outcomes
            </Link>
          </div>
        </div>
        <div className="lg:col-span-5">
          <CardShell className="p-6 relative overflow-hidden h-[220px] flex flex-col justify-between">
            <div className="relative z-10 flex justify-between items-start">
              <div className="w-11 h-11 rounded-full border border-sky-100 dark:border-sky-900 bg-sky-50/70 dark:bg-sky-950/30 flex items-center justify-center text-sky-600 dark:text-sky-400 shadow-xs">
                <Building2 size={18} />
              </div>
            </div>
            <div className="relative z-10 flex flex-col items-center">
              <div className="w-16 h-16 rounded-2xl bg-(--frappe-primary-soft) border border-(--frappe-primary-soft-border) flex items-center justify-center shadow-sm">
                <Database size={26} className="text-(--frappe-primary)" />
              </div>
              <div className="mt-3 flex items-center gap-2 text-[11px] font-mono text-slate-500 dark:text-slate-400">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                <span>PostgreSQL Core Schema</span>
              </div>
            </div>
            <div className="relative z-10 flex justify-center">
              <div className="px-2.5 py-1 rounded-md bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[10px] font-mono text-slate-500 dark:text-slate-400 shadow-2xs flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-(--frappe-primary)" />
                <span>Zero latency replication</span>
              </div>
            </div>
          </CardShell>
        </div>
      </section>

      {/* Core capabilities */}
      <section className="space-y-4">
        <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">Core Architecture Capabilities</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {productOverview.highlightCards.map((card, index) => {
            const Icon = capabilityIcons[index % capabilityIcons.length]!;
            return (
              <div
                key={card.title}
                className={`bg-white dark:bg-slate-900 rounded-2xl border-t-4 ${capabilityStripes[index % capabilityStripes.length]} border-x border-b border-slate-200 dark:border-slate-800 p-5 hover:-translate-y-0.5 transition-all`}
              >
                <div className="flex items-center gap-2 mb-4">
                  <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${capabilityIconBg[index % capabilityIconBg.length]}`}>
                    <Icon size={15} />
                  </div>
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">Capability {String(index + 1).padStart(2, "0")}</span>
                </div>
                <h4 className="text-base font-bold text-slate-900 dark:text-slate-100 mb-2">{card.title}</h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{card.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Problems vs solutions */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="space-y-4">
          <div>
            <span className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 uppercase tracking-wider block">Operational friction</span>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">Problems the platform removes</h2>
          </div>
          {problems.map((problem) => (
            <CardShell key={problem.id} className="p-6 space-y-3 hover:border-slate-300 dark:hover:border-slate-700 transition-colors">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-200/80 dark:border-rose-800 inline-block">
                {problem.metric}
              </span>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{problem.title}</h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{problem.description}</p>
            </CardShell>
          ))}
        </div>
        <div className="space-y-4">
          <div>
            <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider block">Platform response</span>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">Monolith resolutions</h2>
          </div>
          {solutions.map((solution) => (
            <CardShell key={solution.id} className="p-6 space-y-3 hover:border-slate-300 dark:hover:border-slate-700 transition-colors">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200/80 dark:border-emerald-800 inline-flex items-center gap-1.5 w-fit">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                Connected
              </span>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{solution.title}</h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{solution.description}</p>
            </CardShell>
          ))}
        </div>
      </section>

      {/* Interactive workflow explorer */}
      <CardShell className="p-6 space-y-6" >
        <div id="catalogue-workflow" className="scroll-mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Interactive technical manual</span>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-0.5">{activeModule.name}</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">{activeModule.shortDescription}</p>
          </div>
          <div className="print:hidden flex items-center gap-2">
            {(["timeline", "blueprint"] as const).map((v) => (
              // eslint-disable-next-line no-restricted-syntax -- Stitch-driven rebuild, plain Tailwind control by design.
              <button
                key={v}
                type="button"
                onClick={() => setView(v)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors ${
                  view === v
                    ? "bg-(--frappe-primary) text-white"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700"
                }`}
              >
                {v}
              </button>
            ))}
          </div>
        </div>

        <div className="print:hidden flex flex-wrap gap-2" role="tablist">
          {modules.map((module) => (
            // eslint-disable-next-line no-restricted-syntax -- Stitch-driven rebuild, plain Tailwind control by design.
            <button
              key={module.id}
              type="button"
              role="tab"
              aria-selected={activeModule.id === module.id}
              onClick={() => selectModule(module.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                activeModule.id === module.id
                  ? "bg-(--frappe-primary) text-white"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700"
              }`}
            >
              <DynamicIcon name={module.iconName} size={14} />
              {module.name.replace(" MODULE", "").replace(" SYSTEM", "")}
            </button>
          ))}
        </div>

        {view === "timeline" ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <nav aria-label={`${activeModule.name} workflow stages`} className="lg:col-span-4 space-y-2">
              {currentStages.map((stage, index) => (
                // eslint-disable-next-line no-restricted-syntax -- Stitch-driven rebuild, plain Tailwind control by design.
                <button
                  key={stage.stageId}
                  type="button"
                  onClick={() => setActiveStageId(stage.stageId)}
                  className={`w-full flex items-center gap-3 p-3 rounded-xl text-left transition-colors border ${
                    activeStage.stageId === stage.stageId
                      ? "bg-(--frappe-primary-soft) border-(--frappe-primary-soft-border)"
                      : "border-transparent hover:bg-slate-50 dark:hover:bg-slate-800"
                  }`}
                >
                  <span className="text-xs font-mono font-bold text-slate-400 dark:text-slate-500 w-6 shrink-0">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="block text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">{stage.stageName}</span>
                    <span className="block text-[11px] text-slate-400 dark:text-slate-500">{stage.durationLabel}</span>
                  </span>
                  <DynamicIcon name={stage.iconName} size={15} />
                </button>
              ))}
            </nav>

            <article className="lg:col-span-8 space-y-5">
              <header className="flex items-start gap-3">
                <span className="w-11 h-11 rounded-xl bg-(--frappe-primary-soft) text-(--frappe-primary) flex items-center justify-center shrink-0">
                  <DynamicIcon name={activeStage.iconName} size={20} />
                </span>
                <div>
                  <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold bg-(--frappe-primary-soft) text-(--frappe-primary-strong) border border-(--frappe-primary-soft-border)">
                    {activeStage.durationLabel}
                  </span>
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-1">{activeStage.stageName}</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{activeStage.summary}</p>
                </div>
              </header>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{activeStage.description}</p>

              <section>
                <h3 className="text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5 mb-2">
                  <Code2 size={14} /> Backend functions
                </h3>
                <div className="space-y-2">
                  {activeStage.backendFunctions.map((fn) => (
                    <div key={fn.name} className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-lg">
                      <b className="text-xs font-semibold text-slate-800 dark:text-slate-200">{fn.name}</b>
                      <code className="block text-[11px] text-slate-500 dark:text-slate-400 font-mono mt-0.5">{fn.signature}</code>
                      <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{fn.description}</p>
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {fn.mutations.map((mutation) => (
                          <span key={mutation} className="px-1.5 py-0.5 text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded">
                            {mutation}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <section>
                  <h3 className="text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5 mb-2">
                    <ShieldCheck size={14} /> RBAC governance
                  </h3>
                  <div className="space-y-2">
                    {activeStage.userActions.map((action) => (
                      <div key={`${action.role}-${action.permission}`} className="p-2.5 bg-slate-50 dark:bg-slate-800/60 rounded-lg">
                        <b className="text-xs font-semibold text-slate-800 dark:text-slate-200">{action.role}</b>
                        <span className="ml-2 px-1.5 py-0.5 text-[10px] font-semibold bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 rounded">
                          {action.permission}
                        </span>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">{action.description}</p>
                      </div>
                    ))}
                  </div>
                </section>
                <section>
                  <h3 className="text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5 mb-2">
                    <GitMerge size={14} /> Integrations
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {activeStage.integrations.map((integration) => (
                      <span key={integration} className="px-2 py-1 text-[11px] font-semibold bg-(--frappe-primary-soft) text-(--frappe-primary-strong) rounded-lg">
                        {integration}
                      </span>
                    ))}
                  </div>
                </section>
              </div>
            </article>
          </div>
        ) : (
          <div className="space-y-6">
            <article className="space-y-2">
              <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${moduleStatusVariant(activeModule.status).badge}`}>
                {activeModule.status}
              </span>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{activeModule.lifecycleGuide.summary}</h2>
              {activeModule.lifecycleGuide.fullProcessExplanation.split("\n\n").map((paragraph) => (
                <p key={paragraph} className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{paragraph}</p>
              ))}
            </article>

            <section>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-3">Start-to-end lifecycle</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {activeModule.lifecycleGuide.steps.map((step, index) => (
                  <div key={`${step.stepNumber}-${step.title}`} className="flex items-start gap-3 p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl">
                    <span className="text-xs font-mono font-bold text-(--frappe-primary)">{String(index + 1).padStart(2, "0")}</span>
                    <div>
                      <b className="text-xs font-semibold text-slate-800 dark:text-slate-200 block">{step.title}</b>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{step.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-3">Core backend logic</h3>
              <div className="space-y-3">
                {activeModule.lifecycleGuide.functions.map((fn) => (
                  <div key={fn.name} className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl">
                    <b className="text-xs font-semibold text-slate-800 dark:text-slate-200">{fn.name}</b>
                    <code className="block text-[11px] text-slate-500 dark:text-slate-400 font-mono mt-0.5">{fn.signature}</code>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
                      <p className="text-xs text-slate-600 dark:text-slate-400"><strong className="text-slate-700 dark:text-slate-300">Behavior: </strong>{fn.behavior}</p>
                      <p className="text-xs text-slate-600 dark:text-slate-400"><strong className="text-slate-700 dark:text-slate-300">Usage: </strong>{fn.usage}</p>
                    </div>
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {fn.mutations.map((mutation) => (
                        <span key={mutation} className="px-1.5 py-0.5 text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded">
                          {mutation}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}
      </CardShell>

      {/* Module dossier */}
      <CardShell className="p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Module dossier</span>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-0.5">{activeModule.name}</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">{activeModule.detailedDescription}</p>
          </div>
          <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border shrink-0 ${moduleStatusVariant(activeModule.status).badge}`}>
            {activeModule.status}
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <DossierList title="Key features" items={activeModule.keyFeatures} />
          <DossierList title="How it works" items={activeModule.howItWorks} numbered />
          <DossierList title="Primary users" items={activeModule.users} />
          <DossierList title="Business benefits" items={activeModule.businessBenefits} />
          <DossierList title="Integrations" items={activeModule.integrations} />
          <div className="bg-slate-50 dark:bg-slate-800/40 rounded-xl p-4">
            <h3 className="text-xs font-semibold text-slate-800 dark:text-slate-200 mb-2.5">Example workflow</h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{activeModule.exampleWorkflow}</p>
            <span className="inline-block mt-3 px-2 py-0.5 text-[11px] font-semibold bg-(--frappe-primary-soft) text-(--frappe-primary-strong) rounded-full">
              {activeModule.ctaLabel}
            </span>
          </div>
        </div>
      </CardShell>

      {/* Setup guide */}
      {activeModule.setupGuide ? (
        <CardShell className="p-6 space-y-5">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Implementation guide</span>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-0.5">{activeModule.name} setup and first-month launch</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">{activeModule.setupGuide.summary}</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <DossierList title="Prerequisites" items={activeModule.setupGuide.prerequisites} numbered />
            <DossierList title="Setup sequence" items={activeModule.setupGuide.setupSteps} numbered />
            <DossierList title="First-month runbook" items={activeModule.setupGuide.firstMonthRunbook} numbered />
            <DossierList title="Working checks" items={activeModule.setupGuide.workingChecks} />
          </div>
        </CardShell>
      ) : null}

      {/* Cross-module interactions */}
      <CardShell className="p-6 space-y-5">
        <SectionHeading eyebrow="Cross-module connectivity" title="Platform data interactions" />
        <p className="text-xs text-slate-500 dark:text-slate-400 -mt-3">Operational records move between modules without duplicate entry.</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {moduleInteractions.map((interaction) => (
            <div key={`${interaction.fromModule}-${interaction.toModule}`} className="p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 text-[11px] font-semibold bg-(--frappe-primary-soft) text-(--frappe-primary-strong) rounded-full">{interaction.fromModule}</span>
                <GitMerge size={13} className="text-slate-400" />
                <span className="px-2 py-0.5 text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-full">{interaction.toModule}</span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-2">{interaction.description}</p>
            </div>
          ))}
        </div>
      </CardShell>

      {/* Benefits */}
      <div id="catalogue-benefits" className="scroll-mt-6 space-y-4">
        <div className="text-center">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Economic outcomes</span>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">Operational value delivered</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {benefits.map((benefit) => (
            <CardShell key={benefit.title} className="p-5">
              <Award size={18} className="text-(--frappe-primary) mb-2" />
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{benefit.title}</h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{benefit.description}</p>
              <span className="inline-block mt-3 px-2 py-0.5 text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 rounded-full">
                {benefit.highlight}
              </span>
            </CardShell>
          ))}
        </div>
      </div>

      {/* Closing CTA */}
      <section className="print:hidden pt-2 pb-2">
        <div className="rounded-2xl bg-gradient-to-r from-slate-900 via-[#0E1A3D] to-indigo-950 p-6 sm:p-8 text-white flex flex-col md:flex-row items-center justify-between gap-6 shadow-md">
          <div className="space-y-1 text-center md:text-left">
            <span className="inline-block px-2 py-0.5 text-[11px] font-semibold bg-white/10 rounded-full mb-1">One engine · Total control</span>
            <h3 className="text-base sm:text-lg font-bold text-white!">{ctaContent.title}</h3>
            <p className="text-xs sm:text-sm text-slate-300 max-w-xl">{ctaContent.text}</p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {/* eslint-disable-next-line no-restricted-syntax -- Stitch-driven rebuild, plain Tailwind control by design. */}
            <button
              type="button"
              onClick={() => router.push("/crm/leads/new")}
              className="px-5 py-2.5 rounded-lg bg-white text-slate-900 font-semibold text-xs transition-all shadow-md flex items-center gap-2 hover:bg-slate-100"
            >
              {ctaContent.primaryCta}
              <ArrowRight size={14} />
            </button>
            <a
              href="mailto:solutions@monolithengine.internal"
              className="px-5 py-2.5 rounded-lg border border-white/30 text-white font-semibold text-xs transition-all hover:bg-white/10 flex items-center gap-2"
            >
              {ctaContent.secondaryCta}
              <ArrowUpRight size={14} />
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}

function DossierList({
  items,
  numbered = false,
  title,
}: {
  items: string[];
  numbered?: boolean;
  title: string;
}) {
  return (
    <div className="bg-slate-50 dark:bg-slate-800/40 rounded-xl p-4">
      <h3 className="text-xs font-semibold text-slate-800 dark:text-slate-200 mb-3">{title}</h3>
      <ul className="space-y-2.5">
        {items.map((item, index) => (
          <li key={item} className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed flex items-start gap-2.5">
            {numbered ? (
              <span className="text-[10px] font-mono font-bold text-(--frappe-primary) shrink-0 mt-0.5">{String(index + 1).padStart(2, "0")}</span>
            ) : (
              <span className="w-1 h-1 rounded-full bg-slate-400 dark:bg-slate-600 shrink-0 mt-1.5" />
            )}
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
