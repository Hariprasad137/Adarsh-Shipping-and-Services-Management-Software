const BADGE_CLASS = {
  success: "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400",
  accent: "bg-(--frappe-primary-soft) text-(--frappe-primary-strong)",
  warning: "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400",
  danger: "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400",
  neutral: "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300",
} as const;

export type LocationBadgeTone = keyof typeof BADGE_CLASS;

export function LocationBadge({ tone, children }: { tone: LocationBadgeTone; children: React.ReactNode }) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${BADGE_CLASS[tone]}`}>
      {children}
    </span>
  );
}
