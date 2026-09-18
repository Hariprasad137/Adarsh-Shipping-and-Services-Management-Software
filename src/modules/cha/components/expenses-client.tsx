"use client";

import { NativeSelect } from "@/components/ui/native-select";
import { DateInput } from "@/components/ui/date-input";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "@/modules/notifications/client";
import {
  CreditCard,
  Search,
  Filter,
  MessageSquare,
  ChevronDown,
  Plus,
  X,
  AlertTriangle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { FileUploadField } from "@/components/forms/file-upload/file-upload-field";
import * as actions from "@/modules/cha/actions";
import Link from "next/link";
import { formatChaBadgeLabel } from "@/lib/cha-badges";
import { WorkspaceDialogLayer } from "@/components/layout/workspace-dialog";

interface ExpensesClientProps {
  initialExpenses: any[];
  filters: {
    status?: string;
    search?: string;
    isUrgent?: boolean;
  };
  currentUserId: string;
  canManageExpenses: boolean;
  canPayExpenses: boolean;
  canCreateExpenses: boolean;
  jobOptions: {
    id: string;
    jobNumber: string;
    title: string;
    customer?: { name: string } | null;
  }[];
  basePath?: string;
}

type BadgeTone = "success" | "danger" | "warning" | "accent" | "neutral";

const cardClass =
  "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs";

const inputClass =
  "h-11 w-full min-w-0 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 text-sm font-medium text-slate-700 dark:text-slate-200 outline-none focus:border-(--frappe-primary) focus:ring-2 focus:ring-(--frappe-primary-soft) disabled:opacity-60";

const textareaClass =
  "w-full min-h-24 resize-y rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 outline-none focus:border-(--frappe-primary) focus:ring-2 focus:ring-(--frappe-primary-soft)";

const selectClass =
  "h-11 w-full min-w-0 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 text-sm font-bold text-slate-700 dark:text-slate-200 outline-none focus:border-(--frappe-primary) focus:ring-2 focus:ring-(--frappe-primary-soft)";

const BADGE_TONE_CLASS: Record<BadgeTone, string> = {
  success:
    "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-400 dark:border-emerald-800",
  danger:
    "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/30 dark:text-rose-400 dark:border-rose-800",
  warning:
    "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/30 dark:text-amber-400 dark:border-amber-800",
  accent:
    "bg-(--frappe-primary-soft) text-(--frappe-primary-strong) border-(--frappe-primary-soft-border)",
  neutral:
    "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
};

function Badge({ tone, className = "", children }: { tone: BadgeTone; className?: string; children: React.ReactNode }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[10px] font-bold whitespace-nowrap uppercase ${BADGE_TONE_CLASS[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

function FieldLabel({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <span className={`block text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500 ${className}`}>
      {children}
    </span>
  );
}

function getPaymentProofLinks(paymentProofKey?: string | null) {
  if (!paymentProofKey) return [];
  try {
    const parsed = JSON.parse(paymentProofKey);
    if (Array.isArray(parsed)) {
      return parsed.filter(
        (entry): entry is string =>
          typeof entry === "string" && entry.trim().length > 0,
      );
    }
  } catch {
    // Older payments stored a single URL directly.
  }
  return [paymentProofKey];
}

function getReceiptLinks(receiptKey?: string | null) {
  if (!receiptKey) return [];
  try {
    const parsed = JSON.parse(receiptKey);
    if (Array.isArray(parsed)) {
      return parsed.filter(
        (entry): entry is string =>
          typeof entry === "string" && entry.trim().length > 0,
      );
    }
  } catch {
    // Older line items stored a single URL directly.
  }
  return [receiptKey];
}

function getExpenseStatusBadgeTone(status?: string | null): BadgeTone {
  switch (status) {
    case "PAID":
    case "RECEIPT_ACKNOWLEDGED":
      return "success";
    case "APPROVED":
    case "READY_FOR_DISBURSEMENT":
      return "accent";
    case "UNDER_REVIEW":
    case "ACCOUNTS_REVIEW":
    case "CLARIFICATION_REQUIRED":
      return "warning";
    case "URGENT_PAYMENT_REQUIRED":
    case "REJECTED":
      return "danger";
    default:
      return "neutral";
  }
}

const FUEL_POLICY_RATE_PER_KM = 3.75;
const NOMINATIM_SEARCH_URL = "https://nominatim.openstreetmap.org/search";
const OSRM_ROUTE_URL = "https://router.project-osrm.org/route/v1/driving";

type GeoPoint = { lat: number; lon: number };
type LocationSuggestion = {
  displayName: string;
  lat: number;
  lon: number;
};

type ExpenseRaiseView = "GENERAL" | "FUEL";

type FuelExpenseRow = {
  id: string;
  mode: "KM" | "ROUTE";
  km: string;
  fromAddress: string;
  toAddress: string;
  stopAddresses: string[];
  routeDistanceKm: number | null;
  routeDistanceStatus: string;
  routeCoordinates: GeoPoint[];
  mapSnapshotFile: File | null;
  roundTrip: boolean;
  purpose: string;
  requiredDate: string;
  receiptFiles: File[];
};

function createFuelExpenseRow(): FuelExpenseRow {
  return {
    id: `fuel-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    mode: "KM",
    km: "",
    fromAddress: "",
    toAddress: "",
    stopAddresses: [],
    routeDistanceKm: null,
    routeDistanceStatus: "",
    routeCoordinates: [],
    mapSnapshotFile: null,
    roundTrip: false,
    purpose: "",
    requiredDate: new Date().toISOString().slice(0, 10),
    receiptFiles: [],
  };
}

function getFuelRowDistanceKm(row: FuelExpenseRow) {
  const oneWayKm =
    row.mode === "KM" ? Number(row.km) || 0 : (row.routeDistanceKm ?? 0);
  return Math.max(0, row.roundTrip ? oneWayKm * 2 : oneWayKm);
}

function getFuelRowAmount(row: FuelExpenseRow) {
  return (
    Math.round(getFuelRowDistanceKm(row) * FUEL_POLICY_RATE_PER_KM * 100) / 100
  );
}

async function searchLocations(query: string): Promise<LocationSuggestion[]> {
  const trimmed = query.trim();
  if (trimmed.length < 3) return [];
  const params = new URLSearchParams({
    q: trimmed,
    format: "jsonv2",
    addressdetails: "1",
    limit: "5",
    countrycodes: "in",
  });
  const response = await fetch(`${NOMINATIM_SEARCH_URL}?${params.toString()}`, {
    headers: { Accept: "application/json" },
  });
  if (!response.ok) throw new Error("Location search failed.");
  const results = await response.json();
  return Array.isArray(results)
    ? results
        .map((entry: any) => ({
          displayName: String(entry.display_name || ""),
          lat: Number(entry.lat),
          lon: Number(entry.lon),
        }))
        .filter(
          (entry) =>
            entry.displayName &&
            Number.isFinite(entry.lat) &&
            Number.isFinite(entry.lon),
        )
    : [];
}

async function geocodeAddress(address: string): Promise<LocationSuggestion> {
  const results = await searchLocations(address);
  if (!results.length) throw new Error(`Could not find location: ${address}`);
  return results[0];
}

function createRouteSnapshotFile(row: FuelExpenseRow, fileName: string) {
  const coords = row.routeCoordinates;
  if (coords.length < 2) return null;
  const width = 900;
  const height = 420;
  const padding = 36;
  const lats = coords.map((point) => point.lat);
  const lons = coords.map((point) => point.lon);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLon = Math.min(...lons);
  const maxLon = Math.max(...lons);
  const latSpan = Math.max(maxLat - minLat, 0.0001);
  const lonSpan = Math.max(maxLon - minLon, 0.0001);
  const points = coords
    .map((point) => {
      const x =
        padding + ((point.lon - minLon) / lonSpan) * (width - padding * 2);
      const y =
        height -
        padding -
        ((point.lat - minLat) / latSpan) * (height - padding * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
  const escapedFrom = row.fromAddress.replace(
    /[&<>"']/g,
    (char) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&apos;",
      })[char] || char,
  );
  const escapedTo = row.toAddress.replace(
    /[&<>"']/g,
    (char) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&apos;",
      })[char] || char,
  );
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <rect width="100%" height="100%" fill="#16a34a"/>
  <rect x="16" y="16" width="${width - 32}" height="${height - 32}" rx="18" fill="#ffffff" stroke="#16a34a"/>
  <polyline points="${points}" fill="none" stroke="#16a34a" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="${points.split(" ")[0].split(",")[0]}" cy="${points.split(" ")[0].split(",")[1]}" r="12" fill="#10b981"/>
  <circle cx="${points.split(" ").at(-1)?.split(",")[0]}" cy="${points.split(" ").at(-1)?.split(",")[1]}" r="12" fill="#ef4444"/>
  <text x="36" y="52" font-family="sans-serif" font-size="18" fill="#16a34a">Fuel route snapshot</text>
  <text x="36" y="${height - 62}" font-family="sans-serif" font-size="14" fill="#111827">From: ${escapedFrom}</text>
  <text x="36" y="${height - 38}" font-family="sans-serif" font-size="14" fill="#111827">To: ${escapedTo}</text>
</svg>`;
  return new File([new Blob([svg], { type: "image/svg+xml" })], fileName, {
    type: "image/svg+xml",
  });
}

function buildGoogleMapsDirectionsUrl(row: FuelExpenseRow) {
  const origin = row.fromAddress.trim();
  const destination = row.toAddress.trim();
  if (!origin || !destination) return "";
  const params = new URLSearchParams({
    api: "1",
    origin,
    destination,
    travelmode: "driving",
  });
  const stops = row.stopAddresses.map((stop) => stop.trim()).filter(Boolean);
  if (stops.length) params.set("waypoints", stops.join("|"));
  return `https://www.google.com/maps/dir/?${params.toString()}`;
}

function LocationSearchInput({
  id,
  label,
  value,
  placeholder,
  required,
  onValueChange,
  onPlaceSelected,
}: {
  id: string;
  label: string;
  value: string;
  placeholder: string;
  required?: boolean;
  onValueChange: (value: string) => void;
  onPlaceSelected: (suggestion: LocationSuggestion) => void;
}) {
  const [suggestions, setSuggestions] = useState<LocationSuggestion[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState("");

  useEffect(() => {
    const query = value.trim();
    setSearchError("");
    if (query.length < 3) {
      setSuggestions([]);
      return;
    }
    const timer = window.setTimeout(() => {
      setSearching(true);
      searchLocations(query)
        .then(setSuggestions)
        .catch((error: Error) => {
          setSuggestions([]);
          setSearchError(error.message);
        })
        .finally(() => setSearching(false));
    }, 900);
    return () => window.clearTimeout(timer);
  }, [value]);

  return (
    <div className="relative space-y-1">
      <label htmlFor={id} className="block">
        <FieldLabel>{label}</FieldLabel>
      </label>
      <input
        id={id}
        value={value}
        onChange={(e) => onValueChange(e.target.value)}
        placeholder={placeholder}
        className={inputClass}
        autoComplete="off"
        required={required}
      />
      {searching ? (
        <p className="text-xs text-slate-500 dark:text-slate-400">Searching OpenStreetMap...</p>
      ) : null}
      {searchError ? (
        <p className="text-xs text-rose-600 dark:text-rose-400">{searchError}</p>
      ) : null}
      {suggestions.length ? (
        <div className="absolute left-0 right-0 top-full z-20 mt-2 max-h-56 space-y-0.5 overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1 shadow-lg">
          {suggestions.map((suggestion) => (
            <button
              key={`${suggestion.lat}-${suggestion.lon}-${suggestion.displayName}`}
              type="button"
              className="block w-full rounded-lg px-2.5 py-2 text-left text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              onClick={() => {
                onPlaceSelected(suggestion);
                setSuggestions([]);
              }}
            >
              {suggestion.displayName}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function ExpensesClient({
  initialExpenses,
  filters,
  currentUserId,
  canManageExpenses,
  canPayExpenses,
  canCreateExpenses,
  jobOptions,
  basePath = "/cha/expenses",
}: ExpensesClientProps) {
  const router = useRouter();

  // Filter state
  const [status, setStatus] = useState(filters.status || "");
  const [search, setSearch] = useState(filters.search || "");
  const [isUrgent, setIsUrgent] = useState<string>(
    filters.isUrgent === true
      ? "true"
      : filters.isUrgent === false
        ? "false"
        : "",
  );
  const [showQueueFilters, setShowQueueFilters] = useState(false);
  const [expandedExpenseId, setExpandedExpenseId] = useState<string | null>(
    null,
  );
  const [showDirectRequestForm, setShowDirectRequestForm] = useState(false);
  const [directScope, setDirectScope] = useState<"JOB" | "OTHER">("JOB");
  const [directJobQuery, setDirectJobQuery] = useState("");
  const [directOtherPurpose, setDirectOtherPurpose] = useState("");
  const [directApprovalRoute, setDirectApprovalRoute] = useState<
    "MANAGER_THEN_ACCOUNTS" | "DIRECT_ACCOUNTS"
  >("MANAGER_THEN_ACCOUNTS");
  const [directUrgent, setDirectUrgent] = useState(false);
  const [directUrgencyReason, setDirectUrgencyReason] = useState("");
  const [directCategory, setDirectCategory] = useState("Miscellaneous");
  const [directPurpose, setDirectPurpose] = useState("");
  const [directAmount, setDirectAmount] = useState("");
  const [directRequiredDate, setDirectRequiredDate] = useState("");
  const [directUpiNumber, setDirectUpiNumber] = useState("");
  const [directUpiId, setDirectUpiId] = useState("");
  const [directLineReceiptFiles, setDirectLineReceiptFiles] = useState<File[]>(
    [],
  );
  const [raiseView, setRaiseView] = useState<ExpenseRaiseView>("GENERAL");
  const [fuelRows, setFuelRows] = useState<FuelExpenseRow[]>(() => [
    createFuelExpenseRow(),
  ]);
  const [routeLoadingRowId, setRouteLoadingRowId] = useState<string | null>(
    null,
  );
  const [routePlannerRowId, setRoutePlannerRowId] = useState<string | null>(
    null,
  );

  // Loading
  const [loading, setLoading] = useState<string | null>(null);

  // Forms
  const [reviewRequestId, setReviewRequestId] = useState<string | null>(null);
  const [reviewStatus, setReviewStatus] = useState("");
  const [reviewRemarks, setReviewRemarks] = useState("");
  const [clarificationRequestId, setClarificationRequestId] = useState<
    string | null
  >(null);
  const [clarificationText, setClarificationText] = useState("");

  const [payRequestId, setPayRequestId] = useState<string | null>(null);
  const [payAmount, setPayAmount] = useState("");
  const [payDate, setPayDate] = useState("");
  const [payMethod, setPayMethod] = useState("BANK_TRANSFER");
  const [payRef, setPayRef] = useState("");
  const [payProofFiles, setPayProofFiles] = useState<File[]>([]);

  const [resolveQueryId, setResolveQueryId] = useState<string | null>(null);
  const [resolutionText, setResolutionText] = useState("");

  const applyFilters = () => {
    const params = new URLSearchParams();
    if (status) params.set("status", status);
    if (search) params.set("search", search);
    if (isUrgent === "true") params.set("isUrgent", "true");
    if (isUrgent === "false") params.set("isUrgent", "false");
    const query = params.toString();
    router.push(query ? `${basePath}?${query}` : basePath);
  };

  const pendingCount = initialExpenses.filter((req) =>
    ["UNDER_REVIEW", "ACCOUNTS_REVIEW", "CLARIFICATION_REQUIRED"].includes(
      req.status,
    ),
  ).length;
  const approvedCount = initialExpenses.filter((req) =>
    ["APPROVED", "READY_FOR_DISBURSEMENT"].includes(req.status),
  ).length;
  const processedCount = initialExpenses.filter((req) =>
    ["PAID", "RECEIPT_ACKNOWLEDGED"].includes(req.status),
  ).length;

  const resetFilters = () => {
    setStatus("");
    setSearch("");
    setIsUrgent("");
    router.push(basePath);
  };

  const handleReviewDecision = async (
    requestId: string,
    decision: "CLARIFICATION_REQUIRED" | "APPROVED" | "REJECTED",
    remarks?: string,
  ) => {
    if (
      (decision === "CLARIFICATION_REQUIRED" || decision === "REJECTED") &&
      !remarks?.trim()
    ) {
      toast.error(
        "Review remarks are required for rejections or clarification requests.",
      );
      return;
    }

    setLoading(`review-${requestId}`);
    try {
      const res = await actions.reviewExpenseRequestAction(
        requestId,
        decision,
        remarks,
      );

      if (res.ok) {
        toast.success("Expense review decision recorded.");
        setReviewRequestId(null);
        setReviewStatus("");
        setReviewRemarks("");
        router.refresh();
      } else {
        toast.error(res.error || "Action failed.");
      }
    } catch (err: any) {
      toast.error(err.message || "An unexpected error occurred.");
    } finally {
      setLoading(null);
    }
  };

  const selectedDirectJob = jobOptions.find(
    (job) =>
      job.jobNumber.toLowerCase() === directJobQuery.trim().toLowerCase(),
  );
  const fuelTotalKm = fuelRows.reduce(
    (total, row) => total + getFuelRowDistanceKm(row),
    0,
  );
  const fuelTotalAmount = fuelRows.reduce(
    (total, row) => total + getFuelRowAmount(row),
    0,
  );

  const updateFuelRow = (rowId: string, patch: Partial<FuelExpenseRow>) => {
    setFuelRows((current) =>
      current.map((row) => (row.id === rowId ? { ...row, ...patch } : row)),
    );
  };

  const captureRouteDistance = async (
    rowId: string,
    overrides: Partial<
      Pick<FuelExpenseRow, "fromAddress" | "toAddress" | "stopAddresses">
    > = {},
  ) => {
    const row = fuelRows.find((item) => item.id === rowId);
    if (!row) return;
    const routeRow = { ...row, ...overrides };
    const origin = routeRow.fromAddress.trim();
    const destination = routeRow.toAddress.trim();
    const waypoints = routeRow.stopAddresses
      .map((stop) => stop.trim())
      .filter(Boolean);
    if (!origin || !destination) return;

    setRouteLoadingRowId(rowId);
    updateFuelRow(rowId, {
      routeDistanceStatus: "Capturing route distance with free OSRM routing...",
    });
    try {
      const routeLocations = await Promise.all(
        [origin, ...waypoints, destination].map((address) =>
          geocodeAddress(address),
        ),
      );
      const coordinatePath = routeLocations
        .map((location) => `${location.lon},${location.lat}`)
        .join(";");
      const routeResponse = await fetch(
        `${OSRM_ROUTE_URL}/${coordinatePath}?overview=full&geometries=geojson&steps=false`,
      );
      if (!routeResponse.ok)
        throw new Error(
          "OpenStreetMap routing could not calculate this route.",
        );
      const routeResult = await routeResponse.json();
      const route = routeResult?.routes?.[0];
      if (!route?.distance || !Array.isArray(route.geometry?.coordinates)) {
        throw new Error("OpenStreetMap routing returned no drivable route.");
      }
      const meters = Number(route.distance);
      const distanceKm = Math.round((meters / 1000) * 10) / 10;
      const routeCoordinates = route.geometry.coordinates
        .map(([lon, lat]: [number, number]) => ({
          lat: Number(lat),
          lon: Number(lon),
        }))
        .filter(
          (point: GeoPoint) =>
            Number.isFinite(point.lat) && Number.isFinite(point.lon),
        );
      const mapSnapshotFile = createRouteSnapshotFile(
        { ...routeRow, routeCoordinates, routeDistanceKm: distanceKm },
        `fuel-route-${new Date().toISOString().slice(0, 10)}-${rowId}.svg`,
      );

      updateFuelRow(rowId, {
        mode: "ROUTE",
        fromAddress: origin,
        toAddress: destination,
        stopAddresses: waypoints,
        routeDistanceKm: distanceKm,
        routeCoordinates,
        mapSnapshotFile,
        routeDistanceStatus: `Free OSRM routing captured ${distanceKm.toLocaleString("en-IN")} one-way KM${mapSnapshotFile ? " and attached the route snapshot" : ""}.`,
      });
    } catch (error: any) {
      updateFuelRow(rowId, {
        routeDistanceKm: null,
        routeCoordinates: [],
        mapSnapshotFile: null,
        routeDistanceStatus:
          error?.message || "Free routing could not calculate this route.",
      });
    } finally {
      setRouteLoadingRowId(null);
    }
  };

  const renderRoutePlanner = (row: FuelExpenseRow) => (
    <div className="space-y-4">
      <div className={`space-y-3 p-3 ${cardClass}`}>
        <div className="flex items-center justify-between gap-3">
          <div>
            <FieldLabel>Route Details</FieldLabel>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Add start, optional stops, and destination before capturing KM.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              updateFuelRow(row.id, {
                stopAddresses: [...row.stopAddresses, ""],
              })
            }
          >
            <Plus size={14} /> Add Stop
          </Button>
        </div>
        <LocationSearchInput
          id={`fuel-from-address-${row.id}`}
          label="From Address *"
          value={row.fromAddress}
          placeholder="Search starting location"
          required
          onValueChange={(value) =>
            updateFuelRow(row.id, {
              fromAddress: value,
              routeDistanceKm: null,
              routeCoordinates: [],
              mapSnapshotFile: null,
              routeDistanceStatus: "Capture KM after entering route details.",
            })
          }
          onPlaceSelected={(suggestion) =>
            updateFuelRow(row.id, { fromAddress: suggestion.displayName })
          }
        />
        {row.stopAddresses.map((stopAddress, stopIndex) => (
          <div
            key={`${row.id}-stop-${stopIndex}`}
            className="grid gap-2 md:grid-cols-[minmax(0,1fr)_auto] md:items-end"
          >
            <LocationSearchInput
              id={`fuel-stop-address-${row.id}-${stopIndex}`}
              label={`Stop ${stopIndex + 1}`}
              value={stopAddress}
              placeholder="Search stop location"
              onValueChange={(value) =>
                updateFuelRow(row.id, {
                  stopAddresses: row.stopAddresses.map((item, index) =>
                    index === stopIndex ? value : item,
                  ),
                  routeDistanceKm: null,
                  routeCoordinates: [],
                  mapSnapshotFile: null,
                  routeDistanceStatus:
                    "Capture KM after entering route details.",
                })
              }
              onPlaceSelected={(suggestion) =>
                updateFuelRow(row.id, {
                  stopAddresses: row.stopAddresses.map((item, index) =>
                    index === stopIndex ? suggestion.displayName : item,
                  ),
                })
              }
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                updateFuelRow(row.id, {
                  stopAddresses: row.stopAddresses.filter(
                    (__, index) => index !== stopIndex,
                  ),
                  routeDistanceKm: null,
                  routeCoordinates: [],
                  mapSnapshotFile: null,
                })
              }
            >
              Remove
            </Button>
          </div>
        ))}
        <LocationSearchInput
          id={`fuel-to-address-${row.id}`}
          label="To Address *"
          value={row.toAddress}
          placeholder="Search destination"
          required
          onValueChange={(value) =>
            updateFuelRow(row.id, {
              toAddress: value,
              routeDistanceKm: null,
              routeCoordinates: [],
              mapSnapshotFile: null,
              routeDistanceStatus: "Capture KM after entering route details.",
            })
          }
          onPlaceSelected={(suggestion) =>
            updateFuelRow(row.id, { toAddress: suggestion.displayName })
          }
        />
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 p-3">
          <FieldLabel>Captured Distance</FieldLabel>
          <p className="text-sm text-slate-800 dark:text-slate-100">
            {row.routeDistanceKm
              ? `${row.routeDistanceKm.toLocaleString("en-IN")} one-way KM`
              : "Not captured"}
          </p>
          {row.routeDistanceStatus ? (
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {row.routeDistanceStatus}
            </p>
          ) : null}
        </div>
        <div className={`p-3 ${cardClass}`}>
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div>
              <FieldLabel>Free Automatic KM</FieldLabel>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Uses OpenStreetMap address search and free OSRM driving
                distance. It does not require a billing account.
              </p>
            </div>
            <Button
              type="button"
              onClick={() => void captureRouteDistance(row.id)}
              disabled={
                routeLoadingRowId === row.id ||
                !row.fromAddress.trim() ||
                !row.toAddress.trim()
              }
            >
              {routeLoadingRowId === row.id ? "Capturing..." : "Capture KM"}
            </Button>
          </div>
        </div>
        <div className={`p-3 ${cardClass}`}>
          <FieldLabel>Google Maps Manual Capture</FieldLabel>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Opens Google Maps without using paid APIs. Enter the one-way KM
            shown by Google Maps here.
          </p>
          <div className="mt-3 grid gap-3 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
            <div className="space-y-1">
              <label className="block">
                <FieldLabel>One-way KM from Google Maps</FieldLabel>
              </label>
              <input
                type="number"
                min="0"
                step="0.1"
                value={row.routeDistanceKm ?? ""}
                onChange={(event) => {
                  const manualKm = Number(event.target.value);
                  updateFuelRow(row.id, {
                    mode: "ROUTE",
                    routeDistanceKm:
                      Number.isFinite(manualKm) && manualKm > 0
                        ? manualKm
                        : null,
                    routeDistanceStatus:
                      Number.isFinite(manualKm) && manualKm > 0
                        ? `Manually captured ${manualKm.toLocaleString("en-IN")} one-way KM from Google Maps.`
                        : "Enter the one-way KM shown in Google Maps.",
                    routeCoordinates: [],
                    mapSnapshotFile: null,
                  });
                }}
                placeholder="e.g. 12.4"
                className={`${inputClass} font-mono`}
              />
            </div>
            <Button
              type="button"
              variant="outline"
              disabled={!buildGoogleMapsDirectionsUrl(row)}
              onClick={() => {
                const url = buildGoogleMapsDirectionsUrl(row);
                if (url) window.open(url, "_blank", "noopener,noreferrer");
              }}
            >
              Open Google Maps
            </Button>
          </div>
          <div className="mt-3">
            <FileUploadField
              id={`google-maps-screenshot-${row.id}`}
              label="Google Maps Screenshot"
              accept="image/*,application/pdf"
              compact
              triggerText="Attach Google Maps screenshot or PDF"
              helperText="Optional. Add the screenshot after checking the route in Google Maps."
              selectedFile={
                row.mapSnapshotFile
                  ? {
                      file: row.mapSnapshotFile,
                      name: row.mapSnapshotFile.name,
                      sizeBytes: row.mapSnapshotFile.size,
                    }
                  : null
              }
              onInputChange={(event) => {
                const file = event.currentTarget.files?.[0] ?? null;
                updateFuelRow(row.id, {
                  mapSnapshotFile: file,
                  routeDistanceStatus: file
                    ? `${row.routeDistanceStatus || "Manual route captured."} Google Maps screenshot attached.`
                    : row.routeDistanceStatus,
                });
              }}
              onClear={() => updateFuelRow(row.id, { mapSnapshotFile: null })}
            />
          </div>
        </div>
        {row.mapSnapshotFile ? (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 p-3">
            <FieldLabel>Route Evidence</FieldLabel>
            <p className="mt-1 text-xs text-slate-800 dark:text-slate-100">
              {row.mapSnapshotFile.type === "image/svg+xml"
                ? "Generated route snapshot"
                : "Uploaded route evidence"}
              : <span className="font-medium">{row.mapSnapshotFile.name}</span>
            </p>
          </div>
        ) : null}
      </div>
    </div>
  );

  const resetDirectExpenseForm = () => {
    setDirectScope("JOB");
    setDirectJobQuery("");
    setDirectOtherPurpose("");
    setDirectApprovalRoute("MANAGER_THEN_ACCOUNTS");
    setDirectUrgent(false);
    setDirectUrgencyReason("");
    setDirectCategory("Miscellaneous");
    setDirectPurpose("");
    setDirectAmount("");
    setDirectRequiredDate("");
    setDirectUpiNumber("");
    setDirectUpiId("");
    setDirectLineReceiptFiles([]);
    setRaiseView("GENERAL");
    setFuelRows([createFuelExpenseRow()]);
  };

  const handleCreateDirectExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (directScope === "JOB" && !selectedDirectJob) {
      toast.error(
        "Choose a valid job number from the suggestions or select Other.",
      );
      return;
    }
    if (directScope === "OTHER" && !directOtherPurpose.trim()) {
      toast.error("Enter the purpose for the non-job expense.");
      return;
    }
    if (raiseView === "GENERAL") {
      if (!directPurpose.trim() || Number(directAmount) <= 0) {
        toast.error("Enter a valid purpose and amount.");
        return;
      }
    } else {
      const invalidFuelRow = fuelRows.find((row) => {
        const distanceKm = getFuelRowDistanceKm(row);
        return !row.purpose.trim() || distanceKm <= 0 || !row.requiredDate;
      });
      if (invalidFuelRow) {
        toast.error(
          "Enter purpose, date, and valid distance for every fuel expense.",
        );
        return;
      }
    }
    if (directUrgent && !directUrgencyReason.trim()) {
      toast.error("Enter the urgency reason.");
      return;
    }

    setLoading("direct-expense-request");
    try {
      const formData = new FormData();
      if (directScope === "JOB" && selectedDirectJob)
        formData.set("jobId", selectedDirectJob.id);
      formData.set("expenseScope", directScope);
      formData.set(
        "directPurpose",
        directScope === "OTHER" ? directOtherPurpose : "",
      );
      formData.set("approvalRoute", directApprovalRoute);
      formData.set("isUrgent", directUrgent ? "true" : "false");
      formData.set("urgencyReason", directUrgent ? directUrgencyReason : "");
      formData.set("upiNumber", directUpiNumber);
      formData.set("upiId", directUpiId);
      if (raiseView === "FUEL") {
        formData.set(
          "linesJson",
          JSON.stringify(
            fuelRows.map((row, index) => {
              const distanceKm = getFuelRowDistanceKm(row);
              const stopsLabel = row.stopAddresses
                .map((stop) => stop.trim())
                .filter(Boolean)
                .join(" via ");
              const routeLabel =
                row.mode === "ROUTE"
                  ? `${row.fromAddress.trim()}${stopsLabel ? ` via ${stopsLabel}` : ""} to ${row.toAddress.trim()}${row.roundTrip ? " and return" : ""}`
                  : `${distanceKm.toLocaleString("en-IN")} KM${row.roundTrip ? " round trip" : ""}`;
              return {
                category: "Fuel Expense",
                purpose: `${row.purpose.trim()} - ${routeLabel}`,
                amount: getFuelRowAmount(row),
                requiredDate: row.requiredDate,
                remarks: `Fuel policy rate INR ${FUEL_POLICY_RATE_PER_KM}/KM. Distance ${distanceKm.toLocaleString("en-IN")} KM. ${row.mode === "ROUTE" ? `Route distance captured using OpenStreetMap routing.${row.mapSnapshotFile ? " Route snapshot attached." : ""} ` : ""}Entry ${index + 1}.`,
              };
            }),
          ),
        );
      } else {
        formData.set("category", directCategory || "Miscellaneous");
        formData.set("purpose", directPurpose);
        formData.set("amount", directAmount);
        formData.set("requiredDate", directRequiredDate);
      }
      if (raiseView === "FUEL") {
        fuelRows.forEach((row, rowIndex) => {
          if (row.mapSnapshotFile)
            formData.append(
              `receiptAttachment:${rowIndex}`,
              row.mapSnapshotFile,
            );
          row.receiptFiles.forEach((file) =>
            formData.append(`receiptAttachment:${rowIndex}`, file),
          );
        });
      } else {
        directLineReceiptFiles.forEach((file) =>
          formData.append("receiptAttachment:0", file),
        );
      }
      const res =
        await actions.createDirectExpenseRequestWithAttachmentAction(formData);

      if (res.ok) {
        toast.success(
          directApprovalRoute === "DIRECT_ACCOUNTS"
            ? "Expense request sent to Accounts."
            : "Expense request sent for manager review.",
        );
        setShowDirectRequestForm(false);
        resetDirectExpenseForm();
        router.refresh();
      } else {
        toast.error(res.error || "Failed to submit expense request.");
      }
    } catch (err: any) {
      toast.error(err.message || "An unexpected error occurred.");
    } finally {
      setLoading(null);
    }
  };

  const handleSubmitClarification = async () => {
    if (!clarificationRequestId || !clarificationText.trim()) {
      toast.error("Enter clarification details before submitting.");
      return;
    }
    setLoading(`clarify-${clarificationRequestId}`);
    try {
      const res = await actions.submitExpenseClarificationAction(
        clarificationRequestId,
        clarificationText,
      );
      if (res.ok) {
        toast.success("Clarification submitted for review.");
        setClarificationRequestId(null);
        setClarificationText("");
        router.refresh();
      } else {
        toast.error(res.error || "Failed to submit clarification.");
      }
    } catch (err: any) {
      toast.error(err.message || "An unexpected error occurred.");
    } finally {
      setLoading(null);
    }
  };

  const handleReadyForDisbursement = async (requestId: string) => {
    setLoading(`ready-${requestId}`);
    try {
      const res =
        await actions.markExpenseReadyForDisbursementAction(requestId);
      if (res.ok) {
        toast.success("Expense marked ready for disbursement.");
        router.refresh();
      } else {
        toast.error(res.error || "Failed to mark ready for disbursement.");
      }
    } catch (err: any) {
      toast.error(err.message || "An unexpected error occurred.");
    } finally {
      setLoading(null);
    }
  };

  const handleAccountsApprove = async (requestId: string) => {
    setLoading(`accounts-approve-${requestId}`);
    try {
      const res = await actions.approveAccountsExpenseRequestAction(requestId);
      if (res.ok) {
        toast.success("Accounts approved the expense.");
        router.refresh();
      } else {
        toast.error(res.error || "Failed to approve expense.");
      }
    } catch (err: any) {
      toast.error(err.message || "An unexpected error occurred.");
    } finally {
      setLoading(null);
    }
  };

  const handleRouteToManager = async (requestId: string) => {
    setLoading(`route-manager-${requestId}`);
    try {
      const res = await actions.routeExpenseRequestToManagerAction(requestId);
      if (res.ok) {
        toast.success("Expense routed to manager approval.");
        router.refresh();
      } else {
        toast.error(res.error || "Failed to route expense.");
      }
    } catch (err: any) {
      toast.error(err.message || "An unexpected error occurred.");
    } finally {
      setLoading(null);
    }
  };

  const handlePostPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !payRequestId ||
      !payAmount ||
      !payDate ||
      !payRef ||
      payProofFiles.length === 0
    ) {
      toast.error("All payout fields and payment proof are mandatory.");
      return;
    }

    setLoading(`pay-${payRequestId}`);
    try {
      const formData = new FormData();
      formData.set("amountPaid", payAmount);
      formData.set("paymentDate", payDate);
      formData.set("paymentMethod", payMethod);
      formData.set("transactionReference", payRef);
      payProofFiles.forEach((proofFile) =>
        formData.append("paymentProof", proofFile),
      );
      const res = await actions.postExpensePaymentAction(
        payRequestId,
        formData,
      );

      if (res.ok) {
        toast.success("Disbursement payout registered successfully.");
        setPayRequestId(null);
        setPayAmount("");
        setPayDate("");
        setPayRef("");
        setPayProofFiles([]);
        router.refresh();
      } else {
        toast.error(res.error || "Disbursement post failed.");
      }
    } catch (err: any) {
      toast.error(err.message || "An unexpected error occurred.");
    } finally {
      setLoading(null);
    }
  };

  const handleResolveQuery = async () => {
    if (!resolutionText.trim() || !resolveQueryId) {
      toast.error("Resolution note text is required.");
      return;
    }

    setLoading(`resolve-${resolveQueryId}`);
    try {
      const res = await actions.resolvePaymentQueryAction(
        resolveQueryId,
        resolutionText,
      );
      if (res.ok) {
        toast.success("Query resolved successfully.");
        setResolveQueryId(null);
        setResolutionText("");
        router.refresh();
      } else {
        toast.error(res.error || "Failed to resolve query.");
      }
    } catch (err: any) {
      toast.error(err.message || "An unexpected error occurred.");
    } finally {
      setLoading(null);
    }
  };

  const activeRoutePlannerRow =
    fuelRows.find((row) => row.id === routePlannerRowId) ?? null;

  return (
    <>
      <div className="space-y-8">
        <div className="grid gap-3 md:grid-cols-4">
          <div className={`p-4 ${cardClass}`}>
            <FieldLabel>Visible Records</FieldLabel>
            <p className="mt-2 font-mono text-xl text-slate-800 dark:text-slate-100">
              {initialExpenses.length}
            </p>
          </div>
          <div className={`p-4 ${cardClass}`}>
            <FieldLabel>Pending Review</FieldLabel>
            <p className="mt-2 font-mono text-xl text-slate-800 dark:text-slate-100">
              {pendingCount}
            </p>
          </div>
          <div className={`p-4 ${cardClass}`}>
            <FieldLabel>Approved</FieldLabel>
            <p className="mt-2 font-mono text-xl text-slate-800 dark:text-slate-100">
              {approvedCount}
            </p>
          </div>
          <div className={`p-4 ${cardClass}`}>
            <FieldLabel>Processed</FieldLabel>
            <p className="mt-2 font-mono text-xl text-slate-800 dark:text-slate-100">
              {processedCount}
            </p>
          </div>
        </div>

        {canCreateExpenses && showDirectRequestForm ? (
          <section className={`overflow-hidden ${cardClass}`}>
            <div className="flex items-center justify-between gap-3 p-5">
              <div className="grid min-w-0 grid-cols-[4px_minmax(0,1fr)] items-center gap-3">
                <span
                  className="h-8 w-1 rounded-sm bg-(--frappe-primary)"
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100">
                    Raise Expense Request
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Submit against a CHA job or choose Other for office
                    expenses.
                  </p>
                </div>
              </div>
            </div>

            <form
              onSubmit={handleCreateDirectExpense}
              className="border-t border-slate-200 dark:border-slate-800 p-5"
            >
              <div className="grid gap-5 xl:grid-cols-[minmax(0,1.1fr)_minmax(320px,0.9fr)]">
                <div className="space-y-4">
                  <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1">
                    <Button
                      type="button"
                      variant={raiseView === "GENERAL" ? undefined : "outline"}
                      size="sm"
                      onClick={() => setRaiseView("GENERAL")}
                    >
                      General Expense
                    </Button>
                    <Button
                      type="button"
                      variant={raiseView === "FUEL" ? undefined : "outline"}
                      size="sm"
                      onClick={() => setRaiseView("FUEL")}
                    >
                      Fuel Expenses
                    </Button>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant={directScope === "JOB" ? undefined : "outline"}
                      size="sm"
                      onClick={() => setDirectScope("JOB")}
                    >
                      Job Expense
                    </Button>
                    <Button
                      type="button"
                      variant={directScope === "OTHER" ? undefined : "outline"}
                      size="sm"
                      onClick={() => setDirectScope("OTHER")}
                    >
                      Other
                    </Button>
                  </div>

                  {directScope === "JOB" ? (
                    <div className="space-y-1">
                      <label className="block">
                        <FieldLabel>Job Number *</FieldLabel>
                      </label>
                      <input
                        list="expense-job-suggestions"
                        value={directJobQuery}
                        onChange={(e) => setDirectJobQuery(e.target.value)}
                        placeholder="Type job number..."
                        className={inputClass}
                        required
                      />
                      <datalist id="expense-job-suggestions">
                        {jobOptions.map((job) => (
                          <option key={job.id} value={job.jobNumber}>
                            {job.customer?.name
                              ? `${job.customer.name} - ${job.title}`
                              : job.title}
                          </option>
                        ))}
                      </datalist>
                      {directJobQuery && !selectedDirectJob ? (
                        <p className="text-xs text-amber-600 dark:text-amber-400">
                          Select an existing job number from the suggestions.
                        </p>
                      ) : null}
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <label className="block">
                        <FieldLabel>Other Expense Purpose *</FieldLabel>
                      </label>
                      <input
                        value={directOtherPurpose}
                        onChange={(e) => setDirectOtherPurpose(e.target.value)}
                        placeholder="e.g. Office stationery, pantry supplies, local conveyance"
                        className={inputClass}
                        required
                      />
                    </div>
                  )}

                  {raiseView === "GENERAL" ? (
                    <div className="grid gap-3 md:grid-cols-2">
                      <div className="space-y-1">
                        <label className="block">
                          <FieldLabel>Category *</FieldLabel>
                        </label>
                        <input
                          value={directCategory}
                          onChange={(e) => setDirectCategory(e.target.value)}
                          placeholder="Miscellaneous"
                          className={inputClass}
                          required
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="block">
                          <FieldLabel>Purpose *</FieldLabel>
                        </label>
                        <input
                          value={directPurpose}
                          onChange={(e) => setDirectPurpose(e.target.value)}
                          placeholder="Reason for payment"
                          className={inputClass}
                          required
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="block">
                          <FieldLabel>Amount (INR) *</FieldLabel>
                        </label>
                        <input
                          type="number"
                          min="1"
                          value={directAmount}
                          onChange={(e) => setDirectAmount(e.target.value)}
                          placeholder="Amount"
                          className={`${inputClass} font-mono`}
                          required
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="block">
                          <FieldLabel>Required Date</FieldLabel>
                        </label>
                        <DateInput
                          value={directRequiredDate}
                          onChange={(e) =>
                            setDirectRequiredDate(e.target.value)
                          }
                          className="w-full"
                        />
                      </div>
                      <div className="md:col-span-2">
                        <FileUploadField
                          id="direct-expense-line-receipts"
                          label="Line Receipt Attachments"
                          accept="image/*,application/pdf"
                          multiple
                          compact
                          triggerText="Drag and drop receipts, or choose files"
                          helperText="Optional. Add one or more receipts for this expense line."
                          selectedFiles={directLineReceiptFiles.map((file) => ({
                            file,
                            name: file.name,
                            sizeBytes: file.size,
                          }))}
                          onInputChange={(event) =>
                            setDirectLineReceiptFiles(
                              Array.from(event.currentTarget.files || []),
                            )
                          }
                          onClear={() => setDirectLineReceiptFiles([])}
                          onRemoveSelectedFile={(_, fileIndex) =>
                            setDirectLineReceiptFiles((current) =>
                              current.filter(
                                (__, index) => index !== fileIndex,
                              ),
                            )
                          }
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 p-3">
                        <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                          <div>
                            <FieldLabel>Fuel Policy</FieldLabel>
                            <p className="text-sm text-slate-800 dark:text-slate-100">
                              INR {FUEL_POLICY_RATE_PER_KM.toFixed(2)} per KM
                            </p>
                            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                              Free KM capture uses OSRM routing. Google Maps
                              remains available as a manual evidence fallback.
                            </p>
                          </div>
                          <div className="flex gap-4 text-xs text-slate-500 dark:text-slate-400">
                            <span className="font-mono">
                              {fuelTotalKm.toLocaleString("en-IN")} KM
                            </span>
                            <span className="font-mono">
                              INR {fuelTotalAmount.toLocaleString("en-IN")}
                            </span>
                          </div>
                        </div>
                      </div>

                      {fuelRows.map((row, index) => {
                        const distanceKm = getFuelRowDistanceKm(row);
                        const amount = getFuelRowAmount(row);
                        return (
                          <div key={row.id} className={`p-4 ${cardClass}`}>
                            <div className="mb-3 flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                              <div>
                                <FieldLabel>Fuel Expense {index + 1}</FieldLabel>
                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                  Distance {distanceKm.toLocaleString("en-IN")}{" "}
                                  KM • Amount INR{" "}
                                  {amount.toLocaleString("en-IN")}
                                </p>
                              </div>
                              <div className="flex flex-wrap gap-2">
                                <Button
                                  type="button"
                                  variant={row.mode === "KM" ? undefined : "outline"}
                                  size="sm"
                                  onClick={() =>
                                    updateFuelRow(row.id, { mode: "KM" })
                                  }
                                >
                                  Enter KM
                                </Button>
                                <Button
                                  type="button"
                                  variant={row.mode === "ROUTE" ? undefined : "outline"}
                                  size="sm"
                                  onClick={() =>
                                    updateFuelRow(row.id, { mode: "ROUTE" })
                                  }
                                >
                                  From / To
                                </Button>
                                {fuelRows.length > 1 ? (
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() =>
                                      setFuelRows((current) =>
                                        current.filter(
                                          (item) => item.id !== row.id,
                                        ),
                                      )
                                    }
                                  >
                                    Remove
                                  </Button>
                                ) : null}
                              </div>
                            </div>

                            <div className="grid gap-3 md:grid-cols-2">
                              <div className="space-y-1">
                                <label className="block">
                                  <FieldLabel>Purpose *</FieldLabel>
                                </label>
                                <input
                                  value={row.purpose}
                                  onChange={(e) =>
                                    updateFuelRow(row.id, {
                                      purpose: e.target.value,
                                    })
                                  }
                                  placeholder="Client visit, customs run, document pickup..."
                                  className={inputClass}
                                  required
                                />
                              </div>
                              <div className="space-y-1">
                                <label className="block">
                                  <FieldLabel>Travel Date *</FieldLabel>
                                </label>
                                <DateInput
                                  required
                                  value={row.requiredDate}
                                  onChange={(e) =>
                                    updateFuelRow(row.id, {
                                      requiredDate: e.target.value,
                                    })
                                  }
                                  className="w-full"
                                />
                              </div>
                              {row.mode === "KM" ? (
                                <div className="space-y-1">
                                  <label className="block">
                                    <FieldLabel>KM Travelled *</FieldLabel>
                                  </label>
                                  <input
                                    type="number"
                                    min="0"
                                    step="0.1"
                                    value={row.km}
                                    onChange={(e) =>
                                      updateFuelRow(row.id, {
                                        km: e.target.value,
                                      })
                                    }
                                    placeholder="Enter distance"
                                    className={`${inputClass} font-mono`}
                                    required
                                  />
                                </div>
                              ) : (
                                <div className={`md:col-span-2 p-3 ${cardClass}`}>
                                  <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                                    <div className="min-w-0 space-y-1">
                                      <FieldLabel>Route Planner</FieldLabel>
                                      <p className="truncate text-sm text-slate-800 dark:text-slate-100">
                                        {[
                                          row.fromAddress.trim() ||
                                            "From address not set",
                                          ...(row.stopAddresses.filter((stop) =>
                                            stop.trim(),
                                          ).length
                                            ? [
                                                `${row.stopAddresses.filter((stop) => stop.trim()).length} stop(s)`,
                                              ]
                                            : []),
                                          row.toAddress.trim() ||
                                            "To address not set",
                                        ].join(" -> ")}
                                      </p>
                                      <p className="text-xs text-slate-500 dark:text-slate-400">
                                        {row.routeDistanceKm
                                          ? `${row.routeDistanceKm.toLocaleString("en-IN")} one-way KM captured`
                                          : "Open the planner to enter route, stops, capture KM, and attach map snapshot."}
                                      </p>
                                      {row.mapSnapshotFile ? (
                                        <p className="text-xs font-bold uppercase tracking-wide text-(--frappe-primary)">
                                          Map snapshot ready
                                        </p>
                                      ) : null}
                                    </div>
                                    <Button
                                      type="button"
                                      onClick={() =>
                                        setRoutePlannerRowId(row.id)
                                      }
                                    >
                                      Open Route Planner
                                    </Button>
                                  </div>
                                </div>
                              )}
                              <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3">
                                <input
                                  type="checkbox"
                                  checked={row.roundTrip}
                                  onChange={(e) =>
                                    updateFuelRow(row.id, {
                                      roundTrip: e.target.checked,
                                    })
                                  }
                                  className="size-4 rounded border-slate-300 dark:border-slate-600 accent-(--frappe-primary)"
                                />
                                <span>
                                  <span className="block text-sm font-medium text-slate-800 dark:text-slate-100">
                                    Round trip
                                  </span>
                                  <span className="text-xs text-slate-500 dark:text-slate-400">
                                    Doubles the captured one-way KM.
                                  </span>
                                </span>
                              </label>
                              <div className="md:col-span-2">
                                <FileUploadField
                                  id={`fuel-expense-line-receipts-${row.id}`}
                                  label="Line Receipt Attachments"
                                  accept="image/*,application/pdf"
                                  multiple
                                  compact
                                  triggerText="Drag and drop fuel receipts, or choose files"
                                  helperText="Optional. Add one or more receipts for this fuel line."
                                  selectedFiles={row.receiptFiles.map(
                                    (file) => ({
                                      file,
                                      name: file.name,
                                      sizeBytes: file.size,
                                    }),
                                  )}
                                  onInputChange={(event) =>
                                    updateFuelRow(row.id, {
                                      receiptFiles: Array.from(
                                        event.currentTarget.files || [],
                                      ),
                                    })
                                  }
                                  onClear={() =>
                                    updateFuelRow(row.id, { receiptFiles: [] })
                                  }
                                  onRemoveSelectedFile={(_, fileIndex) =>
                                    updateFuelRow(row.id, {
                                      receiptFiles: row.receiptFiles.filter(
                                        (__, index) => index !== fileIndex,
                                      ),
                                    })
                                  }
                                />
                              </div>
                            </div>
                          </div>
                        );
                      })}

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          setFuelRows((current) => [
                            ...current,
                            createFuelExpenseRow(),
                          ])
                        }
                      >
                        <Plus size={14} /> Add Fuel Expense
                      </Button>
                    </div>
                  )}

                  <div className="grid gap-3 md:grid-cols-2">
                    <div className="space-y-1">
                      <label className="block">
                        <FieldLabel>UPI Number</FieldLabel>
                      </label>
                      <input
                        value={directUpiNumber}
                        onChange={(e) => setDirectUpiNumber(e.target.value)}
                        placeholder="Payee mobile number"
                        className={`${inputClass} font-mono`}
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block">
                        <FieldLabel>UPI ID</FieldLabel>
                      </label>
                      <input
                        value={directUpiId}
                        onChange={(e) => setDirectUpiId(e.target.value)}
                        placeholder="name@bank"
                        className={inputClass}
                      />
                    </div>
                  </div>
                </div>

                <aside className="space-y-4 xl:border-l xl:border-slate-200 xl:dark:border-slate-800 xl:pl-5">
                  <div className="space-y-2">
                    <FieldLabel>Approval Route</FieldLabel>
                    <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3">
                      <input
                        type="radio"
                        name="directApprovalRoute"
                        value="MANAGER_THEN_ACCOUNTS"
                        checked={
                          directApprovalRoute === "MANAGER_THEN_ACCOUNTS"
                        }
                        onChange={() =>
                          setDirectApprovalRoute("MANAGER_THEN_ACCOUNTS")
                        }
                        className="mt-1 accent-(--frappe-primary)"
                      />
                      <span>
                        <span className="block text-sm font-medium text-slate-800 dark:text-slate-100">
                          Via manager, then Accounts
                        </span>
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          Manager approves first; Accounts handles disbursement.
                        </span>
                      </span>
                    </label>
                    <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3">
                      <input
                        type="radio"
                        name="directApprovalRoute"
                        value="DIRECT_ACCOUNTS"
                        checked={directApprovalRoute === "DIRECT_ACCOUNTS"}
                        onChange={() =>
                          setDirectApprovalRoute("DIRECT_ACCOUNTS")
                        }
                        className="mt-1 accent-(--frappe-primary)"
                      />
                      <span>
                        <span className="block text-sm font-medium text-slate-800 dark:text-slate-100">
                          Direct to Accounts
                        </span>
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          Accounts can approve or send it to the manager.
                        </span>
                      </span>
                    </label>
                  </div>

                  <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3">
                    <input
                      type="checkbox"
                      checked={directUrgent}
                      onChange={(e) => setDirectUrgent(e.target.checked)}
                      className="mt-1 size-4 rounded border-slate-300 dark:border-slate-600 accent-(--frappe-primary)"
                    />
                    <span>
                      <span className="block text-sm font-medium text-slate-800 dark:text-slate-100">
                        Mark urgent
                      </span>
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        Flags priority without bypassing approval.
                      </span>
                    </span>
                  </label>

                  {directUrgent ? (
                    <div className="space-y-1">
                      <label className="block">
                        <FieldLabel className="text-amber-600 dark:text-amber-400">
                          Urgency Reason *
                        </FieldLabel>
                      </label>
                      <input
                        value={directUrgencyReason}
                        onChange={(e) => setDirectUrgencyReason(e.target.value)}
                        placeholder="Why is this urgent?"
                        className={inputClass}
                        required
                      />
                    </div>
                  ) : null}

                  <div className="flex justify-end gap-2 pt-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setShowDirectRequestForm(false)}
                    >
                      Cancel
                    </Button>
                    <Button type="submit" disabled={loading !== null}>
                      Submit Request
                    </Button>
                  </div>
                </aside>
              </div>
            </form>
          </section>
        ) : null}

        {/* Expenses queue */}
        <div className={`w-full overflow-hidden ${cardClass}`}>
          <div className="flex flex-col gap-3 p-5 md:flex-row md:items-center md:justify-between">
            <div className="flex min-w-0 items-center gap-3">
              <span
                className="h-8 w-1 rounded-sm bg-(--frappe-primary)"
                aria-hidden="true"
              />
              <div className="min-w-0">
                <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100">
                  Expenses Queue
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {initialExpenses.length} records visible
                </p>
              </div>
            </div>

            <div className="flex min-w-0 flex-1 items-center gap-2 md:max-w-3xl">
              <div className="relative min-w-0 flex-1">
                <Search
                  size={16}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="text"
                  placeholder="Search job #, customer, requester..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") applyFilters();
                  }}
                  className={`${inputClass} h-10 pl-3`}
                />
              </div>

              <div className="relative">
                <button
                  type="button"
                  aria-label="Open queue filters"
                  title="Queue filters"
                  onClick={() => setShowQueueFilters((value) => !value)}
                  className="flex size-10 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-(--frappe-primary) shadow-xs transition-all"
                >
                  <Filter size={17} />
                </button>

                {showQueueFilters ? (
                  <div className="absolute right-0 z-20 mt-2 w-[min(92vw,360px)] space-y-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-lg">
                    <div className="grid gap-3">
                      <NativeSelect
                        value={status}
                        onChange={(e) => setStatus(e.target.value)}
                        className={`${selectClass} h-10`}
                      >
                        <option value="">All Statuses</option>
                        <option value="ACCOUNTS_REVIEW">ACCOUNTS REVIEW</option>
                        <option value="UNDER_REVIEW">UNDER REVIEW</option>
                        <option value="CLARIFICATION_REQUIRED">
                          CLARIFICATION REQUIRED
                        </option>
                        <option value="APPROVED">APPROVED</option>
                        <option value="READY_FOR_DISBURSEMENT">
                          READY FOR DISBURSEMENT
                        </option>
                        <option value="PAID">PAID</option>
                        <option value="RECEIPT_ACKNOWLEDGED">
                          RECEIPT ACKNOWLEDGED
                        </option>
                        <option value="REJECTED">REJECTED</option>
                      </NativeSelect>

                      <NativeSelect
                        value={isUrgent}
                        onChange={(e) => setIsUrgent(e.target.value)}
                        className={`${selectClass} h-10`}
                      >
                        <option value="">All Urgency levels</option>
                        <option value="true">Urgent Escalated Only</option>
                        <option value="false">Standard Priority Only</option>
                      </NativeSelect>
                    </div>

                    <div className="flex justify-end gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={resetFilters}
                        className="text-xs"
                      >
                        Reset
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => {
                          setShowQueueFilters(false);
                          applyFilters();
                        }}
                        className="text-xs"
                      >
                        Apply
                      </Button>
                    </div>
                  </div>
                ) : null}
              </div>

              <Button onClick={applyFilters} className="h-10 px-4 text-xs">
                Apply
              </Button>
              {canCreateExpenses ? (
                <Button
                  type="button"
                  variant={showDirectRequestForm ? "outline" : undefined}
                  onClick={() => setShowDirectRequestForm((value) => !value)}
                  className="h-10 shrink-0 px-4 text-xs"
                >
                  <Plus size={14} /> New Request
                </Button>
              ) : null}
            </div>
          </div>

          {initialExpenses.length === 0 ? (
            <div className={`m-5 p-12 text-center text-slate-500 dark:text-slate-400 ${cardClass}`}>
              <CreditCard size={48} className="mx-auto mb-3 text-slate-300 dark:text-slate-700" />
              <p className="text-sm font-semibold">
                Disbursement queue is currently empty.
              </p>
              <p className="mt-1 text-xs">
                Pending expense requests from operations will appear here.
              </p>
            </div>
          ) : (
            <div className="w-full">
              <div className="hidden w-full grid-cols-[minmax(320px,1.8fr)_44px_minmax(170px,0.8fr)_minmax(130px,0.7fr)_minmax(220px,0.9fr)] items-center bg-slate-50 dark:bg-slate-800/40 px-5 py-4 md:grid">
                <FieldLabel>Request</FieldLabel>
                <span aria-hidden="true" />
                <FieldLabel className="text-center">Status</FieldLabel>
                <FieldLabel className="text-right">Amount</FieldLabel>
                <FieldLabel className="text-right">Actions</FieldLabel>
              </div>

              {initialExpenses.map((req) => {
                const isUrgentReq = req.isUrgent;
                const sum = req.lines.reduce(
                  (tot: number, l: any) => tot + Number(l.amount),
                  0,
                );
                const isExpanded = expandedExpenseId === req.id;
                const isConcernedManager =
                  req.routedManagerId === currentUserId ||
                  req.job?.assignedManagerId === currentUserId ||
                  req.job?.assignments?.some(
                    (assignment: any) =>
                      assignment.userId === currentUserId &&
                      assignment.responsibility === "APPROVAL",
                  );
                const isAssignedAccountsUser = req.job?.assignments?.some(
                  (assignment: any) =>
                    assignment.userId === currentUserId &&
                    assignment.responsibility === "ACCOUNTS",
                );
                const canAccountsReviewThisExpense = Boolean(
                  (canPayExpenses || isAssignedAccountsUser) &&
                  req.status === "ACCOUNTS_REVIEW",
                );
                const canReviewThisExpense = Boolean(
                  (canManageExpenses || isConcernedManager) &&
                  req.status === "UNDER_REVIEW",
                );
                const canClarifyThisExpense =
                  req.requestedById === currentUserId &&
                  req.status === "CLARIFICATION_REQUIRED";
                const canMarkReadyThisExpense = Boolean(
                  (canPayExpenses || isAssignedAccountsUser) &&
                  req.status === "APPROVED",
                );
                const canPayThisExpense = Boolean(
                  (canPayExpenses || isAssignedAccountsUser) &&
                  ["APPROVED", "READY_FOR_DISBURSEMENT"].includes(req.status),
                );
                const openReviewForm = (
                  decision: "CLARIFICATION_REQUIRED" | "REJECTED",
                ) => {
                  setExpandedExpenseId(req.id);
                  setReviewRequestId(req.id);
                  setReviewStatus(decision);
                  setReviewRemarks("");
                  setPayRequestId(null);
                };
                const openPaymentForm = () => {
                  setExpandedExpenseId(req.id);
                  setPayRequestId(req.id);
                  setPayAmount(String(sum));
                  setPayDate(new Date().toISOString().slice(0, 10));
                  setPayRef("");
                  setPayProofFiles([]);
                  setReviewRequestId(null);
                };

                return (
                  <div
                    key={req.id}
                    className={`border-t border-slate-200 dark:border-slate-800 first:border-t-0 transition-colors ${isExpanded ? "bg-(--frappe-primary-soft)" : ""}`}
                    data-urgent={isUrgentReq ? "true" : "false"}
                  >
                    <div className="grid w-full items-start gap-4 px-5 py-4 md:grid-cols-[minmax(320px,1.7fr)_40px_minmax(180px,0.85fr)_minmax(140px,0.7fr)_minmax(240px,0.95fr)] md:items-center">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedExpenseId(isExpanded ? null : req.id)
                        }
                        className="flex w-full min-w-0 items-start gap-3 text-left"
                      >
                        <span
                          className={`mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-xl border ${
                            isExpanded
                              ? "border-(--frappe-primary) bg-(--frappe-primary) text-white"
                              : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-400"
                          }`}
                        >
                          <ChevronDown
                            size={16}
                            className={`transition-transform ${isExpanded ? "rotate-180" : ""}`}
                          />
                        </span>
                        <span className="min-w-0">
                          <span className="flex min-w-0 items-center gap-3">
                            {req.jobId && req.job ? (
                              <Link
                                href={`/cha/jobs/${req.jobId}`}
                                className="truncate text-sm font-bold text-(--frappe-primary) hover:underline"
                                onClick={(event) => event.stopPropagation()}
                              >
                                {req.job.jobNumber}
                              </Link>
                            ) : (
                              <span className="truncate text-sm font-bold text-slate-800 dark:text-slate-100">
                                {req.directPurpose ?? "Other Expense"}
                              </span>
                            )}
                          </span>
                          <span className="block truncate text-xs text-slate-500 dark:text-slate-400">
                            {req.job?.customer?.name ??
                              req.directPurpose ??
                              "Other expense"}{" "}
                            • Requested by {req.requestedBy?.name}
                          </span>
                        </span>
                      </button>

                      <div className="flex items-center justify-start">
                        {isUrgentReq ? (
                          <span
                            className="flex size-8 items-center justify-center rounded-full border border-amber-200 bg-amber-50 text-amber-600 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-400"
                            title={req.urgencyReason ? `Urgent: ${req.urgencyReason}` : "Urgent expense action needed"}
                          >
                            <AlertTriangle className="size-4" />
                          </span>
                        ) : null}
                      </div>

                      <div className="flex items-center justify-between gap-3 md:justify-center">
                        <FieldLabel className="md:hidden">Status</FieldLabel>
                        <Badge tone={getExpenseStatusBadgeTone(req.status)}>
                          {formatChaBadgeLabel(req.status)}
                        </Badge>
                      </div>

                      <div className="flex items-center justify-between gap-3 md:block md:text-right">
                        <FieldLabel className="md:hidden">Amount</FieldLabel>
                        <span className="font-mono text-lg text-(--frappe-primary)">
                          ₹{sum.toLocaleString("en-IN")}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center justify-end gap-2">
                        {canAccountsReviewThisExpense ? (
                          <>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleRouteToManager(req.id)}
                              className="text-xs"
                              disabled={loading !== null}
                            >
                              Route
                            </Button>
                            <Button
                              size="sm"
                              onClick={() => handleAccountsApprove(req.id)}
                              className="text-xs"
                              disabled={loading !== null}
                            >
                              Approve
                            </Button>
                          </>
                        ) : null}
                        {canReviewThisExpense ? (
                          <>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                openReviewForm("CLARIFICATION_REQUIRED")
                              }
                              className="text-xs"
                            >
                              Clarify
                            </Button>
                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={() => openReviewForm("REJECTED")}
                              className="text-xs"
                            >
                              Reject
                            </Button>
                            <Button
                              size="sm"
                              onClick={() =>
                                handleReviewDecision(req.id, "APPROVED")
                              }
                              className="text-xs"
                              disabled={loading !== null}
                            >
                              Approve
                            </Button>
                          </>
                        ) : null}
                        {canClarifyThisExpense ? (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setExpandedExpenseId(req.id);
                              setClarificationRequestId(req.id);
                              setClarificationText(
                                req.clarificationResponse || "",
                              );
                            }}
                            className="text-xs"
                          >
                            Clarification
                          </Button>
                        ) : null}
                        {canMarkReadyThisExpense ? (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleReadyForDisbursement(req.id)}
                            className="text-xs"
                            disabled={loading !== null}
                          >
                            Ready
                          </Button>
                        ) : null}
                        {canPayThisExpense ? (
                          <Button
                            size="sm"
                            onClick={openPaymentForm}
                            className="text-xs"
                          >
                            Payout
                          </Button>
                        ) : null}
                        {!canAccountsReviewThisExpense &&
                        !canReviewThisExpense &&
                        !canClarifyThisExpense &&
                        !canMarkReadyThisExpense &&
                        !canPayThisExpense ? (
                          <span className="text-xs text-slate-400 dark:text-slate-500">
                            View-only
                          </span>
                        ) : null}
                      </div>
                    </div>

                    {isExpanded ? (
                      <div className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 pl-18">
                        <div className="grid w-full items-start gap-5 xl:grid-cols-[minmax(0,1.45fr)_minmax(320px,0.7fr)]">
                          <div className="min-w-0 space-y-4">
                            <section className="space-y-3">
                              <div className="flex items-center justify-between">
                                <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                                  Expense Lines
                                </h3>
                                <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                                  {req.lines.length} lines
                                </span>
                              </div>
                              <div className="w-full overflow-hidden overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                                <table className="w-full text-left text-xs">
                                  <thead>
                                    <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                                      <th className="px-3 py-2">Category</th>
                                      <th className="px-3 py-2">Purpose</th>
                                      <th className="px-3 py-2">Required Date</th>
                                      <th className="px-3 py-2">Receipt</th>
                                      <th className="px-3 py-2 text-right">Amount</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                    {req.lines.map((line: any) => (
                                      <tr key={line.id}>
                                        <td className="px-3 py-2.5 font-bold text-slate-700 dark:text-slate-200">
                                          {line.category}
                                        </td>
                                        <td className="px-3 py-2.5 text-slate-700 dark:text-slate-200">{line.purpose}</td>
                                        <td className="px-3 py-2.5 font-mono text-slate-600 dark:text-slate-300">
                                          {line.requiredDate
                                            ? new Date(
                                                line.requiredDate,
                                              ).toLocaleDateString("en-IN")
                                            : "Not recorded"}
                                        </td>
                                        <td className="px-3 py-2.5">
                                          {getReceiptLinks(
                                            line.supportingDocumentKey,
                                          ).length ? (
                                            <div className="flex flex-wrap gap-2">
                                              {getReceiptLinks(
                                                line.supportingDocumentKey,
                                              ).map(
                                                (receiptLink, receiptIndex) => (
                                                  <a
                                                    key={`${receiptLink}-${receiptIndex}`}
                                                    href={receiptLink}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    className="text-xs font-bold text-(--frappe-primary) hover:underline"
                                                  >
                                                    Receipt {receiptIndex + 1}
                                                  </a>
                                                ),
                                              )}
                                            </div>
                                          ) : (
                                            <span className="text-xs text-slate-400 dark:text-slate-500">
                                              Not attached
                                            </span>
                                          )}
                                        </td>
                                        <td className="px-3 py-2.5 text-right font-mono text-slate-700 dark:text-slate-200">
                                          ₹
                                          {Number(line.amount).toLocaleString(
                                            "en-IN",
                                          )}
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            </section>

                            {req.upiNumber || req.upiId ? (
                              <section className="grid gap-3 md:grid-cols-2">
                                {req.upiNumber ? (
                                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
                                    <FieldLabel>UPI Number</FieldLabel>
                                    <p className="mt-1 font-mono text-sm text-slate-800 dark:text-slate-100">
                                      {req.upiNumber}
                                    </p>
                                  </div>
                                ) : null}
                                {req.upiId ? (
                                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
                                    <FieldLabel>UPI ID</FieldLabel>
                                    <p className="mt-1 text-sm text-slate-800 dark:text-slate-100">
                                      {req.upiId}
                                    </p>
                                  </div>
                                ) : null}
                              </section>
                            ) : null}

                            {isUrgentReq && req.urgencyReason ? (
                              <section className="rounded-xl border border-amber-300/60 bg-amber-50 dark:bg-amber-950/20 p-4 text-xs leading-relaxed">
                                <FieldLabel className="text-amber-600 dark:text-amber-400">
                                  Urgency Justification
                                </FieldLabel>
                                <p className="mt-2 text-slate-800 dark:text-slate-100">
                                  {req.urgencyReason}
                                </p>
                              </section>
                            ) : null}

                            {req.queries?.length ? (
                              <section className="space-y-3">
                                <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                                  Queries
                                </h3>
                                {req.queries.map((q: any) => (
                                  <div
                                    key={q.id}
                                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 text-xs"
                                  >
                                    <div className="flex flex-col gap-2 md:flex-row md:items-start md:justify-between">
                                      <div>
                                        <FieldLabel className="text-amber-600 dark:text-amber-400">
                                          Disbursement Query
                                        </FieldLabel>
                                        <p className="mt-1 text-slate-800 dark:text-slate-100">
                                          {q.queryText}
                                        </p>
                                        <p className="mt-1 text-[10px] text-slate-400 dark:text-slate-500">
                                          Raised by {q.author?.name}
                                        </p>
                                      </div>
                                      <Badge tone={q.resolved ? "success" : "warning"}>
                                        {q.resolved ? "Resolved" : "Open"}
                                      </Badge>
                                    </div>

                                    {q.resolved ? (
                                      <div className="mt-3 border-t border-slate-200 dark:border-slate-800 pt-3">
                                        <p className="text-slate-800 dark:text-slate-100">
                                          {q.resolutionText ||
                                            "No resolution note recorded."}
                                        </p>
                                        <p className="mt-1 text-[10px] text-slate-400 dark:text-slate-500">
                                          Resolved by {q.resolvedBy?.name}
                                        </p>
                                      </div>
                                    ) : canPayThisExpense &&
                                      resolveQueryId === q.id ? (
                                      <div className="mt-3 space-y-2 border-t border-slate-200 dark:border-slate-800 pt-3">
                                        <input
                                          type="text"
                                          placeholder="Enter query resolution note details..."
                                          value={resolutionText}
                                          onChange={(e) =>
                                            setResolutionText(e.target.value)
                                          }
                                          className={`${inputClass} h-9 text-xs`}
                                        />
                                        <div className="flex justify-end gap-2">
                                          <Button
                                            size="sm"
                                            variant="outline"
                                            onClick={() =>
                                              setResolveQueryId(null)
                                            }
                                          >
                                            Cancel
                                          </Button>
                                          <Button
                                            size="sm"
                                            onClick={handleResolveQuery}
                                            disabled={loading !== null}
                                          >
                                            Confirm Resolution
                                          </Button>
                                        </div>
                                      </div>
                                    ) : canPayThisExpense ? (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setResolveQueryId(q.id);
                                          setResolutionText("");
                                        }}
                                        className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-amber-600 hover:underline dark:text-amber-400"
                                      >
                                        <MessageSquare size={12} /> Post
                                        Resolution Reply
                                      </button>
                                    ) : null}
                                  </div>
                                ))}
                              </section>
                            ) : null}

                            {req.payments?.length ? (
                              <section className="space-y-3">
                                <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                                  Payouts
                                </h3>
                                {req.payments.map((payment: any) => (
                                  <div
                                    key={payment.id}
                                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 text-xs"
                                  >
                                    <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                                      <div>
                                        <p className="font-medium text-slate-800 dark:text-slate-100">
                                          Payout completed via{" "}
                                          {payment.paymentMethod}
                                        </p>
                                        <p className="mt-1 text-[10px] text-slate-400 dark:text-slate-500">
                                          Txn ID: {payment.transactionReference}{" "}
                                          • Paid by {payment.paidBy?.name}
                                        </p>
                                        {getPaymentProofLinks(
                                          payment.paymentProofKey,
                                        ).length ? (
                                          <div className="mt-2 flex flex-wrap gap-2">
                                            {getPaymentProofLinks(
                                              payment.paymentProofKey,
                                            ).map((proofLink, index) => (
                                              <a
                                                key={`${proofLink}-${index}`}
                                                href={proofLink}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="inline-flex text-xs font-bold text-(--frappe-primary) hover:underline"
                                              >
                                                View payment proof {index + 1}
                                              </a>
                                            ))}
                                          </div>
                                        ) : null}
                                      </div>
                                      <span className="font-mono text-slate-500 dark:text-slate-400">
                                        {new Date(
                                          payment.paymentDate,
                                        ).toLocaleDateString("en-IN")}
                                      </span>
                                    </div>
                                  </div>
                                ))}
                              </section>
                            ) : null}
                          </div>

                          <aside>
                            <section className={`space-y-4 p-5 ${cardClass}`}>
                              <div className="space-y-3.5">
                                <div className="space-y-1">
                                  <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                                    Audit Trail
                                  </h3>
                                  <p className="text-xs text-slate-500 dark:text-slate-400">
                                    Review the latest approval movement and recorded notes.
                                  </p>
                                </div>
                                {req.statusHistory?.length ? (
                                  <div className="max-h-72 space-y-3 overflow-y-auto pr-2">
                                    {req.statusHistory.map((entry: any) => (
                                      <div
                                        key={entry.id}
                                        className="space-y-1 border-l-2 border-slate-200 dark:border-slate-800 py-0.5 pl-3.5"
                                      >
                                        <p className="font-medium text-slate-800 dark:text-slate-100">
                                          {formatChaBadgeLabel(entry.status)}
                                        </p>
                                        <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                                          {entry.remarks ||
                                            "No remarks recorded."}
                                        </p>
                                        <p className="font-mono text-[10px] text-slate-400 dark:text-slate-500">
                                          {new Date(
                                            entry.createdAt,
                                          ).toLocaleString("en-IN")}
                                        </p>
                                      </div>
                                    ))}
                                  </div>
                                ) : (
                                  <p className="text-xs text-slate-500 dark:text-slate-400">
                                    No audit entries recorded yet.
                                  </p>
                                )}
                              </div>

                              <div className="h-px bg-slate-200 dark:bg-slate-800" />

                              <div className="space-y-3.5">
                                {canAccountsReviewThisExpense ||
                                canReviewThisExpense ||
                                canClarifyThisExpense ||
                                canMarkReadyThisExpense ||
                                canPayThisExpense ? (
                                  <section className="space-y-3">
                                    <div className="space-y-1">
                                      <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                                        Permitted Actions
                                      </h3>
                                      <p className="text-xs text-slate-500 dark:text-slate-400">
                                        Use the next valid workflow actions for this request.
                                      </p>
                                    </div>
                                    <div className="grid grid-cols-[repeat(auto-fit,minmax(160px,1fr))] gap-2.5">
                                      {canAccountsReviewThisExpense ? (
                                        <>
                                          <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() =>
                                              handleRouteToManager(req.id)
                                            }
                                            className="w-full justify-center text-xs"
                                            disabled={loading !== null}
                                          >
                                            Route to Manager
                                          </Button>
                                          <Button
                                            size="sm"
                                            onClick={() =>
                                              handleAccountsApprove(req.id)
                                            }
                                            className="w-full justify-center text-xs"
                                            disabled={loading !== null}
                                          >
                                            Approve from Accounts
                                          </Button>
                                        </>
                                      ) : null}
                                      {canReviewThisExpense ? (
                                        <>
                                          <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() =>
                                              openReviewForm(
                                                "CLARIFICATION_REQUIRED",
                                              )
                                            }
                                            className="w-full justify-center text-xs"
                                          >
                                            Require Clarification
                                          </Button>
                                          <Button
                                            variant="destructive"
                                            size="sm"
                                            onClick={() =>
                                              openReviewForm("REJECTED")
                                            }
                                            className="w-full justify-center text-xs"
                                          >
                                            Reject
                                          </Button>
                                          <Button
                                            size="sm"
                                            onClick={() =>
                                              handleReviewDecision(
                                                req.id,
                                                "APPROVED",
                                              )
                                            }
                                            className="w-full justify-center text-xs"
                                            disabled={loading !== null}
                                          >
                                            Approve
                                          </Button>
                                        </>
                                      ) : null}
                                      {canClarifyThisExpense ? (
                                        <Button
                                          variant="outline"
                                          size="sm"
                                          onClick={() => {
                                            setClarificationRequestId(req.id);
                                            setClarificationText(
                                              req.clarificationResponse || "",
                                            );
                                          }}
                                          className="w-full justify-center text-xs"
                                        >
                                          Submit Clarification
                                        </Button>
                                      ) : null}
                                      {canMarkReadyThisExpense ? (
                                        <Button
                                          variant="outline"
                                          size="sm"
                                          onClick={() =>
                                            handleReadyForDisbursement(req.id)
                                          }
                                          className="w-full justify-center text-xs"
                                          disabled={loading !== null}
                                        >
                                          Ready for Disbursement
                                        </Button>
                                      ) : null}
                                      {canPayThisExpense ? (
                                        <Button
                                          size="sm"
                                          onClick={openPaymentForm}
                                          className="w-full justify-center text-xs"
                                        >
                                          Register Payout
                                        </Button>
                                      ) : null}
                                    </div>
                                  </section>
                                ) : (
                                  <p className="text-xs text-slate-500 dark:text-slate-400">
                                    You have view-only access for this expense.
                                  </p>
                                )}
                              </div>

                              {canReviewThisExpense &&
                              reviewRequestId === req.id ? (
                                <section className="space-y-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 p-4">
                                  <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                                    {reviewStatus === "REJECTED"
                                      ? "Reject Expense"
                                      : "Require Clarification"}
                                  </h3>
                                  <input
                                    type="text"
                                    placeholder={
                                      reviewStatus === "REJECTED"
                                        ? "Rejection reason..."
                                        : "Clarification needed..."
                                    }
                                    value={reviewRemarks}
                                    onChange={(e) =>
                                      setReviewRemarks(e.target.value)
                                    }
                                    className={`${inputClass} h-9 text-xs`}
                                  />
                                  <div className="flex justify-end gap-2">
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() => setReviewRequestId(null)}
                                    >
                                      Cancel
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant={
                                        reviewStatus === "REJECTED"
                                          ? "destructive"
                                          : undefined
                                      }
                                      onClick={() =>
                                        handleReviewDecision(
                                          req.id,
                                          reviewStatus as
                                            | "CLARIFICATION_REQUIRED"
                                            | "REJECTED",
                                          reviewRemarks,
                                        )
                                      }
                                      disabled={loading !== null}
                                    >
                                      Submit Decision
                                    </Button>
                                  </div>
                                </section>
                              ) : null}

                              {canClarifyThisExpense &&
                              clarificationRequestId === req.id ? (
                                <section className="space-y-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 p-4">
                                  <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                                    Clarification Response
                                  </h3>
                                  <textarea
                                    placeholder="Enter the clarification requested by the reviewer..."
                                    value={clarificationText}
                                    onChange={(e) =>
                                      setClarificationText(e.target.value)
                                    }
                                    className={`${textareaClass} min-h-24 text-xs`}
                                  />
                                  <div className="flex justify-end gap-2">
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() =>
                                        setClarificationRequestId(null)
                                      }
                                    >
                                      Cancel
                                    </Button>
                                    <Button
                                      size="sm"
                                      onClick={handleSubmitClarification}
                                      disabled={loading !== null}
                                    >
                                      Submit Clarification
                                    </Button>
                                  </div>
                                </section>
                              ) : null}

                              {canPayThisExpense && payRequestId === req.id ? (
                                <form
                                  onSubmit={handlePostPayment}
                                  className="space-y-4 rounded-xl border border-(--frappe-primary) bg-white dark:bg-slate-900 p-4"
                                >
                                  <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                                    Payout Details
                                  </h3>
                                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                                    <div>
                                      <label className="block">
                                        <FieldLabel>Amount Paid (₹) *</FieldLabel>
                                      </label>
                                      <input
                                        type="number"
                                        required
                                        value={payAmount}
                                        onChange={(e) =>
                                          setPayAmount(e.target.value)
                                        }
                                        className={`${inputClass} h-9 font-mono text-xs`}
                                      />
                                    </div>
                                    <div>
                                      <label className="block">
                                        <FieldLabel>Payment Date *</FieldLabel>
                                      </label>
                                      <DateInput
                                        required
                                        value={payDate}
                                        onChange={(e) =>
                                          setPayDate(e.target.value)
                                        }
                                        className="w-full"
                                      />
                                    </div>
                                    <div>
                                      <label className="block">
                                        <FieldLabel>Disbursement Method *</FieldLabel>
                                      </label>
                                      <NativeSelect
                                        value={payMethod}
                                        onChange={(e) =>
                                          setPayMethod(e.target.value)
                                        }
                                        className={`${selectClass} h-9 text-xs`}
                                      >
                                        <option value="BANK_TRANSFER">
                                          IMPS / Bank Transfer
                                        </option>
                                        <option value="NEFT">
                                          NEFT / RTGS
                                        </option>
                                        <option value="UPI">UPI</option>
                                        <option value="CASH">
                                          Office Cash Drawer
                                        </option>
                                      </NativeSelect>
                                    </div>
                                    <div>
                                      <label className="block">
                                        <FieldLabel>Txn Reference ID *</FieldLabel>
                                      </label>
                                      <input
                                        type="text"
                                        required
                                        placeholder="Reference ref code"
                                        value={payRef}
                                        onChange={(e) =>
                                          setPayRef(e.target.value)
                                        }
                                        className={`${inputClass} h-9 text-xs`}
                                      />
                                    </div>
                                    <div className="md:col-span-2">
                                      <FileUploadField
                                        id={`payment-proof-${req.id}`}
                                        label="Payment Proof *"
                                        accept="image/*,application/pdf"
                                        multiple
                                        compact
                                        triggerText="Drag and drop payment proofs, or choose files"
                                        helperText="Images and PDFs accepted. Multiple files can be selected together."
                                        selectedFiles={payProofFiles.map(
                                          (file) => ({
                                            file,
                                            name: file.name,
                                            sizeBytes: file.size,
                                          }),
                                        )}
                                        uploading={loading === `pay-${req.id}`}
                                        onInputChange={(event) =>
                                          setPayProofFiles(
                                            Array.from(
                                              event.currentTarget.files || [],
                                            ),
                                          )
                                        }
                                        onClear={() => setPayProofFiles([])}
                                        onRemoveSelectedFile={(_, index) =>
                                          setPayProofFiles((current) =>
                                            current.filter(
                                              (__, fileIndex) =>
                                                fileIndex !== index,
                                            ),
                                          )
                                        }
                                      />
                                    </div>
                                  </div>
                                  <div className="flex justify-end gap-2">
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() => setPayRequestId(null)}
                                    >
                                      Cancel
                                    </Button>
                                    <Button
                                      type="submit"
                                      size="sm"
                                      disabled={loading !== null}
                                    >
                                      Confirm Disbursement
                                    </Button>
                                  </div>
                                </form>
                              ) : null}
                            </section>
                          </aside>
                        </div>
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <WorkspaceDialogLayer
        open={Boolean(activeRoutePlannerRow)}
        onClose={() => setRoutePlannerRowId(null)}
        size="workspace"
        labelledBy="route-planner-title"
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 p-4 sm:p-6">
          <div>
            <h2 id="route-planner-title" className="text-sm font-bold text-slate-800 dark:text-slate-100">
              Route Planner
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Enter From, To, and optional stops. Capture KM with free OSRM routing, or open Google Maps for manual KM evidence.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setRoutePlannerRowId(null)}
            aria-label="Close"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="size-4" />
          </button>
        </div>
        <div className="p-4 sm:p-6">
          {activeRoutePlannerRow
            ? renderRoutePlanner(activeRoutePlannerRow)
            : null}
        </div>
      </WorkspaceDialogLayer>
    </>
  );
}
