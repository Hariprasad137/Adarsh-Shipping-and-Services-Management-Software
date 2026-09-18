"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Check,
  CheckCircle2,
  Clock,
  LocateFixed,
  MapPin,
  Plus,
  Send,
  Trash2,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "@/modules/notifications/client";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/native-select";
import { DateInput } from "@/components/ui/date-input";
import { WorkspaceDialogLayer } from "@/components/layout/workspace-dialog";

type WorkReportStatus = "PENDING" | "APPROVED" | "REJECTED";
type ApprovalStatus =
  "WAITING" | "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED";
type FieldType = "TEXT" | "TEXTAREA" | "NUMBER" | "DATE" | "SELECT" | "BOOLEAN";
type WorkContext = "Office" | "Home" | "Others";
type ReportFilter = "my" | "reportees" | "all";

type WorkReportItem = {
  id: string;
  jobNoName: string;
  description: string;
};

type WorkReportField = {
  id: string;
  key: string;
  label: string;
  type: FieldType;
  required: boolean;
  options: unknown;
  position: number;
};

type WorkReport = {
  id: string;
  date: string;
  workedOn: WorkContext;
  jobNoName: string;
  description: string;
  items: unknown;
  customValues: unknown;
  status: WorkReportStatus;
  addedAddress: string | null;
  modifiedAddress: string | null;
  latitude: number | null;
  longitude: number | null;
  locationAccuracy: number | null;
  locationCapturedAt: string | null;
  createdAt: string;
  updatedAt: string;
  user: {
    id: string;
    name: string;
    employeeNumber: number | null;
    photo: string | null;
    email: string;
  };
  approvals: Array<{
    id: string;
    level: number;
    status: ApprovalStatus;
    comments: string | null;
    approverId: string;
    decidedAt: string | null;
    createdAt: string;
    approver: {
      id: string;
      name: string;
      email: string;
      employeeNumber: number | null;
    };
  }>;
};

type WorkReportForm = {
  date: string;
  workedOn: WorkContext;
  items: WorkReportItem[];
  customValues: Record<string, string | boolean>;
};

type CapturedLocation = {
  latitude: number;
  longitude: number;
  accuracy?: number;
  address: string;
  previewCapturedAt: Date;
};

type WorkReportsViewProps = {
  currentUserId: string;
  canApprove: boolean;
  canSubmit: boolean;
  canViewAll: boolean;
};

const cardClass =
  "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs";

const selectClass =
  "h-9 w-full min-w-0 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 outline-none focus:border-(--frappe-primary) focus:ring-2 focus:ring-(--frappe-primary-soft)";

const inputClass =
  "h-9 w-full min-w-0 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 outline-none focus:border-(--frappe-primary) focus:ring-2 focus:ring-(--frappe-primary-soft)";

const textareaClass =
  "w-full resize-y rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 outline-none focus:border-(--frappe-primary) focus:ring-2 focus:ring-(--frappe-primary-soft)";

function todayInputValue() {
  const now = new Date();
  const localDate = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return localDate.toISOString().slice(0, 10);
}

function newLineId() {
  return globalThis.crypto?.randomUUID?.() ?? `line-${Date.now()}`;
}

function emptyForm(): WorkReportForm {
  return {
    date: todayInputValue(),
    workedOn: "Office",
    items: [{ id: "line-1", jobNoName: "", description: "" }],
    customValues: {},
  };
}

function reportItems(report: WorkReport): WorkReportItem[] {
  if (Array.isArray(report.items)) {
    const items = report.items
      .map((item, index) => {
        if (!item || typeof item !== "object") return null;
        const row = item as Record<string, unknown>;
        if (
          typeof row.jobNoName !== "string" ||
          typeof row.description !== "string"
        ) {
          return null;
        }
        return {
          id: typeof row.id === "string" ? row.id : `line-${index + 1}`,
          jobNoName: row.jobNoName,
          description: row.description,
        };
      })
      .filter((item): item is WorkReportItem => item !== null);
    if (items.length > 0) return items;
  }
  return [
    {
      id: "legacy-line",
      jobNoName: report.jobNoName,
      description: report.description,
    },
  ];
}

function reportCustomValues(report: WorkReport) {
  if (
    report.customValues &&
    typeof report.customValues === "object" &&
    !Array.isArray(report.customValues)
  ) {
    return report.customValues as Record<string, unknown>;
  }
  return {};
}

