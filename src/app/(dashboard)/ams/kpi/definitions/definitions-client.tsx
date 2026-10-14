"use client";

import { useActionState, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NeonCheckbox } from "@/components/ui/neon-checkbox";
import {
  PerformanceTable,
  PerformanceTableBody,
  PerformanceTableCell,
  PerformanceTableHead,
  PerformanceTableHeader,
  PerformanceTableRow,
} from "@/modules/performance/components/performance-workspace";
import {
  createKpiDefinitionAction,
  setKpiDefinitionStatusAction,
} from "./actions";

type Result = { ok: true; message: string } | { ok: false; error: string } | null;

type Def = {
  id: string;
  code: string;
  name: string;
  scope: string;
  roleLevel: string;
  departmentId: string | null;
  sourceModule: string;
  sourceActivity: string | null;
  measurement: string;
  isAutomatic: boolean;
  weightage: number;
  status: string;
  criteriaCount: number;
  assignments: number;
};

const SOURCE_MODULES = [
  "attendance", "leave", "work-report", "task", "crm", "cha", "accounting",
  "recruit", "ams", "kpi", "communication", "manual",
];
const PB_MODES = [
  ["ALLOCATION_MINUS_DEDUCTION", "Allocation − per-unit deduction"],
  ["POINTS_PER_UNIT", "Points per unit (optional cap)"],
  ["TARGET_RATIO", "Allocation × achievement of target"],
  ["BOOLEAN_BONUS", "Allocation + bonus when perfect"],
];

function Banner({ state }: { state: Result }) {
  if (!state) return null;
  return (
    <p className={state.ok
      ? "rounded-md border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-sm"
      : "rounded-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm"}>
      {state.ok ? state.message : state.error}
    </p>
  );
}

