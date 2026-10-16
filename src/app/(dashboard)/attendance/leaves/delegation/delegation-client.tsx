"use client";

import { useEffect, useState } from "react";
import { toast } from "@/modules/notifications/client";
import {
  OperationalDataTable,
  OperationalDataTableHeader,
  OperationalDataTableWrap,
  OperationalTable,
  OperationalTableCell,
  OperationalTableEmpty,
  OperationalTableHead,
} from "@/components/data-display/operational-data-table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DropdownSelect } from "@/components/ui/dropdown-select";

type Delegation = {
  id: string;
  delegatorId: string;
  delegateId: string;
  effectiveFrom: string;
  effectiveTo: string | null;
  reason: string | null;
  delegator: { name: string };
  delegate: { name: string };
};

export function DelegationClient({
  currentUserId,
  employees,
}: {
  currentUserId: string;
  employees: { id: string; name: string }[];
}) {
  const [delegations, setDelegations] = useState<Delegation[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [delegateId, setDelegateId] = useState("");
  const [effectiveFrom, setEffectiveFrom] = useState(new Date().toISOString().slice(0, 10));
  const [effectiveTo, setEffectiveTo] = useState("");
  const [reason, setReason] = useState("");

  async function load() {
    setLoading(true);
    try {
      const res = await fetch("/api/leave/delegations");
      if (!res.ok) throw new Error("Failed to load delegations");
      setDelegations(await res.json());
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to load delegations");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function createDelegation() {
    if (!delegateId) return;
    setSaving(true);
    try {
      const res = await fetch("/api/leave/delegations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          delegateId,
          effectiveFrom: new Date(effectiveFrom).toISOString(),
          effectiveTo: effectiveTo ? new Date(effectiveTo).toISOString() : undefined,
          reason: reason.trim() || undefined,
        }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error?.message ?? body.error ?? "Failed to create delegation");
      }
      toast.success("Approval delegation created");
      setDelegateId("");
      setEffectiveTo("");
      setReason("");
      load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to create delegation");
    } finally {
      setSaving(false);
    }
  }

  async function revoke(id: string) {
    if (!window.confirm("Revoke this delegation? Approvals will route back to you immediately.")) return;
    setBusyId(id);
    try {
      const res = await fetch(`/api/leave/delegations/${id}/revoke`, { method: "POST" });
      if (!res.ok) throw new Error("Failed to revoke delegation");
      toast.success("Delegation revoked");
      load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to revoke delegation");
    } finally {
      setBusyId(null);
    }
  }

  const mine = (delegations ?? []).filter((d) => d.delegatorId === currentUserId);

  return (
    <div className="space-y-6">
      <OperationalDataTable>
        <OperationalDataTableHeader
          eyebrow="Leave Management"
          title="Approval delegation"
          description="Hand off your leave-approval authority to a backup approver for a date range — while active, requests routed to you resolve to them instead."
        />
        <div className="grid grid-cols-1 gap-3 px-5 pb-5 sm:grid-cols-4 sm:items-end">
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-900 dark:text-slate-100">Delegate to</label>
            <DropdownSelect
              value={delegateId}
              onValueChange={setDelegateId}
              options={employees.map((e) => ({ value: e.id, label: e.name }))}
              placeholder="Select an employee"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-900 dark:text-slate-100">Effective from</label>
            <Input type="date" value={effectiveFrom} onChange={(e) => setEffectiveFrom(e.target.value)} />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-900 dark:text-slate-100">Effective to (optional)</label>
            <Input type="date" value={effectiveTo} onChange={(e) => setEffectiveTo(e.target.value)} />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-900 dark:text-slate-100">Reason (optional)</label>
            <Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. On leave myself" />
          </div>
          <div className="sm:col-span-4">
            <Button onClick={createDelegation} disabled={saving || !delegateId}>
              {saving ? "Delegating…" : "Delegate approvals"}
            </Button>
          </div>
        </div>

        <OperationalDataTableWrap>
          <OperationalTable>
            <thead>
              <tr>
                {["Delegate", "Effective from", "Effective to", "Reason", ""].map((h) => (
                  <OperationalTableHead key={h}>{h}</OperationalTableHead>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <OperationalTableEmpty colSpan={5}>Loading…</OperationalTableEmpty>
              ) : mine.length === 0 ? (
                <OperationalTableEmpty colSpan={5}>No active delegations — approvals route to you as normal.</OperationalTableEmpty>
              ) : (
                mine.map((d) => (
                  <tr key={d.id}>
                    <OperationalTableCell className="font-medium text-slate-900 dark:text-slate-100">{d.delegate.name}</OperationalTableCell>
                    <OperationalTableCell>{new Date(d.effectiveFrom).toLocaleDateString()}</OperationalTableCell>
                    <OperationalTableCell>{d.effectiveTo ? new Date(d.effectiveTo).toLocaleDateString() : "Open-ended"}</OperationalTableCell>
                    <OperationalTableCell>{d.reason ?? "-"}</OperationalTableCell>
                    <OperationalTableCell>
                      <Button variant="destructive" size="sm" onClick={() => revoke(d.id)} disabled={busyId === d.id}>
                        Revoke
                      </Button>
                    </OperationalTableCell>
                  </tr>
                ))
              )}
            </tbody>
          </OperationalTable>
        </OperationalDataTableWrap>
      </OperationalDataTable>
    </div>
  );
}
