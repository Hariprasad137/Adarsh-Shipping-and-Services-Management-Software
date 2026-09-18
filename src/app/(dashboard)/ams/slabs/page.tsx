import {
  PerformanceControlButton,
  PerformanceControlInput,
  PerformanceSection,
  PerformanceSectionHeader,
  PerformanceTable,
  PerformanceTableBody,
  PerformanceTableCell,
  PerformanceTableHead,
  PerformanceTableHeader,
  PerformanceTableRow,
} from "@/modules/performance/components/performance-workspace";
import { Badge } from "@/components/ui/badge";
import { SlabForm } from "./slab-form";
import { deleteSlabAction, seedSlabsAction } from "./actions";
import { GRADE_BANDS } from "@/modules/ams/criteria-config";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { requirePermission } from "@/lib/rbac";
import { redirect } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";

const gradeColors: Record<string, string> = {
  "A+": "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 dark:bg-emerald-950/40 dark:text-emerald-300",
  A: "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 dark:bg-emerald-950/40 dark:text-emerald-300",
  "B+": "bg-(--frappe-primary-soft)/10 text-(--frappe-primary-strong) dark:bg-(--frappe-primary-soft)/40 dark:text-(--frappe-primary-strong)",
  B: "bg-(--frappe-primary-soft)/10 text-(--frappe-primary-strong) dark:bg-(--frappe-primary-soft)/40 dark:text-(--frappe-primary-strong)",
  "C+": "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 dark:bg-amber-950/40 dark:text-amber-300",
  C: "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 dark:bg-amber-950/40 dark:text-amber-300",
  D: "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 dark:bg-rose-950/40 dark:text-rose-300",
};

export const metadata = {
  title: "Increment Slabs | AMS | Adarsh Shipping",
};

export default async function SlabsPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  await requirePermission(session.user.id, "ams.cycle.manage");

  const slabs = await db.incrementSlab.findMany({
    orderBy: [{ grade: "asc" }, { minRating: "desc" }, { hikePercent: "desc" }],
  });

  return (
    <div className="space-y-6">
      <PerformanceSection>
        <PerformanceSectionHeader
          eyebrow="Performance compensation"
          title="Increment slabs"
          description="Configure recommended appraisal hike percentages by performance grade and rating band."
          actions={
            <div className="flex flex-wrap items-center gap-3">
              <Badge className="bg-(--frappe-primary-soft)/10 text-(--frappe-primary-strong)">
                {slabs.length} configured
              </Badge>
              <form action={seedSlabsAction}>
                <PerformanceControlButton type="submit">
                  Seed defaults
                </PerformanceControlButton>
              </form>
            </div>
          }
        />

        <div className="flex flex-wrap gap-2 px-5 pb-5 text-[11px] font-semibold">
          {GRADE_BANDS.map((band) => (
            <div
              key={band.grade}
              className="flex items-center gap-1.5 rounded-xl border border-slate-200/30 dark:border-slate-800/30 bg-slate-50 dark:bg-slate-900/60 px-3 py-1.5"
            >
              <span
                className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${gradeColors[band.grade] ?? "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"}`}
              >
                {band.grade}
              </span>
              <span className="text-slate-500 dark:text-slate-400">{band.label}</span>
              <span className="text-slate-500 dark:text-slate-400">
                {band.minNormalized}-{band.maxNormalized}
              </span>
            </div>
          ))}
        </div>
      </PerformanceSection>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <PerformanceSection>
          <PerformanceSectionHeader
            eyebrow="Active configuration"
            title="Hike slabs"
            description="Review current mappings between rating ranges and recommended hike percentages."
          />

          <div className="px-5 pb-5">
            {slabs.length === 0 ? (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-6 text-center text-sm text-slate-500 dark:text-slate-400">
                No increment slabs configured. Click &quot;Seed Defaults&quot;
                to populate standard parameters.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <PerformanceTable className="w-full text-left text-sm">
                  <PerformanceTableHeader>
                    <PerformanceTableRow className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 text-xs font-bold text-slate-500 dark:text-slate-400">
                      <PerformanceTableHead className="px-5 py-3 font-semibold">
                        Grade
                      </PerformanceTableHead>
                      <PerformanceTableHead className="px-5 py-3 font-semibold">
                        Label
                      </PerformanceTableHead>
                      <PerformanceTableHead className="px-5 py-3 font-semibold">
                        Rating band
                      </PerformanceTableHead>
                      <PerformanceTableHead className="px-5 py-3 font-semibold">
                        Hike percentage
                      </PerformanceTableHead>
                      <PerformanceTableHead className="px-5 py-3 text-right font-semibold">
                        Actions
                      </PerformanceTableHead>
                    </PerformanceTableRow>
                  </PerformanceTableHeader>
                  <PerformanceTableBody className="divide-y divide-outline-variant/60 font-medium text-slate-500 dark:text-slate-400 dark:text-slate-100">
                    {slabs.map((slab) => (
                      <PerformanceTableRow
                        key={slab.id}
                        className="transition duration-150 hover:bg-slate-50 dark:hover:bg-slate-900/40"
                      >
                        <PerformanceTableCell className="px-5 py-3">
                          <span
                            className={`rounded px-2.5 py-0.5 text-[10px] font-bold ${gradeColors[slab.grade] ?? "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"}`}
                          >
                            {slab.grade}
                          </span>
                        </PerformanceTableCell>
                        <PerformanceTableCell className="px-5 py-3 text-slate-500 dark:text-slate-400">
                          {slab.label}
                        </PerformanceTableCell>
                        <PerformanceTableCell className="px-5 py-3 font-semibold text-slate-500 dark:text-slate-400">
                          {slab.minRating}-{slab.maxRating}
                        </PerformanceTableCell>
                        <PerformanceTableCell className="px-5 py-3">
                          <span
                            className={`font-bold ${slab.hikePercent > 0 ? "text-emerald-700 dark:text-emerald-300 dark:text-emerald-300" : "text-rose-700 dark:text-rose-300"}`}
                          >
                            {slab.hikePercent > 0 ? `${slab.hikePercent}%` : "Nil"}
                          </span>
                        </PerformanceTableCell>
                        <PerformanceTableCell className="px-5 py-3 text-right">
                          <form action={deleteSlabAction} className="inline-block">
                            <PerformanceControlInput
                              type="hidden"
                              name="id"
                              value={slab.id}
                            />
                            <PerformanceControlButton
                              type="submit"
                              className="rounded-lg p-1.5 text-rose-700 dark:text-rose-300 transition duration-150 hover:bg-rose-50 dark:bg-rose-950/40 hover:text-rose-700"
                              title="Delete slab"
                            >
                              <Trash2 className="size-4" />
                            </PerformanceControlButton>
                          </form>
                        </PerformanceTableCell>
                      </PerformanceTableRow>
                    ))}
                  </PerformanceTableBody>
                </PerformanceTable>
              </div>
            )}
          </div>
        </PerformanceSection>

        <PerformanceSection>
          <PerformanceSectionHeader
            eyebrow="Custom configuration"
            title="Add slab"
            description="Create a new grade band recommendation when the default slabs do not match policy."
            actions={<Plus className="size-4 text-(--frappe-primary-strong)" aria-hidden="true" />}
          />

          <div className="px-5 pb-5">
            <div className="rounded-[var(--mn-radius-panel)] border border-slate-200/35 dark:border-slate-800/35 bg-white dark:bg-slate-900 p-4">
              <SlabForm />
            </div>
          </div>
        </PerformanceSection>
      </div>
    </div>
  );
}
