"use client";

import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { toast } from "@/modules/notifications/client";
import { Input } from "@/components/ui/input";
import { WorkspaceDialogLayer } from "@/components/layout/workspace-dialog";
import { LocationBadge } from "./location-badge";
import { fetchJson } from "./shared";
import type { DraftCircle } from "./geofence-map";

const GeofenceMap = dynamic(() => import("./geofence-map").then((m) => m.GeofenceMap), { ssr: false });

const cardClass =
  "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs";
const selectClass =
  "h-10 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-(--frappe-primary-soft-border)";

type Geofence = {
  id: string;
  name: string;
  type: string;
  shape: string;
  centerLat: number | null;
  centerLng: number | null;
  radiusMeters: number | null;
  address: string | null;
  isActive: boolean;
  crmAccountId: string | null;
  dwellMinutesForVisit: number;
};

type CrmAccountOption = { id: string; name: string; geoLatitude: number | null; geoLongitude: number | null; geoVisitRadiusMeters: number | null };

const GEOFENCE_TYPES = ["OFFICE", "BRANCH", "WAREHOUSE", "PORT", "CFS", "CUSTOMER", "TEMP_WORKSITE", "SALES_TERRITORY", "RESTRICTED_ZONE"];

function Field({ label, htmlFor, hint, required, children }: { label: string; htmlFor: string; hint?: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="text-sm font-medium text-slate-700 dark:text-slate-300">
        {label}
        {required ? <span className="text-rose-500"> *</span> : null}
      </label>
      {children}
      {hint ? <p className="text-xs text-slate-500 dark:text-slate-400">{hint}</p> : null}
    </div>
  );
}