export function DefinitionsClient({
  departments,
  definitions,
}: {
  departments: { id: string; name: string }[];
  definitions: Def[];
}) {
  const [createState, createAction, creating] = useActionState<Result, FormData>(
    (_p, fd) => createKpiDefinitionAction(fd),
    null,
  );
  const [statusState, statusAction] = useActionState<Result, FormData>(
    (_p, fd) => setKpiDefinitionStatusAction(fd),
    null,
  );
  const [showForm, setShowForm] = useState(false);
  const [scope, setScope] = useState("DEPARTMENT");
  const [pbMode, setPbMode] = useState("ALLOCATION_MINUS_DEDUCTION");
  const [filter, setFilter] = useState("");

  const deptName = useMemo(
    () => new Map(departments.map((d) => [d.id, d.name])),
    [departments],
  );
  const rows = definitions.filter(
    (d) =>
      !filter ||
      d.code.toLowerCase().includes(filter.toLowerCase()) ||
      d.name.toLowerCase().includes(filter.toLowerCase()) ||
      d.sourceModule.includes(filter.toLowerCase()),
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <Input
          placeholder="Filter by code, name or module"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="w-64"
        />
        <Button type="button" onClick={() => setShowForm((s) => !s)}>
          {showForm ? "Close" : "New KPI"}
        </Button>
        <span className="text-sm text-muted-foreground">
          {definitions.length} definitions · {definitions.filter((d) => d.isAutomatic).length} automatic
        </span>
      </div>

      <Banner state={createState} />
      <Banner state={statusState} />

      {showForm && (
        <form action={createAction} className="grid gap-4 rounded-lg border p-4 md:grid-cols-2">
          <div>
            <Label>Code</Label>
            <Input name="code" required placeholder="SALES_FOLLOWUPS" className="mt-1.5 w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100" />
          </div>
          <div>
            <Label>Name</Label>
            <Input name="name" required className="mt-1.5 w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100" />
          </div>
          <div className="md:col-span-2">
            <Label>Description</Label>
            <Input name="description" className="mt-1.5 w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100" />
          </div>

          <div>
            <Label>Scope</Label>
            <select name="scope" value={scope} onChange={(e) => setScope(e.target.value)} className="mt-1.5 w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100">
              <option value="ORG">Organisation-wide</option>
              <option value="DEPARTMENT">Department</option>
              <option value="ROLE">Role</option>
              <option value="EMPLOYEE">Individual employee</option>
            </select>
          </div>
          <div>
            <Label>Department {scope !== "DEPARTMENT" && "(scope = department only)"}</Label>
            <select name="departmentId" className="mt-1.5 w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100" disabled={scope !== "DEPARTMENT"}>
              <option value="">—</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
          </div>
          <div>
            <Label>Applies to role level</Label>
            <select name="roleLevel" defaultValue="ALL" className="mt-1.5 w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100">
              <option value="ALL">All</option>
              <option value="MANAGER">Managers</option>
              <option value="TL">Team Leaders</option>
              <option value="EMPLOYEE">Employees</option>
            </select>
          </div>
          <div>
            <Label>Weightage</Label>
            <Input name="weightage" type="number" step="0.1" defaultValue={1} className="mt-1.5 w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100" />
          </div>

          <div>
            <Label>Source module</Label>
            <select name="sourceModule" defaultValue="task" className="mt-1.5 w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100">
              {SOURCE_MODULES.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </div>
          <div>
            <Label>Source function</Label>
            <Input name="sourceFunction" placeholder="Sales Follow-up" className="mt-1.5 w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100" />
          </div>
          <div>
            <Label>Source activity (collector key)</Label>
            <Input name="sourceActivity" placeholder="followups-completed" className="mt-1.5 w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100" />
          </div>
          <div>
            <Label>Measurement</Label>
            <select name="measurement" defaultValue="COUNT" className="mt-1.5 w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100">
              {["COUNT", "SUM", "RATIO", "DURATION_AVG", "BOOLEAN", "MANUAL"].map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>
          <div>
            <Label>Unit</Label>
            <Input name="unit" defaultValue="count" className="mt-1.5 w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100" />
          </div>
          <div>
            <Label>Direction</Label>
            <select name="direction" defaultValue="POSITIVE" className="mt-1.5 w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100">
              <option value="POSITIVE">Positive (more is better)</option>
              <option value="NEGATIVE">Negative (penalty)</option>
            </select>
          </div>
          <NeonCheckbox name="isAutomatic" defaultChecked label="Automatically collected" />

          <div className="md:col-span-2 border-t pt-3">
            <Label>Scoring formula</Label>
            <select name="pbMode" value={pbMode} onChange={(e) => setPbMode(e.target.value)} className="mt-1.5 w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100">
              {PB_MODES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </div>
          <div>
            <Label>Allocation points</Label>
            <Input name="pbAllocation" type="number" placeholder="3000" className="mt-1.5 w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100" />
          </div>
          <div>
            <Label>Points per unit</Label>
            <Input name="pbPerUnit" type="number" placeholder="200" className="mt-1.5 w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100" />
          </div>
          <div>
            <Label>Deduction per unit</Label>
            <Input name="pbDeduction" type="number" placeholder="500" className="mt-1.5 w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100" />
          </div>
          <div>
            <Label>Target</Label>
            <Input name="pbTarget" type="number" step="0.01" placeholder="0.95" className="mt-1.5 w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100" />
          </div>
          <div>
            <Label>Cap</Label>
            <Input name="pbCap" type="number" step="0.01" placeholder="4000" className="mt-1.5 w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100" />
          </div>
          <div>
            <Label>Bonus %</Label>
            <Input name="pbBonusPct" type="number" step="0.01" placeholder="0.10" className="mt-1.5 w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100" />
          </div>

          <div className="md:col-span-2">
            <Button type="submit" disabled={creating}>
              {creating ? "Creating…" : "Create KPI + auto-map criterion"}
            </Button>
          </div>
        </form>
      )}

      <PerformanceTable>
        <PerformanceTableHeader>
          <PerformanceTableRow>
            <PerformanceTableHead>Code</PerformanceTableHead>
            <PerformanceTableHead>Name</PerformanceTableHead>
            <PerformanceTableHead>Scope</PerformanceTableHead>
            <PerformanceTableHead>Source</PerformanceTableHead>
            <PerformanceTableHead>Auto</PerformanceTableHead>
            <PerformanceTableHead>Criteria</PerformanceTableHead>
            <PerformanceTableHead>Status</PerformanceTableHead>
            <PerformanceTableHead />
          </PerformanceTableRow>
        </PerformanceTableHeader>
        <PerformanceTableBody>
          {rows.map((d) => (
            <PerformanceTableRow key={d.id}>
              <PerformanceTableCell>{d.code}</PerformanceTableCell>
              <PerformanceTableCell>{d.name}</PerformanceTableCell>
              <PerformanceTableCell>
                {d.scope === "DEPARTMENT" && d.departmentId
                  ? deptName.get(d.departmentId) ?? "Department"
                  : d.scope}
                {d.roleLevel !== "ALL" ? ` · ${d.roleLevel}` : ""}
              </PerformanceTableCell>
              <PerformanceTableCell>
                {d.sourceModule}
                {d.sourceActivity ? ` / ${d.sourceActivity}` : ""}
              </PerformanceTableCell>
              <PerformanceTableCell>{d.isAutomatic ? "Yes" : "Manual"}</PerformanceTableCell>
              <PerformanceTableCell>{d.criteriaCount}</PerformanceTableCell>
              <PerformanceTableCell>{d.status}</PerformanceTableCell>
              <PerformanceTableCell>
                <form action={statusAction} className="inline">
                  <input type="hidden" name="id" value={d.id} />
                  <input type="hidden" name="status" value={d.status === "ACTIVE" ? "INACTIVE" : "ACTIVE"} />
                  <Button type="submit" size="sm" variant="ghost">
                    {d.status === "ACTIVE" ? "Deactivate" : "Activate"}
                  </Button>
                </form>
              </PerformanceTableCell>
            </PerformanceTableRow>
          ))}
        </PerformanceTableBody>
      </PerformanceTable>
    </div>
  );
}
