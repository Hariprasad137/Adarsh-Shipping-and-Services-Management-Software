"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  PerformanceSummary,
  PerformanceSummaryGrid,
  PerformanceTable,
  PerformanceTableBody,
  PerformanceTableCell,
  PerformanceTableHead,
  PerformanceTableHeader,
  PerformanceTableRow,
} from "@/modules/performance/components";
import {
  createPolicyDraftAction,
  publishPolicyAction,
  savePolicyDraftAction,
} from "./actions";

type Result = { ok: true; message: string } | { ok: false; error: string } | null;

type Slab = { label: string; minPoints: number; maxPoints?: number };
type PolicySection = { title: string; body: string };

type ActivePolicy = {
  version: number;
  isFallback: boolean;
  effectiveFrom: string | null;
  publishedAt: string | null;
  monthlyTargetPoints: number;
  annualTargetPoints: number;
  appraisalWeightSystem: number;
  appraisalWeightHuman: number;
  slabs: Slab[];
  bonusRules: unknown;
  deductions: unknown;
  content: { sections: PolicySection[] };
};

type Version = {
  id: string;
  version: number;
  status: string;
  monthlyTargetPoints: number;
  annualTargetPoints: number;
  appraisalWeightSystem: number;
  appraisalWeightHuman: number;
  slabs: string;
  bonusRules: string;
  deductionRules: string;
  content: string;
  publishedAt: string | null;
  notes: string | null;
};

function Banner({ state }: { state: Result }) {
  if (!state) return null;
  return (
    <p
      className={
        state.ok
          ? "rounded-md border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-sm"
          : "rounded-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm"
      }
    >
      {state.ok ? state.message : state.error}
    </p>
  );
}

