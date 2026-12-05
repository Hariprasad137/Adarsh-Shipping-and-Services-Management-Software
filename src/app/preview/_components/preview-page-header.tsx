import Link from "next/link";
import { ChevronRight, Radio } from "lucide-react";
import { PulseLiveClock } from "@/components/cadra/primitives";

export function PreviewPageHeader({
  crumbs,
  title,
  clock,
  actions,
}: {
  crumbs: { label: string; href?: string }[];
  title: string;
  clock?: { now: string; onTheFloor: number; onTrack: number; late: number };
  actions?: React.ReactNode;
}) {
  return (
    <div className="pulse-in mb-6 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
      <div>
        <nav className="flex items-center gap-1 text-xs text-(--pulse-ink-faint) mb-1" aria-label="Breadcrumb">
          {crumbs.map((crumb, index) => (
            <span key={crumb.label} className="flex items-center gap-1">
              {index > 0 ? <ChevronRight size={12} /> : null}
              {crumb.href ? (
                <Link href={crumb.href} className="hover:text-(--pulse-ink)">
                  {crumb.label}
                </Link>
              ) : (
                <span className="text-(--pulse-ink-soft) font-medium">{crumb.label}</span>
              )}
            </span>
          ))}
        </nav>
        <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
      </div>

      <div className="flex items-center gap-3 flex-wrap">
        {clock ? (
          <div className="pulse-card flex items-center gap-3 px-4 py-2.5 text-xs">
            <span className="flex items-center gap-1.5 font-semibold text-(--pulse-good)">
              <Radio size={12} className="pulse-live-dot" />
              <PulseLiveClock initialIso={clock.now} />
            </span>
            <span className="h-4 w-px bg-(--pulse-border)" />
            <span className="font-medium">
              <strong>{clock.onTheFloor}</strong> on the floor
            </span>
            <span className="text-(--pulse-ink-faint)">
              {clock.onTrack} on track · {clock.late} behind
            </span>
          </div>
        ) : null}
        {actions}
      </div>
    </div>
  );
}