export function GeofencesTab() {
  const [geofences, setGeofences] = useState<Geofence[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [accounts, setAccounts] = useState<CrmAccountOption[]>([]);
  const [form, setForm] = useState({
    name: "",
    type: "CUSTOMER",
    centerLat: "",
    centerLng: "",
    radiusMeters: "150",
    address: "",
    crmAccountId: "",
    dwellMinutesForVisit: "3",
  });
  const [drawing, setDrawing] = useState(false);
  const [draft, setDraft] = useState<DraftCircle>(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      const data = await fetchJson<Geofence[]>("/api/hrms/location-tracking/geofences");
      setGeofences(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load geofences");
    }
  }, []);

  useEffect(() => {
    const timeout = window.setTimeout(load, 0);
    return () => window.clearTimeout(timeout);
  }, [load]);

  useEffect(() => {
    if (!modalOpen) return;
    fetchJson<CrmAccountOption[]>("/api/hrms/location-tracking/crm-accounts").then(setAccounts).catch(() => setAccounts([]));
  }, [modalOpen]);

  function handleDraft(next: DraftCircle) {
    setDraft(next);
    if (!next) return;
    setForm((f) => ({
      ...f,
      centerLat: next.lat.toFixed(6),
      centerLng: next.lng.toFixed(6),
      radiusMeters: next.radiusMeters > 0 ? String(next.radiusMeters) : f.radiusMeters,
    }));
  }

  function applyAccountGeo(accountId: string) {
    const account = accounts.find((a) => a.id === accountId);
    setForm((f) => ({
      ...f,
      crmAccountId: accountId,
      centerLat: account?.geoLatitude != null ? String(account.geoLatitude) : f.centerLat,
      centerLng: account?.geoLongitude != null ? String(account.geoLongitude) : f.centerLng,
      radiusMeters: account?.geoVisitRadiusMeters != null ? String(account.geoVisitRadiusMeters) : f.radiusMeters,
    }));
  }

  async function submit() {
    if (!form.name || !form.centerLat || !form.centerLng || !form.radiusMeters) {
      toast.error("Name, latitude, longitude and radius are required.");
      return;
    }
    setSaving(true);
    try {
      await fetchJson("/api/hrms/location-tracking/geofences", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          type: form.type,
          shape: "CIRCLE",
          centerLat: Number(form.centerLat),
          centerLng: Number(form.centerLng),
          radiusMeters: Number(form.radiusMeters),
          address: form.address || undefined,
          crmAccountId: form.type === "CUSTOMER" && form.crmAccountId ? form.crmAccountId : undefined,
          dwellMinutesForVisit: Number(form.dwellMinutesForVisit) || 3,
        }),
      });
      toast.success("Geofence created");
      setModalOpen(false);
      setForm({ name: "", type: "CUSTOMER", centerLat: "", centerLng: "", radiusMeters: "150", address: "", crmAccountId: "", dwellMinutesForVisit: "3" });
      setDraft(null);
      setDrawing(false);
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create geofence");
    } finally {
      setSaving(false);
    }
  }

  async function deactivate(id: string) {
    try {
      await fetchJson(`/api/hrms/location-tracking/geofences/${id}`, { method: "DELETE" });
      toast.success("Geofence deactivated");
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to deactivate geofence");
    }
  }

  if (error && !geofences) {
    return (
      <div className={`${cardClass} p-10 flex flex-col items-center text-center gap-3`}>
        <p className="text-sm text-rose-600 dark:text-rose-400">{error}</p>
        <button
          onClick={load}
          className="py-2 px-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-sm rounded-xl transition-all"
        >
          Try again
        </button>
      </div>
    );
  }
  if (!geofences) {
    return (
      <div className={`${cardClass} p-10 text-center text-sm text-slate-500 dark:text-slate-400`}>
        Loading geofences.
      </div>
    );
  }

  return (
    <div className={cardClass}>
      <div className="border-b border-slate-200/90 dark:border-slate-800 px-6 py-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">Geofences</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-2xl">
            Circular geofences for offices, branches, warehouses, ports, CFS, customers, worksites, sales territories and restricted zones. The data model also supports polygon shapes; the draw tool currently creates circles only.
          </p>
        </div>
        <button
          onClick={() => setModalOpen(true)}
          className="py-1.5 px-3 bg-gradient-to-r from-indigo-600 via-indigo-700 to-indigo-600 hover:from-indigo-700 hover:to-indigo-800 text-white font-semibold text-xs rounded-lg shadow-sm transition-all active:scale-[0.99]"
        >
          New geofence
        </button>
      </div>

      <div className="p-6 pb-0">
        <GeofenceMap existing={geofences} drawing={false} draft={null} onDraftChange={() => {}} />
      </div>

      <div className="overflow-x-auto p-6">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-200/90 dark:border-slate-800">
              <th className="px-4 py-2.5">Name</th>
              <th className="px-4 py-2.5">Type</th>
              <th className="px-4 py-2.5">Radius</th>
              <th className="px-4 py-2.5">Address</th>
              <th className="px-4 py-2.5">Status</th>
              <th className="px-4 py-2.5">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {geofences.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-xs italic text-slate-500 dark:text-slate-400">
                  No geofences configured yet. Create one to start detecting arrivals/departures for attendance, customer visits, or restricted zones.
                </td>
              </tr>
            ) : (
              geofences.map((gf) => (
                <tr key={gf.id}>
                  <td className="px-4 py-2.5 text-slate-800 dark:text-slate-100 font-medium">{gf.name}</td>
                  <td className="px-4 py-2.5 text-slate-700 dark:text-slate-300">{gf.type}</td>
                  <td className="px-4 py-2.5 text-slate-700 dark:text-slate-300">{gf.radiusMeters ? `${gf.radiusMeters} m` : "—"}</td>
                  <td className="px-4 py-2.5 text-slate-500 dark:text-slate-400">{gf.address ?? "—"}</td>
                  <td className="px-4 py-2.5">
                    <LocationBadge tone={gf.isActive ? "success" : "neutral"}>{gf.isActive ? "Active" : "Inactive"}</LocationBadge>
                  </td>
                  <td className="px-4 py-2.5">
                    {gf.isActive ? (
                      <button
                        onClick={() => deactivate(gf.id)}
                        className="py-1.5 px-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-xs rounded-lg transition-all"
                      >
                        Deactivate
                      </button>
                    ) : (
                      "—"
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <WorkspaceDialogLayer open={modalOpen} onClose={() => setModalOpen(false)} size="wide">
        <div className="p-6 space-y-4">
          <div>
            <p className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">Location & Field Tracking</p>
            <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-100 mt-0.5">New geofence</h2>
          </div>

          <Field label="Name" htmlFor="gf-name" required>
            <Input id="gf-name" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
          </Field>
          <Field label="Type" htmlFor="gf-type" required>
            <select id="gf-type" value={form.type} onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))} className={selectClass}>
              {GEOFENCE_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t.replace(/_/g, " ")}
                </option>
              ))}
            </select>
          </Field>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <p className="text-sm font-medium text-slate-800 dark:text-slate-100">Draw on map</p>
              <button
                type="button"
                onClick={() => setDrawing((d) => !d)}
                className={
                  drawing
                    ? "py-1.5 px-3 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-lg transition-all"
                    : "py-1.5 px-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-xs rounded-lg transition-all"
                }
              >
                {drawing ? "Drawing… click map" : "Draw circle"}
              </button>
            </div>
            <GeofenceMap
              existing={geofences ?? []}
              drawing={drawing}
              draft={draft}
              onDraftChange={handleDraft}
              center={form.centerLat && form.centerLng ? [Number(form.centerLat), Number(form.centerLng)] : undefined}
            />
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {drawing ? "Click the map to set the center, then drag to set the radius." : "Click \"Draw circle\" and click-drag on the map, or enter coordinates manually below."}
            </p>
          </div>

          {form.type === "CUSTOMER" ? (
            <Field label="Link to customer" htmlFor="gf-account" hint="Selecting a customer auto-fills coordinates if the account has them saved.">
              <select id="gf-account" value={form.crmAccountId} onChange={(e) => applyAccountGeo(e.target.value)} className={selectClass}>
                <option value="">— none —</option>
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </Field>
          ) : null}
          <div className="grid grid-cols-2 gap-4">
            <Field label="Latitude" htmlFor="gf-lat" required>
              <Input id="gf-lat" type="number" step="any" value={form.centerLat} onChange={(e) => setForm((f) => ({ ...f, centerLat: e.target.value }))} />
            </Field>
            <Field label="Longitude" htmlFor="gf-lng" required>
              <Input id="gf-lng" type="number" step="any" value={form.centerLng} onChange={(e) => setForm((f) => ({ ...f, centerLng: e.target.value }))} />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Radius (meters)" htmlFor="gf-radius" required>
              <Input id="gf-radius" type="number" min={10} value={form.radiusMeters} onChange={(e) => setForm((f) => ({ ...f, radiusMeters: e.target.value }))} />
            </Field>
            {form.type === "CUSTOMER" ? (
              <Field label="Visit dwell (minutes)" htmlFor="gf-dwell" hint="Time inside before a visit is proposed for confirmation.">
                <Input id="gf-dwell" type="number" min={1} value={form.dwellMinutesForVisit} onChange={(e) => setForm((f) => ({ ...f, dwellMinutesForVisit: e.target.value }))} />
              </Field>
            ) : null}
          </div>
          <Field label="Address (optional)" htmlFor="gf-address">
            <Input id="gf-address" value={form.address} onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))} />
          </Field>
          <div className="flex justify-end gap-2 border-t border-slate-200/90 dark:border-slate-800 pt-4">
            <button
              onClick={() => setModalOpen(false)}
              disabled={saving}
              className="py-2 px-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-sm rounded-xl transition-all disabled:opacity-60"
            >
              Cancel
            </button>
            <button
              onClick={submit}
              disabled={saving}
              className="py-2 px-4 bg-gradient-to-r from-indigo-600 via-indigo-700 to-indigo-600 hover:from-indigo-700 hover:to-indigo-800 text-white font-semibold text-sm rounded-xl shadow-lg shadow-indigo-600/25 transition-all active:scale-[0.99] disabled:opacity-60"
            >
              {saving ? "Creating…" : "Create geofence"}
            </button>
          </div>
        </div>
      </WorkspaceDialogLayer>
    </div>
  );
}