const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
// Deterministic (UTC, fixed locale) — avoids SSR/client hydration mismatch.
function fmtDate(iso: string | null) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return `${String(d.getUTCDate()).padStart(2, "0")} ${MON[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

export function PolicyClient({
  canManage,
  active,
  versions,
}: {
  canManage: boolean;
  active: ActivePolicy;
  versions: Version[];
}) {
  const [createState, createAction, creating] = useActionState<Result, FormData>(
    () => createPolicyDraftAction(),
    null,
  );
  const [saveState, saveAction, saving] = useActionState<Result, FormData>(
    (_p, fd) => savePolicyDraftAction(fd),
    null,
  );
  const [pubState, pubAction] = useActionState<Result, FormData>(
    (_p, fd) => publishPolicyAction(fd),
    null,
  );
  const [editId, setEditId] = useState<string | null>(null);
  const draft = versions.find((v) => v.id === editId && v.status === "DRAFT");

  return (
    <div className="space-y-10">
      {/* ── Active policy — readable for every employee (spec §20) ── */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm text-muted-foreground">
          <span className="rounded-full border px-2.5 py-0.5 text-xs font-medium text-foreground">
            {active.isFallback ? "Default policy (no version published yet)" : `Version ${active.version} · active`}
          </span>
          {!active.isFallback && (
            <>
              <span>Effective {fmtDate(active.effectiveFrom)}</span>
              <span>·</span>
              <span>Published {fmtDate(active.publishedAt)}</span>
            </>
          )}
        </div>

        <PerformanceSummaryGrid>
          <PerformanceSummary
            label="Monthly target"
            value={active.monthlyTargetPoints.toLocaleString("en-IN")}
            detail="Standard / good performer"
          />
          <PerformanceSummary
            label="Annual target"
            value={active.annualTargetPoints.toLocaleString("en-IN")}
            detail={`${active.monthlyTargetPoints.toLocaleString("en-IN")} × 12`}
          />
          <PerformanceSummary
            label="Appraisal weighting"
            value={`${active.appraisalWeightSystem}% system`}
            detail={`${active.appraisalWeightHuman}% human evaluation`}
          />
          <PerformanceSummary label="Performance bands" value={active.slabs.length} />
        </PerformanceSummaryGrid>

        <div>
          <h3 className="mb-2 text-sm font-semibold">Performance bands</h3>
          <PerformanceTable>
            <PerformanceTableHeader>
              <PerformanceTableRow>
                <PerformanceTableHead>Band</PerformanceTableHead>
                <PerformanceTableHead>From</PerformanceTableHead>
                <PerformanceTableHead>To</PerformanceTableHead>
              </PerformanceTableRow>
            </PerformanceTableHeader>
            <PerformanceTableBody>
              {active.slabs.map((s) => (
                <PerformanceTableRow key={s.label}>
                  <PerformanceTableCell>{s.label}</PerformanceTableCell>
                  <PerformanceTableCell>{s.minPoints.toLocaleString("en-IN")}</PerformanceTableCell>
                  <PerformanceTableCell>{s.maxPoints?.toLocaleString("en-IN") ?? "and above"}</PerformanceTableCell>
                </PerformanceTableRow>
              ))}
            </PerformanceTableBody>
          </PerformanceTable>
        </div>

        <div className="space-y-5 rounded-lg border p-5">
          {active.content.sections.map((sec) => (
            <article key={sec.title} className="space-y-1">
              <h4 className="text-sm font-semibold">{sec.title}</h4>
              <p className="max-w-[68ch] text-sm text-muted-foreground">{sec.body}</p>
            </article>
          ))}
        </div>
      </section>

      {/* ── Version history — visible to everyone (spec §20) ── */}
      <section className="space-y-3 border-t pt-6">
        <h3 className="text-sm font-semibold">Version history</h3>
        <PerformanceTable>
          <PerformanceTableHeader>
            <PerformanceTableRow>
              <PerformanceTableHead>Version</PerformanceTableHead>
              <PerformanceTableHead>Status</PerformanceTableHead>
              <PerformanceTableHead>Monthly target</PerformanceTableHead>
              <PerformanceTableHead>Weighting</PerformanceTableHead>
              <PerformanceTableHead>Published</PerformanceTableHead>
              {canManage && <PerformanceTableHead />}
            </PerformanceTableRow>
          </PerformanceTableHeader>
          <PerformanceTableBody>
            {versions.map((v) => (
              <PerformanceTableRow key={v.id}>
                <PerformanceTableCell>v{v.version}</PerformanceTableCell>
                <PerformanceTableCell>{v.status}</PerformanceTableCell>
                <PerformanceTableCell>{v.monthlyTargetPoints.toLocaleString("en-IN")}</PerformanceTableCell>
                <PerformanceTableCell>
                  {v.appraisalWeightSystem}/{v.appraisalWeightHuman}
                </PerformanceTableCell>
                <PerformanceTableCell>{fmtDate(v.publishedAt)}</PerformanceTableCell>
                {canManage && (
                  <PerformanceTableCell>
                    {v.status === "DRAFT" && (
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => setEditId(editId === v.id ? null : v.id)}
                        >
                          {editId === v.id ? "Close" : "Edit"}
                        </Button>
                        <form action={pubAction} className="inline">
                          <input type="hidden" name="id" value={v.id} />
                          <Button type="submit" size="sm" variant="outline">
                            Publish
                          </Button>
                        </form>
                      </div>
                    )}
                  </PerformanceTableCell>
                )}
              </PerformanceTableRow>
            ))}
            {versions.length === 0 && (
              <PerformanceTableRow>
                <PerformanceTableCell colSpan={canManage ? 6 : 5}>
                  No stored versions — the built-in default is active.
                </PerformanceTableCell>
              </PerformanceTableRow>
            )}
          </PerformanceTableBody>
        </PerformanceTable>

        {canManage && (
          <div className="space-y-3 pt-2">
            <form action={createAction}>
              <Button type="submit" size="sm" variant="outline" disabled={creating}>
                {creating ? "Creating…" : "New draft from latest"}
              </Button>
            </form>
            <Banner state={createState} />
            <Banner state={pubState} />

            {draft && (
              <form action={saveAction} className="grid gap-4 rounded-lg border p-4 md:grid-cols-2">
                <input type="hidden" name="id" value={draft.id} />
                <div>
                  <Label>Monthly target points</Label>
                  <Input name="monthlyTargetPoints" type="number" defaultValue={draft.monthlyTargetPoints} className="mt-1.5" />
                </div>
                <div>
                  <Label>Annual target points</Label>
                  <Input name="annualTargetPoints" type="number" defaultValue={draft.annualTargetPoints} className="mt-1.5" />
                </div>
                <div>
                  <Label>Appraisal weight — system %</Label>
                  <Input name="appraisalWeightSystem" type="number" defaultValue={draft.appraisalWeightSystem} className="mt-1.5" />
                </div>
                <div>
                  <Label>Appraisal weight — human %</Label>
                  <Input name="appraisalWeightHuman" type="number" defaultValue={draft.appraisalWeightHuman} className="mt-1.5" />
                </div>
                <div className="md:col-span-2">
                  <Label>Slabs (JSON)</Label>
                  <textarea name="slabs" defaultValue={draft.slabs} rows={8} className="mt-1.5 w-full rounded-md border bg-transparent p-2 font-mono text-xs" />
                </div>
                <div className="md:col-span-2">
                  <Label>Bonus rules (JSON)</Label>
                  <textarea name="bonusRules" defaultValue={draft.bonusRules} rows={6} className="mt-1.5 w-full rounded-md border bg-transparent p-2 font-mono text-xs" />
                </div>
                <div className="md:col-span-2">
                  <Label>Deduction rules (JSON)</Label>
                  <textarea name="deductionRules" defaultValue={draft.deductionRules} rows={8} className="mt-1.5 w-full rounded-md border bg-transparent p-2 font-mono text-xs" />
                </div>
                <div className="md:col-span-2">
                  <Label>Policy content — {"{ sections: [{ title, body }] }"} (JSON)</Label>
                  <textarea name="content" defaultValue={draft.content} rows={12} className="mt-1.5 w-full rounded-md border bg-transparent p-2 font-mono text-xs" />
                </div>
                <div className="md:col-span-2">
                  <Label>Change notes</Label>
                  <Input name="notes" defaultValue={draft.notes ?? ""} className="mt-1.5" />
                </div>
                <div className="md:col-span-2">
                  <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Save draft"}</Button>
                </div>
                <div className="md:col-span-2"><Banner state={saveState} /></div>
              </form>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
