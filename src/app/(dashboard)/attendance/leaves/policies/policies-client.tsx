"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "@/modules/notifications/client";
import {
  OperationalDataTable,
  OperationalDataTableHeader,
  OperationalDataTableWrap,
  OperationalStatus,
  OperationalTable,
  OperationalTableCell,
  OperationalTableEmpty,
  OperationalTableHead,
} from "@/components/data-display/operational-data-table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DropdownSelect } from "@/components/ui/dropdown-select";
import { WorkspaceDialog } from "@/components/layout/workspace-dialog";
import { PolicyWizard, type InitialPolicy } from "./policy-wizard";
import { PolicyTypeModal } from "./policy-type-modal";
import type { EntitlementConfig } from "@/modules/leave/policy-config.schema";

type PolicyVersionDiffEntry = { path: string; before: unknown; after: unknown };
type ComplianceCheckResult = {
  templateId: string;
  statutoryName: string;
  jurisdiction: string;
  statutoryMinimumAmount: number;
  statutoryMinimumUnit: string;
  policyAmount: number | null;
  belowMinimum: boolean;
  message: string;
};

type PolicyVersionRow = {
  id: string;
  version: number;
  status: string;
  classification: string;
  entitlementModel: string;
  effectiveFrom: string;
};

type LeaveTypeRow = {
  id: string;
  name: string;
  code: string | null;
  icon: string | null;
  color: string | null;
  isCompOffType: boolean;
  activeVersionId: string | null;
  versions: PolicyVersionRow[];
};

const STATUS_TONE: Record<string, "success" | "warning" | "danger" | "neutral"> = {
  PUBLISHED: "success",
  DRAFT: "warning",
  ARCHIVED: "neutral",
};

type Option = { id: string; name: string };