function formatDateTime(value: string | Date | null) {
  if (!value) return "—";
  return new Date(value).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function valueLabel(value: unknown) {
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (value === null || value === undefined || value === "") return "—";
  return String(value);
}

function getBrowserLocation() {
  return new Promise<GeolocationPosition>((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("Location services are not supported by this browser."));
      return;
    }
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      timeout: 15000,
      maximumAge: 0,
    });
  });
}

function responseError(result: unknown, fallback: string) {
  if (
    result &&
    typeof result === "object" &&
    "error" in result &&
    result.error &&
    typeof result.error === "object" &&
    "message" in result.error &&
    typeof result.error.message === "string"
  ) {
    return result.error.message;
  }
  return fallback;
}

function isGeolocationError(
  error: unknown,
): error is { code: number; message: string } {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof error.code === "number"
  );
}

export function WorkReportsView({
  currentUserId,
  canApprove,
  canSubmit,
  canViewAll,
}: WorkReportsViewProps) {
  const initialFilter: ReportFilter = canViewAll
    ? "all"
    : canApprove
      ? "reportees"
      : "my";
  const [reports, setReports] = useState<WorkReport[]>([]);
  const [fields, setFields] = useState<WorkReportField[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<ReportFilter>(initialFilter);
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);
  const [approvalComment, setApprovalComment] = useState("");
  const [acting, setActing] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newReport, setNewReport] = useState<WorkReportForm>(emptyForm);
  const [capturedLocation, setCapturedLocation] =
    useState<CapturedLocation | null>(null);
  const [locationState, setLocationState] = useState<
    "idle" | "capturing" | "ready" | "error"
  >("idle");
  const [submitting, setSubmitting] = useState(false);

  const loadReports = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/hrms/work-reports?filter=${filter}`);
      const result = await response.json();
      if (!response.ok || !result.ok) {
        throw new Error(
          responseError(result, "Failed to load work reports ledger"),
        );
      }
      const nextReports = result.data.reports as WorkReport[];
      setReports(nextReports);
      setFields(result.data.fields as WorkReportField[]);
      setSelectedReportId((current) => {
        const linkedReportId =
          typeof window === "undefined"
            ? null
            : new URLSearchParams(window.location.search).get("report");
        if (
          linkedReportId &&
          nextReports.some((report) => report.id === linkedReportId)
        ) {
          return linkedReportId;
        }
        if (current && nextReports.some((report) => report.id === current)) {
          return current;
        }
        return null;
      });
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to load work reports ledger",
      );
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadReports();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadReports]);

  const captureLocation = useCallback(async () => {
    setLocationState("capturing");
    try {
      const position = await getBrowserLocation();
      const latitude = position.coords.latitude;
      const longitude = position.coords.longitude;
      const response = await fetch(
        `/api/hrms/work-reports/location?latitude=${encodeURIComponent(latitude)}&longitude=${encodeURIComponent(longitude)}`,
      );
      const result = await response.json();
      const fallbackAddress = `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
      const address =
        response.ok &&
        result.ok &&
        typeof result.data?.address === "string" &&
        result.data.address.trim()
          ? result.data.address.trim()
          : fallbackAddress;
      const location: CapturedLocation = {
        latitude,
        longitude,
        accuracy: Number.isFinite(position.coords.accuracy)
          ? position.coords.accuracy
          : undefined,
        address,
        previewCapturedAt: new Date(),
      };
      setCapturedLocation(location);
      setLocationState("ready");
      return location;
    } catch (error) {
      setCapturedLocation(null);
      setLocationState("error");
      const message = isGeolocationError(error)
        ? error.code === 1
          ? "Location permission is required to submit a work report."
          : "Your current location could not be captured. Check GPS and try again."
        : error instanceof Error
          ? error.message
          : "Your current location could not be captured.";
      toast.error(message);
      throw error;
    }
  }, []);

  function openCreateDialog() {
    setNewReport(emptyForm());
    setCapturedLocation(null);
    setLocationState("idle");
    setShowAddModal(true);
    void captureLocation().catch(() => undefined);
  }

  function updateItem(
    itemId: string,
    key: "jobNoName" | "description",
    value: string,
  ) {
    setNewReport((current) => ({
      ...current,
      items: current.items.map((item) =>
        item.id === itemId ? { ...item, [key]: value } : item,
      ),
    }));
  }

  function addItem() {
    setNewReport((current) => {
      if (current.items.length >= 25) return current;
      return {
        ...current,
        items: [
          ...current.items,
          { id: newLineId(), jobNoName: "", description: "" },
        ],
      };
    });
  }

  function removeItem(itemId: string) {
    setNewReport((current) => ({
      ...current,
      items: current.items.filter((item) => item.id !== itemId),
    }));
  }

  function updateCustomValue(key: string, value: string | boolean) {
    setNewReport((current) => ({
      ...current,
      customValues: { ...current.customValues, [key]: value },
    }));
  }

  async function handleCreateReport(event: React.FormEvent) {
    event.preventDefault();
    const incompleteItem = newReport.items.find(
      (item) => !item.jobNoName.trim() || item.description.trim().length < 5,
    );
    if (incompleteItem) {
      toast.error(
        "Every line item needs a job number/name and a description of at least 5 characters.",
      );
      return;
    }

    setSubmitting(true);
    let locationWasCaptured = false;
    try {
      const location = await captureLocation();
      locationWasCaptured = true;
      const customValues = Object.fromEntries(
        fields.map((field) => {
          const rawValue = newReport.customValues[field.key];
          if (field.type === "NUMBER") {
            return [
              field.key,
              rawValue === "" || rawValue === undefined
                ? null
                : Number(rawValue),
            ];
          }
          return [
            field.key,
            rawValue ?? (field.type === "BOOLEAN" ? false : ""),
          ];
        }),
      );

      const response = await fetch("/api/hrms/work-reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date: newReport.date,
          workedOn: newReport.workedOn,
          items: newReport.items,
          customValues,
          location: {
            latitude: location.latitude,
            longitude: location.longitude,
            accuracy: location.accuracy,
            address: location.address,
          },
        }),
      });
      const result = await response.json();
      if (!response.ok || !result.ok) {
        throw new Error(responseError(result, "Failed to submit report"));
      }

      toast.success("Daily report submitted and routed for approval.");
      setShowAddModal(false);
      setNewReport(emptyForm());
      setCapturedLocation(null);
      if (filter === "my") {
        await loadReports();
      } else {
        setFilter("my");
      }
    } catch (error) {
      if (locationWasCaptured) {
        toast.error(
          error instanceof Error
            ? error.message
            : "Unable to submit the daily report",
        );
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleApprovalAction(
    reportId: string,
    status: "APPROVED" | "REJECTED",
  ) {
    setActing(true);
    try {
      const response = await fetch(
        `/api/hrms/work-reports/${reportId}/approve`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status, comments: approvalComment }),
        },
      );
      const result = await response.json();
      if (!response.ok || !result.ok) {
        throw new Error(responseError(result, "Failed to process decision"));
      }
      toast.success(
        result.data.status === "PENDING"
          ? "Approved and sent to the secondary manager."
          : `Report ${result.data.status.toLowerCase()}.`,
      );
      setApprovalComment("");
      await loadReports();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to process decision",
      );
    } finally {
      setActing(false);
    }
  }

  const selectedReport =
    reports.find((report) => report.id === selectedReportId) ?? null;
  const selectedItems = useMemo(
    () => (selectedReport ? reportItems(selectedReport) : []),
    [selectedReport],
  );
  const currentApproval = selectedReport?.approvals.find(
    (approval) => approval.status === "PENDING",
  );
  const completedApprovals =
    selectedReport?.approvals.filter(
      (approval) => approval.status === "APPROVED",
    ).length ?? 0;
  const approvalLevels = selectedReport?.approvals.length ?? 0;
  const canActOnSelected =
    currentApproval?.approverId === currentUserId &&
    selectedReport?.status === "PENDING";

  return (
    <div className="flex select-none flex-col gap-6">
      <div className={`flex flex-col items-start justify-between gap-4 p-4 sm:flex-row sm:items-center ${cardClass}`}>
        <div>
          <span className="text-xs font-bold uppercase text-slate-400 dark:text-slate-500">
            Daily work reports
          </span>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Submit detailed line items and track manager decisions.
          </p>
        </div>

        <div className="grid w-full gap-3 sm:w-auto sm:grid-cols-[minmax(16rem,1fr)_auto] sm:items-center">
          <NativeSelect
            value={filter}
            onChange={(event) => setFilter(event.target.value as ReportFilter)}
            className={selectClass}
          >
            {canViewAll ? (
              <option value="all">All organisation reports</option>
            ) : null}
            <option value="my">My reports</option>
            {canApprove ? (
              <option value="reportees">Reports assigned to me</option>
            ) : null}
          </NativeSelect>

          {canSubmit ? (
            <Button
              type="button"
              onClick={openCreateDialog}
              className="justify-self-start"
            >
              <Plus className="size-3.5" />
              <span className="whitespace-nowrap">Add report</span>
            </Button>
          ) : null}
        </div>
      </div>

      <div className="flex flex-col gap-6">
        <div className={`overflow-hidden ${cardClass}`}>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                  <th className="w-12 px-4 py-2.5" />
                  <th className="w-20 px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5">Employee</th>
                  <th className="px-4 py-2.5">Report date</th>
                  <th className="px-4 py-2.5">Submitted</th>
                  <th className="px-4 py-2.5">Line items</th>
                  <th className="px-4 py-2.5">Captured location</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {loading && reports.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-4 py-12 text-center font-medium text-slate-400 dark:text-slate-500"
                    >
                      Loading work reports…
                    </td>
                  </tr>
                ) : reports.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-4 py-12 text-center font-medium text-slate-400 dark:text-slate-500"
                    >
                      No work reports found.
                    </td>
                  </tr>
                ) : (
                  reports.map((report) => {
                    const isSelected = report.id === selectedReportId;
                    return (
                      <tr
                        key={report.id}
                        onClick={() => setSelectedReportId(report.id)}
                        className={`cursor-pointer ${
                          isSelected
                            ? "bg-(--frappe-primary-soft)"
                            : "hover:bg-slate-50 dark:hover:bg-slate-800/40"
                        }`}
                      >
                        <td className="px-4 py-3">
                          <input
                            type="radio"
                            name="selected-work-report"
                            checked={isSelected}
                            onChange={() => setSelectedReportId(report.id)}
                            aria-label={`Select ${report.user.name}'s report`}
                            className="accent-(--frappe-primary)"
                          />
                        </td>
                        <td className="px-4 py-3">
                          <ReportStatusIcon status={report.status} />
                        </td>
                        <td className="px-4 py-3 font-bold text-slate-700 dark:text-slate-200">
                          {report.user.name}
                          <span className="mt-0.5 block text-[10px] font-medium text-slate-400 dark:text-slate-500">
                            #{report.user.employeeNumber ?? "—"}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-semibold text-slate-700 dark:text-slate-200">
                          {new Date(report.date).toLocaleDateString("en-IN")}
                        </td>
                        <td className="px-4 py-3 font-semibold text-slate-500 dark:text-slate-400">
                          {formatDateTime(report.createdAt)}
                        </td>
                        <td className="px-4 py-3 font-semibold text-slate-700 dark:text-slate-200">
                          {reportItems(report).length}
                        </td>
                        <td className="max-w-xs truncate px-4 py-3 font-semibold text-slate-500 dark:text-slate-400">
                          {report.addedAddress ?? "Coordinates unavailable"}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {selectedReport ? (
          <WorkspaceDialogLayer
            open={Boolean(selectedReport)}
            onClose={() => setSelectedReportId(null)}
            size="workspace"
            labelledBy="work-report-detail-title"
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 p-4 sm:p-6">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                  Work report details
                </span>
                <h2
                  id="work-report-detail-title"
                  className="mt-1 text-sm font-bold text-slate-800 dark:text-slate-100"
                >
                  {selectedReport.user.name}&apos;s Work Report
                </h2>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {selectedReport.workedOn} ·{" "}
                  {new Date(selectedReport.date).toLocaleDateString("en-IN")}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedReportId(null)}
                aria-label="Close"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-6 p-4 sm:p-6 lg:grid-cols-3">
              <div className="space-y-6 lg:col-span-2">
                <div className="flex items-center gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
                  <div className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-(--frappe-primary-soft) text-sm font-bold text-(--frappe-primary)">
                    {selectedReport.user.photo ? (
                      // User photos may be stored on organisation-configured
                      // hosts that cannot be enumerated in Next image config.
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={selectedReport.user.photo}
                        alt={selectedReport.user.name}
                        className="size-full object-cover"
                      />
                    ) : (
                      selectedReport.user.name.charAt(0)
                    )}
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-slate-800 dark:text-slate-100">
                      {selectedReport.user.employeeNumber ?? "—"} ·{" "}
                      {selectedReport.user.name}
                    </h3>
                    <span
                      className={`mt-1 inline-flex rounded-full border px-2 py-0.5 text-[9.5px] font-bold ${statusClass(selectedReport.status)}`}
                    >
                      {selectedReport.status}
                    </span>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-bold text-slate-800 dark:text-slate-100">
                        Work completed
                      </h4>
                      <p className="mt-1 text-[10px] text-slate-500 dark:text-slate-400">
                        {selectedReport.workedOn} ·{" "}
                        {new Date(selectedReport.date).toLocaleDateString(
                          "en-IN",
                        )}
                      </p>
                    </div>
                    <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-1 text-[9.5px] font-bold text-slate-500 dark:text-slate-400">
                      {selectedItems.length} line
                      {selectedItems.length === 1 ? "" : "s"}
                    </span>
                  </div>

                  <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-[9.5px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                            <th className="w-12 px-4 py-2">#</th>
                            <th className="px-4 py-2">Job no. / name</th>
                            <th className="px-4 py-2">Detailed description</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                          {selectedItems.map((item, index) => (
                            <tr key={item.id}>
                              <td className="px-4 py-3 font-mono text-slate-400 dark:text-slate-500">
                                {String(index + 1).padStart(2, "0")}
                              </td>
                              <td className="px-4 py-3 font-bold text-slate-800 dark:text-slate-100">
                                {item.jobNoName}
                              </td>
                              <td className="max-w-lg whitespace-pre-wrap px-4 py-3 font-medium leading-relaxed text-slate-500 dark:text-slate-400">
                                {item.description}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>

                {fields.length > 0 ? (
                  <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 p-4 text-xs md:grid-cols-2">
                    {fields.map((field) => (
                      <Metadata
                        key={field.id}
                        label={field.label}
                        value={valueLabel(
                          reportCustomValues(selectedReport)[field.key],
                        )}
                      />
                    ))}
                  </div>
                ) : null}

                <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 p-4 text-xs md:grid-cols-2">
                  <Metadata
                    label="Submitted by"
                    value={`${selectedReport.user.name} · ${selectedReport.user.employeeNumber ?? "—"}`}
                  />
                  <Metadata
                    label="Saved at"
                    value={formatDateTime(selectedReport.createdAt)}
                  />
                  <div className="md:col-span-2">
                    <Metadata
                      label="Automatically captured address"
                      value={
                        <span className="flex items-start gap-1">
                          <MapPin className="mt-0.5 size-3.5 shrink-0 text-(--frappe-primary)" />
                          {selectedReport.addedAddress ??
                            "Location was not available on this legacy report."}
                        </span>
                      }
                    />
                  </div>
                  <Metadata
                    label="Location saved at"
                    value={formatDateTime(selectedReport.locationCapturedAt)}
                  />
                  <Metadata
                    label="GPS accuracy"
                    value={
                      selectedReport.locationAccuracy === null
                        ? "—"
                        : `±${Math.round(selectedReport.locationAccuracy)} m`
                    }
                  />
                </div>
              </div>

              <div className="space-y-4 lg:border-l lg:border-slate-200 lg:dark:border-slate-800 lg:pl-6">
                <h4 className="border-b border-slate-200 dark:border-slate-800 pb-2 text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100">
                  Approval timeline
                </h4>

                <div className="grid grid-cols-2 gap-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 p-3 text-center">
                  <Metadata
                    label="Progress"
                    value={
                      approvalLevels > 0
                        ? `${completedApprovals}/${approvalLevels} levels`
                        : "No approval required"
                    }
                    centered
                  />
                  <Metadata
                    label="Status"
                    value={selectedReport.status}
                    centered
                  />
                </div>

                <div className="relative ml-3 space-y-5 border-l border-slate-200 dark:border-slate-800 pl-6 text-xs">
                  <TimelineNode
                    tone="neutral"
                    title="Report submitted"
                    detail={`${selectedReport.user.name} sent the report for approval.`}
                    time={selectedReport.createdAt}
                  />

                  {selectedReport.approvals.map((approval) => (
                    <TimelineNode
                      key={approval.id}
                      tone={
                        approval.status === "APPROVED"
                          ? "success"
                          : approval.status === "REJECTED"
                            ? "danger"
                            : approval.status === "PENDING"
                              ? "warning"
                              : "neutral"
                      }
                      title={`Level ${approval.level} · ${approval.approver.name}`}
                      detail={
                        approval.status === "WAITING"
                          ? "Waiting for the previous approval level."
                          : approval.status === "PENDING"
                            ? "Decision required."
                            : approval.status === "CANCELLED"
                              ? "Cancelled after an earlier rejection."
                              : approval.comments ||
                                `Report ${approval.status.toLowerCase()}.`
                      }
                      time={approval.decidedAt ?? approval.createdAt}
                    />
                  ))}
                </div>

                {canActOnSelected && currentApproval ? (
                  <div className="space-y-3 rounded-xl border border-amber-300/60 bg-amber-50 dark:bg-amber-950/20 p-4">
                    <div>
                      <span className="text-[11px] font-bold text-slate-800 dark:text-slate-100">
                        Your level {currentApproval.level} decision
                      </span>
                      <p className="mt-1 text-[10px] text-slate-500 dark:text-slate-400">
                        Approve to continue the configured route, or reject to
                        close it.
                      </p>
                    </div>
                    <textarea
                      placeholder="Add approval or rejection comments…"
                      value={approvalComment}
                      onChange={(event) => setApprovalComment(event.target.value)}
                      className={`h-20 ${textareaClass}`}
                    />
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        disabled={acting}
                        onClick={() =>
                          handleApprovalAction(selectedReport.id, "APPROVED")
                        }
                      >
                        <CheckCircle2 className="size-3.5" />
                        Approve
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        disabled={acting}
                        onClick={() =>
                          handleApprovalAction(selectedReport.id, "REJECTED")
                        }
                        className="border-rose-300 text-rose-600 hover:bg-rose-50 dark:border-rose-800 dark:text-rose-400"
                      >
                        <XCircle className="size-3.5" />
                        Reject
                      </Button>
                    </div>
                  </div>
                ) : selectedReport.status === "PENDING" && currentApproval ? (
                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 p-3 text-[10px] text-slate-500 dark:text-slate-400">
                    Awaiting {currentApproval.approver.name} at level{" "}
                    {currentApproval.level}.
                  </div>
                ) : null}
              </div>
            </div>
          </WorkspaceDialogLayer>
        ) : null}
      </div>

      <WorkspaceDialogLayer
        open={showAddModal}
        onClose={() => {
          if (!submitting) setShowAddModal(false);
        }}
        size="workspace"
        labelledBy="add-work-report-title"
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 p-4 sm:p-6">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">
              Work reporting
            </span>
            <h2
              id="add-work-report-title"
              className="mt-1 text-sm font-bold text-slate-800 dark:text-slate-100"
            >
              Add daily report
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Add multiple work items. Your current address and save time are
              captured automatically on submission.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              if (!submitting) setShowAddModal(false);
            }}
            aria-label="Close"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="size-4" />
          </button>
        </div>

        <form
          id="daily-work-report-form"
          onSubmit={handleCreateReport}
          className="space-y-6 p-4 sm:p-6 text-xs"
        >
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <FormField label="Date" required>
              <DateInput
                value={newReport.date}
                onChange={(event) =>
                  setNewReport((current) => ({
                    ...current,
                    date: event.target.value,
                  }))
                }
              />
            </FormField>
            <FormField label="Worked on" required>
              <NativeSelect
                value={newReport.workedOn}
                onChange={(event) =>
                  setNewReport((current) => ({
                    ...current,
                    workedOn: event.target.value as WorkContext,
                  }))
                }
                className={selectClass}
              >
                <option value="Office">Office</option>
                <option value="Home">Home</option>
                <option value="Others">Others</option>
              </NativeSelect>
            </FormField>
          </div>

          <section className="space-y-3">
            <div className="flex items-end justify-between gap-4">
              <div>
                <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                  Work line items
                </h3>
                <p className="mt-1 text-[10px] text-slate-500 dark:text-slate-400">
                  Record each job or activity as a separate row.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={addItem}
                disabled={newReport.items.length >= 25}
              >
                <Plus className="size-4" />
                <span className="whitespace-nowrap">Add line</span>
              </Button>
            </div>

            <div className="space-y-3">
              {newReport.items.map((item, index) => (
                <div
                  key={item.id}
                  className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 p-4 lg:grid-cols-[36px_minmax(220px,0.8fr)_minmax(320px,1.6fr)_36px]"
                >
                  <div className="flex size-8 items-center justify-center rounded-lg bg-(--frappe-primary-soft) font-mono text-[10px] font-bold text-(--frappe-primary)">
                    {String(index + 1).padStart(2, "0")}
                  </div>
                  <FormField label="Job no. / name" required>
                    <input
                      value={item.jobNoName}
                      onChange={(event) =>
                        updateItem(item.id, "jobNoName", event.target.value)
                      }
                      placeholder="e.g. Kolkata clearance"
                      className={inputClass}
                    />
                  </FormField>
                  <FormField label="Detailed description" required>
                    <textarea
                      value={item.description}
                      onChange={(event) =>
                        updateItem(item.id, "description", event.target.value)
                      }
                      placeholder="Describe the work completed, result, and next action…"
                      className={`min-h-24 ${textareaClass}`}
                    />
                  </FormField>
                  <button
                    type="button"
                    aria-label={`Remove line ${index + 1}`}
                    disabled={newReport.items.length === 1}
                    onClick={() => removeItem(item.id)}
                    className="self-start rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-40 dark:hover:bg-rose-950/30"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
              ))}
            </div>
          </section>

          {fields.length > 0 ? (
            <section className="space-y-3 border-t border-slate-200 dark:border-slate-800 pt-5">
              <div>
                <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                  Additional details
                </h3>
                <p className="mt-1 text-[10px] text-slate-500 dark:text-slate-400">
                  These fields are configured by your HRMS administrator.
                </p>
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {fields.map((field) => (
                  <DynamicField
                    key={field.id}
                    field={field}
                    value={newReport.customValues[field.key]}
                    onChange={(value) => updateCustomValue(field.key, value)}
                  />
                ))}
              </div>
            </section>
          ) : null}

          <section className="space-y-3 border-t border-slate-200 dark:border-slate-800 pt-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                  Automatic location evidence
                </h3>
                <p className="mt-1 text-[10px] text-slate-500 dark:text-slate-400">
                  The location is refreshed again when you submit.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={() => void captureLocation().catch(() => undefined)}
                disabled={locationState === "capturing" || submitting}
              >
                <LocateFixed className="size-4" />
                <span className="whitespace-nowrap">Refresh</span>
              </Button>
            </div>
            <div
              className={`rounded-xl border p-4 ${
                locationState === "error"
                  ? "border-rose-300/60 bg-rose-50 dark:bg-rose-950/20"
                  : "border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30"
              }`}
            >
              {locationState === "capturing" ? (
                <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                  <Clock className="size-4 animate-pulse" />
                  Capturing precise location and resolving the address…
                </div>
              ) : capturedLocation ? (
                <div className="flex items-start gap-3">
                  <MapPin className="mt-0.5 size-4 shrink-0 text-(--frappe-primary)" />
                  <div>
                    <p className="font-semibold leading-relaxed text-slate-700 dark:text-slate-200">
                      {capturedLocation.address}
                    </p>
                    <p className="mt-1 text-[10px] text-slate-500 dark:text-slate-400">
                      Preview captured{" "}
                      {formatDateTime(capturedLocation.previewCapturedAt)}
                      {capturedLocation.accuracy !== undefined
                        ? ` · ±${Math.round(capturedLocation.accuracy)} m`
                        : ""}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                  <LocateFixed className="size-4" />
                  Allow location access to submit this report.
                </div>
              )}
            </div>
          </section>

          <div className="flex items-center justify-end gap-2 border-t border-slate-200 dark:border-slate-800 pt-5">
            <Button
              type="button"
              variant="outline"
              disabled={submitting}
              onClick={() => setShowAddModal(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={submitting || locationState === "capturing"}
            >
              <Send className="size-4" />
              <span className="whitespace-nowrap">
                {submitting ? "Capturing and submitting…" : "Submit report"}
              </span>
            </Button>
          </div>
        </form>
      </WorkspaceDialogLayer>
    </div>
  );
}

function DynamicField({
  field,
  value,
  onChange,
}: {
  field: WorkReportField;
  value: string | boolean | undefined;
  onChange: (value: string | boolean) => void;
}) {
  if (field.type === "BOOLEAN") {
    return (
      <label className="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-800 p-3 text-xs text-slate-700 dark:text-slate-200">
        <input
          type="checkbox"
          checked={value === true}
          onChange={(event) => onChange(event.target.checked)}
          className="accent-(--frappe-primary)"
        />
        {field.label}
        {field.required ? <span aria-hidden="true">*</span> : null}
      </label>
    );
  }

  if (field.type === "TEXTAREA") {
    return (
      <div className="md:col-span-2">
        <FormField label={field.label} required={field.required}>
          <textarea
            value={typeof value === "string" ? value : ""}
            onChange={(event) => onChange(event.target.value)}
            className={`min-h-24 ${textareaClass}`}
          />
        </FormField>
      </div>
    );
  }

  if (field.type === "SELECT") {
    const options = Array.isArray(field.options)
      ? field.options.filter(
          (option): option is string => typeof option === "string",
        )
      : [];
    return (
      <FormField label={field.label} required={field.required}>
        <NativeSelect
          value={typeof value === "string" ? value : ""}
          onChange={(event) => onChange(event.target.value)}
          className={selectClass}
        >
          <option value="">Select…</option>
          {options.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </NativeSelect>
      </FormField>
    );
  }

  if (field.type === "DATE") {
    return (
      <FormField label={field.label} required={field.required}>
        <DateInput
          value={typeof value === "string" ? value : ""}
          onChange={(event) => onChange(event.target.value)}
        />
      </FormField>
    );
  }

  return (
    <FormField label={field.label} required={field.required}>
      <input
        type={field.type === "NUMBER" ? "number" : "text"}
        value={typeof value === "string" ? value : ""}
        onChange={(event) => onChange(event.target.value)}
        className={inputClass}
      />
    </FormField>
  );
}

function FormField({
  label,
  required = false,
  children,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className="flex min-w-0 flex-col gap-1 font-bold text-slate-500 dark:text-slate-400">
      <span>
        {label}
        {required ? <span aria-hidden="true"> *</span> : null}
      </span>
      {children}
    </label>
  );
}

function Metadata({
  label,
  value,
  centered = false,
}: {
  label: string;
  value: React.ReactNode;
  centered?: boolean;
}) {
  return (
    <div className={centered ? "text-center" : ""}>
      <span className="block text-[9.5px] font-bold uppercase text-slate-400 dark:text-slate-500">
        {label}
      </span>
      <span className="mt-1 block font-semibold leading-relaxed text-slate-800 dark:text-slate-100">
        {value}
      </span>
    </div>
  );
}

function ReportStatusIcon({ status }: { status: WorkReportStatus }) {
  if (status === "APPROVED") {
    return (
      <span title="Approved">
        <Check className="size-4 text-emerald-500" />
      </span>
    );
  }
  if (status === "REJECTED") {
    return (
      <span title="Rejected">
        <X className="size-4 text-rose-500" />
      </span>
    );
  }
  return (
    <span title="Pending approval">
      <Clock className="size-4 text-amber-500" />
    </span>
  );
}

function statusClass(status: WorkReportStatus) {
  if (status === "APPROVED") {
    return "border-emerald-300 text-emerald-700 bg-emerald-50 dark:border-emerald-800 dark:text-emerald-400 dark:bg-emerald-950/30";
  }
  if (status === "REJECTED") {
    return "border-rose-300 text-rose-700 bg-rose-50 dark:border-rose-800 dark:text-rose-400 dark:bg-rose-950/30";
  }
  return "border-amber-300 text-amber-700 bg-amber-50 dark:border-amber-800 dark:text-amber-400 dark:bg-amber-950/30";
}

function TimelineNode({
  tone,
  title,
  detail,
  time,
}: {
  tone: "neutral" | "success" | "danger" | "warning";
  title: string;
  detail: string;
  time: string;
}) {
  const toneClass =
    tone === "success"
      ? "bg-emerald-50 border-emerald-400 dark:bg-emerald-950/30"
      : tone === "danger"
        ? "bg-rose-50 border-rose-400 dark:bg-rose-950/30"
        : tone === "warning"
          ? "bg-amber-50 border-amber-400 dark:bg-amber-950/30"
          : "bg-slate-50 border-slate-300 dark:bg-slate-800/40 dark:border-slate-700";
  return (
    <div className="relative">
      <div
        className={`absolute -left-7.5 top-1 size-3.5 rounded-full border-2 ${toneClass}`}
      />
      <p className="font-bold text-slate-800 dark:text-slate-100">{title}</p>
      <p className="mt-1 leading-relaxed text-slate-500 dark:text-slate-400">{detail}</p>
      <span className="mt-1 block text-[10px] text-slate-400 dark:text-slate-500">
        {formatDateTime(time)}
      </span>
    </div>
  );
}