export function PoliciesClient({
  leaveTypes,
  departments,
  branches,
  divisions,
  designations,
  employmentTypes,
  employees,
  roles,
}: {
  leaveTypes: LeaveTypeRow[];
  departments: Option[];
  branches: Option[];
  divisions: Option[];
  designations: string[];
  employmentTypes: string[];
  employees: Option[];
  roles: Option[];
}) {
  const router = useRouter();
  const [showTypeModal, setShowTypeModal] = useState(false);
  const [showWizard, setShowWizard] = useState(false);
  const [newEntitlementModel, setNewEntitlementModel] = useState<EntitlementConfig["model"] | undefined>(undefined);
  const [editingPolicy, setEditingPolicy] = useState<InitialPolicy | null>(null);
  const [editLoadingId, setEditLoadingId] = useState<string | null>(null);
  const [viewing, setViewing] = useState<Record<string, unknown> | null>(null);
  const [viewLoading, setViewLoading] = useState(false);
  const [busyVersionId, setBusyVersionId] = useState<string | null>(null);
  const [cloneLoadingId, setCloneLoadingId] = useState<string | null>(null);

  const [compareOpen, setCompareOpen] = useState(false);
  const [compareA, setCompareA] = useState("");
  const [compareB, setCompareB] = useState("");
  const [compareLoading, setCompareLoading] = useState(false);
  const [compareResult, setCompareResult] = useState<PolicyVersionDiffEntry[] | null>(null);

  const [complianceOpen, setComplianceOpen] = useState(false);
  const [complianceVersionId, setComplianceVersionId] = useState<string | null>(null);
  const [complianceCountry, setComplianceCountry] = useState("IN");
  const [complianceState, setComplianceState] = useState("");
  const [complianceCategory, setComplianceCategory] = useState("");
  const [complianceLoading, setComplianceLoading] = useState(false);
  const [complianceResult, setComplianceResult] = useState<ComplianceCheckResult[] | null>(null);

  const versionOptions = leaveTypes.flatMap((lt) =>
    lt.versions.map((v) => ({ value: v.id, label: `${lt.name} v${v.version} (${v.status})` })),
  );

  async function publish(versionId: string) {
    try {
      const res = await fetch(`/api/leave/policies/${versionId}/publish`, { method: "POST" });
      if (!res.ok) throw new Error("Failed to publish");
      toast.success("Policy version published");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to publish");
    }
  }

  async function viewVersion(versionId: string) {
    setViewLoading(true);
    setViewing(null);
    try {
      const res = await fetch(`/api/leave/policies/${versionId}`);
      if (!res.ok) throw new Error("Failed to load policy version");
      const data = await res.json();
      setViewing(data);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to load policy version");
    } finally {
      setViewLoading(false);
    }
  }

  /** Published versions are immutable, so editing one first clones it into
   * a fresh draft (server-side, via the existing clone endpoint) and edits
   * that draft instead — the admin publishes it from the table when ready. */
  async function editPolicy(leaveType: LeaveTypeRow) {
    const latest = leaveType.versions[0];
    if (!latest) return;
    if (latest.status === "ARCHIVED") {
      toast.error("Archived policies can't be edited — clone a published version instead.");
      return;
    }
    setEditLoadingId(latest.id);
    try {
      let versionId = latest.id;
      if (latest.status === "PUBLISHED") {
        const cloneRes = await fetch(`/api/leave/policies/${latest.id}/clone`, { method: "POST" });
        if (!cloneRes.ok) throw new Error("Failed to create an editable draft");
        const cloned = await cloneRes.json();
        versionId = cloned.id;
      }
      const res = await fetch(`/api/leave/policies/${versionId}`);
      if (!res.ok) throw new Error("Failed to load policy version");
      const data = await res.json();
      setEditingPolicy({
        versionId: data.id,
        leaveTypeId: data.leaveTypeId,
        name: data.leaveType.name,
        code: data.leaveType.code ?? "",
        icon: data.leaveType.icon,
        color: data.leaveType.color,
        classification: data.classification,
        unit: data.unit,
        effectiveFrom: data.effectiveFrom,
        configuration: data.configuration,
        applicabilityRules: (data.applicabilityRules as { mode: string; dimension: string; value: string }[]).map((r) => ({
          mode: r.mode as "INCLUDE" | "EXCLUDE",
          dimension: r.dimension as InitialPolicy["applicabilityRules"][number]["dimension"],
          value: r.value,
        })),
      });
      if (latest.status === "PUBLISHED") {
        toast.success("Created a new draft from the published policy. Save your changes, then publish it when ready.");
        router.refresh();
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to open policy for editing");
    } finally {
      setEditLoadingId(null);
    }
  }

  async function archiveVersion(versionId: string) {
    if (!window.confirm("Archive this published policy? It will stop applying to new requests.")) return;
    setBusyVersionId(versionId);
    try {
      const res = await fetch(`/api/leave/policies/${versionId}/archive`, { method: "POST" });
      if (!res.ok) throw new Error("Failed to archive");
      toast.success("Policy version archived");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to archive");
    } finally {
      setBusyVersionId(null);
    }
  }

  async function deleteDraft(versionId: string) {
    if (!window.confirm("Delete this draft policy version? This cannot be undone.")) return;
    setBusyVersionId(versionId);
    try {
      const res = await fetch(`/api/leave/policies/${versionId}`, { method: "DELETE" });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error?.message ?? body.error ?? "Failed to delete draft");
      }
      toast.success("Draft deleted");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to delete draft");
    } finally {
      setBusyVersionId(null);
    }
  }

  async function cloneVersion(versionId: string) {
    setCloneLoadingId(versionId);
    try {
      const res = await fetch(`/api/leave/policies/${versionId}/clone`, { method: "POST" });
      if (!res.ok) throw new Error("Failed to clone");
      toast.success("Cloned into a new draft version");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to clone");
    } finally {
      setCloneLoadingId(null);
    }
  }

  function openCompare(versionId: string) {
    setCompareA(versionId);
    setCompareB("");
    setCompareResult(null);
    setCompareOpen(true);
  }

  async function runCompare() {
    if (!compareA || !compareB) return;
    setCompareLoading(true);
    setCompareResult(null);
    try {
      const res = await fetch(`/api/leave/policies/compare?versionA=${compareA}&versionB=${compareB}`);
      if (!res.ok) throw new Error("Failed to compare versions");
      setCompareResult(await res.json());
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to compare versions");
    } finally {
      setCompareLoading(false);
    }
  }

  function openCompliance(versionId: string) {
    setComplianceVersionId(versionId);
    setComplianceCountry("IN");
    setComplianceState("");
    setComplianceCategory("");
    setComplianceResult(null);
    setComplianceOpen(true);
  }

  async function runComplianceCheck() {
    if (!complianceVersionId || !complianceCategory.trim()) return;
    setComplianceLoading(true);
    setComplianceResult(null);
    try {
      const params = new URLSearchParams({ country: complianceCountry, leaveCategory: complianceCategory });
      if (complianceState.trim()) params.set("state", complianceState.trim());
      const res = await fetch(`/api/leave/policies/${complianceVersionId}/compliance-check?${params}`);
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error?.message ?? body.error ?? "Failed to run compliance check");
      }
      setComplianceResult(await res.json());
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to run compliance check");
    } finally {
      setComplianceLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <OperationalDataTable>
        <OperationalDataTableHeader
          eyebrow="Settings → Leave Management"
          title="Leave Types & Policies"
          actions={
            <Button
              onClick={() => {
                setEditingPolicy(null);
                setShowTypeModal(true);
              }}
            >
              + Add Leave Policy
            </Button>
          }
        />

        {showTypeModal && (
          <PolicyTypeModal
            onClose={() => setShowTypeModal(false)}
            onNext={(model) => {
              setNewEntitlementModel(model);
              setShowTypeModal(false);
              setShowWizard(true);
            }}
          />
        )}

        {(showWizard || editingPolicy) && (
          <PolicyWizard
            leaveTypes={leaveTypes.map((lt) => ({ id: lt.id, name: lt.name }))}
            departments={departments}
            branches={branches}
            divisions={divisions}
            designations={designations}
            employmentTypes={employmentTypes}
            employees={employees}
            roles={roles}
            initialPolicy={editingPolicy ?? undefined}
            initialEntitlementModel={newEntitlementModel}
            onClose={() => {
              setShowWizard(false);
              setEditingPolicy(null);
              setNewEntitlementModel(undefined);
            }}
          />
        )}

        <OperationalDataTableWrap>
          <OperationalTable>
            <thead>
              <tr>
                {["Leave type", "Code", "Active Version", "Status", "Classification", "Model", ""].map((h) => (
                  <OperationalTableHead key={h}>{h}</OperationalTableHead>
                ))}
              </tr>
            </thead>
            <tbody>
              {leaveTypes.length === 0 ? (
                <OperationalTableEmpty colSpan={7}>No leave types configured yet.</OperationalTableEmpty>
              ) : (
                leaveTypes.map((lt) => {
                  const latest = lt.versions[0];
                  return (
                    <tr key={lt.id}>
                      <OperationalTableCell className="font-medium text-slate-900 dark:text-slate-100">
                        <span className="inline-flex items-center gap-2">
                          <span
                            aria-hidden="true"
                            className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: lt.color ?? "var(--mn-text-muted)" }}
                          />
                          {lt.icon && <span aria-hidden="true">{lt.icon}</span>}
                          {lt.name}
                        </span>
                      </OperationalTableCell>
                      <OperationalTableCell>{lt.code ?? "-"}</OperationalTableCell>
                      <OperationalTableCell>{latest ? `v${latest.version}` : "-"}</OperationalTableCell>
                      <OperationalTableCell>
                        {latest && (
                          <OperationalStatus tone={STATUS_TONE[latest.status] ?? "neutral"}>
                            {latest.status}
                          </OperationalStatus>
                        )}
                      </OperationalTableCell>
                      <OperationalTableCell>{latest?.classification ?? "-"}</OperationalTableCell>
                      <OperationalTableCell>{latest?.entitlementModel ?? "-"}</OperationalTableCell>
                      <OperationalTableCell>
                        <div className="flex flex-wrap gap-2">
                          {latest && (
                            <Button variant="outline" size="sm" onClick={() => viewVersion(latest.id)}>
                              View
                            </Button>
                          )}
                          {latest && latest.status !== "ARCHIVED" && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => editPolicy(lt)}
                              disabled={editLoadingId === latest.id}
                            >
                              Edit
                            </Button>
                          )}
                          {latest && latest.status === "DRAFT" && (
                            <>
                              <Button size="sm" onClick={() => publish(latest.id)}>
                                Publish
                              </Button>
                              <Button
                                variant="destructive"
                                size="sm"
                                onClick={() => deleteDraft(latest.id)}
                                disabled={busyVersionId === latest.id}
                              >
                                Delete
                              </Button>
                            </>
                          )}
                          {latest && latest.status === "PUBLISHED" && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => archiveVersion(latest.id)}
                              disabled={busyVersionId === latest.id}
                            >
                              Archive
                            </Button>
                          )}
                          {latest && latest.status !== "ARCHIVED" && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => cloneVersion(latest.id)}
                              disabled={cloneLoadingId === latest.id}
                            >
                              Clone
                            </Button>
                          )}
                          {latest && (
                            <Button variant="outline" size="sm" onClick={() => openCompare(latest.id)}>
                              Compare
                            </Button>
                          )}
                          {latest && (
                            <Button variant="outline" size="sm" onClick={() => openCompliance(latest.id)}>
                              Compliance check
                            </Button>
                          )}
                        </div>
                      </OperationalTableCell>
                    </tr>
                  );
                })
              )}
            </tbody>
          </OperationalTable>
        </OperationalDataTableWrap>
      </OperationalDataTable>

      <WorkspaceDialog
        open={viewLoading || viewing !== null}
        onClose={() => setViewing(null)}
        eyebrow="Leave policy"
        title={viewing ? `${(viewing.leaveType as { name?: string } | undefined)?.name ?? "Policy"} — v${viewing.version}` : "Loading…"}
        description="Read-only view of this policy version's configuration."
      >
        {viewLoading && !viewing ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">Loading…</p>
        ) : viewing ? (
          <div className="space-y-3 text-sm text-slate-900 dark:text-slate-100">
            <div className="grid grid-cols-2 gap-3">
              <div><span className="text-xs text-slate-500 dark:text-slate-400">Status</span><p>{String(viewing.status)}</p></div>
              <div><span className="text-xs text-slate-500 dark:text-slate-400">Classification</span><p>{String(viewing.classification)}</p></div>
              <div><span className="text-xs text-slate-500 dark:text-slate-400">Unit</span><p>{String(viewing.unit)}</p></div>
              <div><span className="text-xs text-slate-500 dark:text-slate-400">Rounding</span><p>{String(viewing.roundingMode)}</p></div>
              <div><span className="text-xs text-slate-500 dark:text-slate-400">Effective from</span><p>{new Date(viewing.effectiveFrom as string).toLocaleDateString()}</p></div>
              <div><span className="text-xs text-slate-500 dark:text-slate-400">Effective until</span><p>{viewing.effectiveUntil ? new Date(viewing.effectiveUntil as string).toLocaleDateString() : "—"}</p></div>
            </div>
            <div>
              <span className="text-xs text-slate-500 dark:text-slate-400">Applicability rules</span>
              {Array.isArray(viewing.applicabilityRules) && viewing.applicabilityRules.length > 0 ? (
                <ul className="mt-1 space-y-1 text-xs">
                  {(viewing.applicabilityRules as { mode: string; dimension: string; value: string }[]).map((r, i) => (
                    <li key={i}>{r.mode} {r.dimension} = {r.value}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-slate-500 dark:text-slate-400">None — applies to everyone</p>
              )}
            </div>
            <div>
              <span className="text-xs text-slate-500 dark:text-slate-400">Full configuration</span>
              <pre className="mt-1 max-h-80 overflow-auto rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 text-xs">
                {JSON.stringify(viewing.configuration, null, 2)}
              </pre>
            </div>
          </div>
        ) : null}
      </WorkspaceDialog>

      <WorkspaceDialog
        open={compareOpen}
        onClose={() => setCompareOpen(false)}
        eyebrow="Leave policy"
        title="Compare versions"
        description="Field-by-field diff between two policy versions — top-level metadata and each changed configuration section."
        size="wide"
        footer={<Button onClick={runCompare} disabled={compareLoading || !compareA || !compareB}>{compareLoading ? "Comparing…" : "Compare"}</Button>}
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-900 dark:text-slate-100">Version A</label>
              <DropdownSelect value={compareA} onValueChange={setCompareA} options={versionOptions} />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-900 dark:text-slate-100">Version B</label>
              <DropdownSelect value={compareB} onValueChange={setCompareB} options={versionOptions} />
            </div>
          </div>
          {compareResult && (
            compareResult.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">No differences — these versions are identical.</p>
            ) : (
              <OperationalTable>
                <thead>
                  <tr>
                    {["Field", "Version A", "Version B"].map((h) => (
                      <OperationalTableHead key={h}>{h}</OperationalTableHead>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {compareResult.map((d) => (
                    <tr key={d.path}>
                      <OperationalTableCell className="font-medium text-slate-900 dark:text-slate-100">{d.path}</OperationalTableCell>
                      <OperationalTableCell><code className="text-xs">{JSON.stringify(d.before)}</code></OperationalTableCell>
                      <OperationalTableCell><code className="text-xs">{JSON.stringify(d.after)}</code></OperationalTableCell>
                    </tr>
                  ))}
                </tbody>
              </OperationalTable>
            )
          )}
        </div>
      </WorkspaceDialog>

      <WorkspaceDialog
        open={complianceOpen}
        onClose={() => setComplianceOpen(false)}
        eyebrow="Leave policy"
        title="Compliance check"
        description="Flags configurations that appear below a statutory minimum for the chosen jurisdiction. This is not a legal compliance guarantee — HR/legal review is recommended."
        size="wide"
        footer={<Button onClick={runComplianceCheck} disabled={complianceLoading || !complianceCategory.trim()}>{complianceLoading ? "Checking…" : "Check"}</Button>}
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-900 dark:text-slate-100">Country code</label>
              <Input value={complianceCountry} onChange={(e) => setComplianceCountry(e.target.value)} placeholder="IN" />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-900 dark:text-slate-100">State (optional)</label>
              <Input value={complianceState} onChange={(e) => setComplianceState(e.target.value)} placeholder="e.g. Tamil Nadu" />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-900 dark:text-slate-100">Leave category</label>
              <Input value={complianceCategory} onChange={(e) => setComplianceCategory(e.target.value)} placeholder="e.g. CASUAL, SICK, EARNED, MATERNITY" />
            </div>
          </div>
          {complianceResult && (
            complianceResult.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">No applicable statutory templates found for this jurisdiction/category.</p>
            ) : (
              <div className="space-y-2">
                {complianceResult.map((r) => (
                  <div
                    key={r.templateId}
                    className={
                      r.belowMinimum
                        ? "rounded-lg border border-rose-300 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 p-3 text-xs"
                        : "rounded-lg border border-slate-200 dark:border-slate-800 p-3 text-xs"
                    }
                  >
                    <p className="font-medium text-slate-900 dark:text-slate-100">
                      {r.statutoryName} — {r.jurisdiction}
                    </p>
                    <p className="mt-1 text-slate-600 dark:text-slate-300">{r.message}</p>
                  </div>
                ))}
              </div>
            )
          )}
        </div>
      </WorkspaceDialog>
    </div>
  );
}
