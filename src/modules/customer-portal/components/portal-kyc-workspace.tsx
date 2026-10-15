"use client";

import { useDeferredValue, useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  FolderKanban,
  Search,
  UploadCloud,
} from "lucide-react";
import { toast } from "@/modules/notifications/client";
import {
  RequirementDocumentCard,
  UploadedWorkflowDocumentCard,
  type WorkflowDocumentRequirement,
  type WorkflowDocumentVersion,
} from "@/modules/cha/components";
import { FileUploadField } from "@/components/forms/file-upload/file-upload-field";
import { WorkspaceDialog } from "@/components/layout/workspace-dialog";
import {
  CustomerPortalMetrics,
  CustomerPortalPage,
  CustomerPortalPageHeader,
} from "@/components/monolith";
import { WorkspaceMetric } from "@/components/layout/workspace";
import type {
  PortalDocumentRequirementSummary,
  PortalShipmentSummary,
} from "@/modules/customer-portal/types";

type PortalKycWorkspaceProps = {
  shipments: PortalShipmentSummary[];
  kycUploadsAllowed: boolean;
};

type ShipmentDocumentRequirement = PortalDocumentRequirementSummary & {
  jobId: string;
  jobNumber: string;
  shipmentTitle: string;
  currentStage: string;
  clearanceType: string;
  shipmentType: string;
};

type UploadTarget = {
  jobId: string;
  jobNumber: string;
  requirement: ShipmentDocumentRequirement;
};

type FilterMode = "all" | "pending" | "uploaded" | "exceptions";
type SubmissionActionState = {
  jobId: string;
  requirementId: string;
  action: "confirm";
} | null;

type ShipmentGroup = {
  shipment: PortalShipmentSummary;
  requirements: ShipmentDocumentRequirement[];
  pendingCount: number;
  uploadedCount: number;
  exceptionCount: number;
  totalCount: number;
  completedCount: number;
  uploadLocked: boolean;
};

type ShipmentRequirementCategoryGroup = {
  categoryName: string;
  requirements: ShipmentDocumentRequirement[];
};

const FIELD_CLASSES =
  "w-full px-3 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-900/40 focus:border-indigo-300 dark:focus:border-indigo-700 disabled:opacity-60 disabled:cursor-not-allowed";

function getRequirementStatus(requirement: PortalDocumentRequirementSummary) {
  const submissionStatus = requirement.customerSubmissions[0]?.status;
  if (requirement.status === "NOT_AVAILABLE" || requirement.exception) {
    return "NOT_AVAILABLE";
  }
  return submissionStatus ?? "PENDING";
}

function mapToWorkflowRequirement(
  requirement: ShipmentDocumentRequirement,
): WorkflowDocumentRequirement {
  const status = getRequirementStatus(requirement);

  return {
    id: requirement.id,
    name: requirement.name,
    status,
    isMandatory: requirement.isMandatory,
    category:
      requirement.category ??
      requirement.requirementItem?.category?.name ??
      null,
    requirementItem: requirement.requirementItem
      ? {
          description: requirement.requirementItem.description ?? null,
          requiresValidityDate:
            requirement.requirementItem.requiresValidityDate ?? false,
          category: requirement.requirementItem.category ?? null,
        }
      : null,
    exception: requirement.exception
      ? {
          reason: requirement.exception.reason ?? null,
          createdAt: requirement.exception.createdAt ?? null,
          user: requirement.exception.user ?? null,
        }
      : null,
    versions: [],
  };
}

function mapToWorkflowVersion(
  requirement: ShipmentDocumentRequirement,
): WorkflowDocumentVersion | null {
  const version = requirement.customerSubmissions[0]?.versions[0];
  if (!version) return null;

  return {
    id: version.id,
    fileName: version.fileName || requirement.name,
    mimeType: version.mimeType ?? "application/octet-stream",
    sizeBytes: version.sizeBytes ?? null,
    uploadedAt: version.uploadedAt ?? null,
    source: version.source ?? "DOCUMENTS_PAGE",
    validityDate: version.validityDate ? String(version.validityDate) : null,
  };
}

function getRequirementCategoryName(requirement: ShipmentDocumentRequirement) {
  return (
    requirement.requirementItem?.category?.name ||
    requirement.category ||
    "General Documents"
  );
}

function groupRequirementsByCategory(
  requirements: ShipmentDocumentRequirement[],
): ShipmentRequirementCategoryGroup[] {
  const grouped = new Map<string, ShipmentDocumentRequirement[]>();

  for (const requirement of requirements) {
    const categoryName = getRequirementCategoryName(requirement);
    if (!grouped.has(categoryName)) {
      grouped.set(categoryName, []);
    }
    grouped.get(categoryName)?.push(requirement);
  }

  return Array.from(grouped.entries())
    .map(([categoryName, items]) => ({
      categoryName,
      requirements: [...items].sort((left, right) =>
        left.name.localeCompare(right.name),
      ),
    }))
    .sort((left, right) => left.categoryName.localeCompare(right.categoryName));
}

function buildShipmentRequirements(
  shipments: PortalShipmentSummary[],
): ShipmentGroup[] {
  return shipments
    .filter((shipment) => shipment.scope !== "completed")
    .map((shipment) => {
      const requirements = shipment.documentRequirements.map((requirement) => ({
        ...requirement,
        jobId: shipment.id,
        jobNumber: shipment.jobNumber,
        shipmentTitle:
          shipment.customerRef || shipment.title || shipment.jobNumber,
        currentStage: shipment.currentStage,
        clearanceType: shipment.clearanceType,
        shipmentType: shipment.shipmentType,
      }));

      const pendingCount = requirements.filter((requirement) => {
        const status = getRequirementStatus(requirement);
        return (
          status === "PENDING" ||
          status === "REUPLOAD_REQUIRED" ||
          status === "CLARIFICATION_REQUIRED" ||
          status === "REJECTED"
        );
      }).length;
      const uploadedCount = requirements.filter((requirement) => {
        const status = getRequirementStatus(requirement);
        return (
          status === "UPLOADED" ||
          status === "UNDER_REVIEW" ||
          status === "ACCEPTED"
        );
      }).length;
      const exceptionCount = requirements.filter(
        (requirement) => getRequirementStatus(requirement) === "NOT_AVAILABLE",
      ).length;
      const totalCount = requirements.length;
      const completedCount = uploadedCount + exceptionCount;

      return {
        shipment,
        requirements,
        pendingCount,
        uploadedCount,
        exceptionCount,
        totalCount,
        completedCount,
        uploadLocked: pendingCount === 0,
      };
    })
    .filter((group) => group.requirements.length > 0);
}

export function PortalKycWorkspace({
  shipments,
  kycUploadsAllowed,
}: PortalKycWorkspaceProps) {
  const [shipmentSubmissionOverrides, setShipmentSubmissionOverrides] =
    useState<
      Record<
        string,
        PortalDocumentRequirementSummary["customerSubmissions"][number]
      >
    >({});
  const [search, setSearch] = useState("");
  const [filterMode, setFilterMode] = useState<FilterMode>("all");
  const [uploadTarget, setUploadTarget] = useState<UploadTarget | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [comment, setComment] = useState("");
  const [uploading, setUploading] = useState(false);
  const [submissionActionState, setSubmissionActionState] =
    useState<SubmissionActionState>(null);
  const [expandedShipmentId, setExpandedShipmentId] = useState<string | null>(
    null,
  );
  const deferredSearch = useDeferredValue(search.trim().toLowerCase());

  const liveShipments = useMemo(
    () =>
      shipments.map((shipment) => ({
        ...shipment,
        documentRequirements: shipment.documentRequirements.map(
          (requirement) => {
            const overrideKey = `${shipment.id}:${requirement.id}`;
            const override = shipmentSubmissionOverrides[overrideKey];
            if (!override) {
              return requirement;
            }
            return {
              ...requirement,
              customerSubmissions: [override],
            };
          },
        ),
      })),
    [shipmentSubmissionOverrides, shipments],
  );

  const groupedShipments = useMemo(
    () => buildShipmentRequirements(liveShipments),
    [liveShipments],
  );

  const updateShipmentRequirementSubmission = (params: {
    jobId: string;
    requirementId: string;
    submission: PortalDocumentRequirementSummary["customerSubmissions"][number];
  }) => {
    setShipmentSubmissionOverrides((current) => ({
      ...current,
      [`${params.jobId}:${params.requirementId}`]: params.submission,
    }));
  };

  const filteredShipments = useMemo(() => {
    return groupedShipments
      .map((group) => {
        const requirements = group.requirements.filter((requirement) => {
          const status = getRequirementStatus(requirement);
          const matchesSearch =
            deferredSearch.length === 0 ||
            requirement.name.toLowerCase().includes(deferredSearch) ||
            requirement.jobNumber.toLowerCase().includes(deferredSearch) ||
            requirement.shipmentTitle.toLowerCase().includes(deferredSearch);

          const matchesFilter =
            filterMode === "all" ||
            (filterMode === "pending" &&
              (status === "PENDING" ||
                status === "REUPLOAD_REQUIRED" ||
                status === "CLARIFICATION_REQUIRED" ||
                status === "REJECTED")) ||
            (filterMode === "uploaded" &&
              (status === "UPLOADED" ||
                status === "UNDER_REVIEW" ||
                status === "ACCEPTED")) ||
            (filterMode === "exceptions" && status === "NOT_AVAILABLE");

          return matchesSearch && matchesFilter;
        });

        return {
          ...group,
          requirements,
        };
      })
      .filter((group) => group.requirements.length > 0);
  }, [deferredSearch, filterMode, groupedShipments]);

  const totalPending = groupedShipments.reduce(
    (sum, group) => sum + group.pendingCount,
    0,
  );
  const totalUploaded = groupedShipments.reduce(
    (sum, group) => sum + group.uploadedCount,
    0,
  );
  const totalExceptions = groupedShipments.reduce(
    (sum, group) => sum + group.exceptionCount,
    0,
  );

  const handleUploadSubmit = async () => {
    if (!uploadTarget || !selectedFile) {
      toast.error("Choose a file before uploading.");
      return;
    }

    setUploading(true);
    const formData = new FormData();
    formData.set("jobId", uploadTarget.jobId);
    formData.set("requirementId", uploadTarget.requirement.id);
    formData.set("comment", comment);
    formData.set("file", selectedFile);

    try {
      const response = await fetch("/api/customer-portal/documents/upload", {
        method: "POST",
        body: formData,
      });
      const json = await response.json();
      if (!json.ok) {
        throw new Error(json.error || "Upload failed");
      }
      updateShipmentRequirementSubmission({
        jobId: uploadTarget.jobId,
        requirementId: uploadTarget.requirement.id,
        submission: json.data,
      });
      toast.success(`${uploadTarget.requirement.name} uploaded successfully.`);
      setUploadTarget(null);
      setSelectedFile(null);
      setComment("");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const handleConfirmUpload = async (
    requirement: ShipmentDocumentRequirement,
  ) => {
    setSubmissionActionState({
      jobId: requirement.jobId,
      requirementId: requirement.id,
      action: "confirm",
    });

    try {
      const response = await fetch("/api/customer-portal/documents/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobId: requirement.jobId,
          requirementId: requirement.id,
        }),
      });
      const json = await response.json();
      if (!json.ok) {
        throw new Error(
          json.error || "Unable to send document for verification.",
        );
      }
      updateShipmentRequirementSubmission({
        jobId: requirement.jobId,
        requirementId: requirement.id,
        submission: json.data,
      });
      toast.success(
        `${requirement.name} sent to the CHA team for verification.`,
      );
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to confirm upload.",
      );
    } finally {
      setSubmissionActionState(null);
    }
  };

  const toggleShipment = (shipmentId: string) => {
    setExpandedShipmentId((current) =>
      current === shipmentId ? null : shipmentId,
    );
  };

  return (
    <CustomerPortalPage>
      <CustomerPortalPageHeader
        eyebrow="Shipment-wise document workspace"
        title="KYC & Compliance Vault"
        description="Review shipments in a compact list, track document completion at a glance, and open only the file set you want to work on."
        icon={<FolderKanban size={22} />}
      />

      <CustomerPortalMetrics>
        <WorkspaceMetric
          label="Pending"
          value={totalPending}
          detail="Customer action required"
        />
        <WorkspaceMetric
          label="Uploaded"
          value={totalUploaded}
          detail="Files already on record"
        />
        <WorkspaceMetric
          label="N/A / Exempt"
          value={totalExceptions}
          detail="Visible internal handling"
        />
      </CustomerPortalMetrics>

      <section className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative min-w-0 flex-1 lg:max-w-md">
            <Search
              size={16}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500"
            />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by shipment or document name"
              className={`pl-10 ${FIELD_CLASSES}`}
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {[
              { key: "all", label: "All Documents" },
              { key: "pending", label: "Pending" },
              { key: "uploaded", label: "Uploaded" },
              { key: "exceptions", label: "N/A / Exempt" },
            ].map((item) => {
              const isActive = filterMode === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setFilterMode(item.key as FilterMode)}
                  className={
                    isActive
                      ? "py-1.5 px-3 bg-gradient-to-r from-indigo-600 via-indigo-700 to-indigo-600 text-white font-semibold text-xs rounded-lg shadow-lg shadow-indigo-600/25 transition-all"
                      : "py-1.5 px-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-xs rounded-lg transition-all"
                  }
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        {!kycUploadsAllowed ? (
          <div className="mt-4 rounded-xl border border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/40 p-4 text-sm text-amber-700 dark:text-amber-300">
            Uploads are currently disabled for this customer by the CHA
            operations team.
          </div>
        ) : null}
      </section>

      {filteredShipments.length === 0 ? (
        <section className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 text-center shadow-xs">
          <UploadCloud className="mx-auto size-10 text-indigo-500 dark:text-indigo-400 opacity-60" />
          <h3 className="mt-4 text-sm font-bold text-slate-900 dark:text-slate-100">
            No matching shipments
          </h3>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            Try another search term or switch filters to view shipment
            requirements.
          </p>
        </section>
      ) : (
        <section className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs">
          <div className="space-y-0">
            {filteredShipments.map((group) => {
              const isExpanded = expandedShipmentId === group.shipment.id;
              const uploadsDisabled = !kycUploadsAllowed || group.uploadLocked;
              const categoryGroups = groupRequirementsByCategory(
                group.requirements,
              );

              return (
                <div
                  key={group.shipment.id}
                  className="border-b border-slate-100 dark:border-slate-800 p-4 last:border-b-0 sm:p-5"
                >
                  <button
                    type="button"
                    onClick={() => toggleShipment(group.shipment.id)}
                    className="w-full rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 p-4 text-left transition-colors hover:bg-white dark:hover:bg-slate-900 hover:border-indigo-300 dark:hover:border-indigo-700"
                  >
                    <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
                      <div className="flex items-start gap-3">
                        <span className="mt-1 flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400">
                          {isExpanded ? (
                            <ChevronDown size={18} />
                          ) : (
                            <ChevronRight size={18} />
                          )}
                        </span>
                        <div className="min-w-0 space-y-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-[11px] font-bold tracking-widest text-indigo-600 dark:text-indigo-400 uppercase">
                              {group.shipment.jobNumber}
                            </p>
                            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold border bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-transparent">
                              {group.shipment.currentStage.toUpperCase()}
                            </span>
                            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold border bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-transparent">
                              {group.shipment.clearanceType.toUpperCase()}
                            </span>
                            {group.uploadLocked ? (
                              <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold border bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900">
                                PREVIEW ONLY
                              </span>
                            ) : null}
                          </div>
                          <div className="min-w-0">
                            <h3 className="text-sm font-bold truncate text-slate-900 dark:text-slate-100">
                              {group.shipment.customerRef ||
                                group.shipment.title ||
                                group.shipment.jobNumber}
                            </h3>
                            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                              {group.shipment.shipmentType} •{" "}
                              {group.shipment.contactName ||
                                "Assigned coordinator visible in shipment view"}
                            </p>
                          </div>
                          <div className="flex flex-wrap items-center gap-3 text-sm">
                            <span className="rounded-full bg-indigo-50 dark:bg-indigo-500/10 px-3 py-1 font-semibold text-indigo-700 dark:text-indigo-400">
                              <span className="font-mono">
                                {group.uploadedCount}
                              </span>{" "}
                              /{" "}
                              <span className="font-mono">
                                {group.totalCount}
                              </span>{" "}
                              documents uploaded
                            </span>
                            <span className="text-slate-500 dark:text-slate-400">
                              Pending{" "}
                              <span className="font-mono text-slate-900 dark:text-slate-100">
                                {group.pendingCount}
                              </span>
                            </span>
                            <span className="text-slate-500 dark:text-slate-400">
                              N/A / Exempt{" "}
                              <span className="font-mono text-slate-900 dark:text-slate-100">
                                {group.exceptionCount}
                              </span>
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 xl:justify-end">
                        <div className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3">
                          <p className="text-[11px] font-bold tracking-widest text-slate-500 dark:text-slate-400 uppercase">
                            Completion
                          </p>
                          <p className="mt-1 font-mono font-bold text-lg text-slate-900 dark:text-slate-100">
                            {group.completedCount}/{group.totalCount}
                          </p>
                        </div>
                        <div className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3">
                          <p className="text-[11px] font-bold tracking-widest text-slate-500 dark:text-slate-400 uppercase">
                            Shipment File
                          </p>
                          <Link
                            href={`/customer-portal/shipments/${group.shipment.id}?tab=documents`}
                            className="mt-2 inline-flex items-center justify-center py-1.5 px-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-xs rounded-lg transition-all"
                          >
                            Open shipment file
                          </Link>
                        </div>
                      </div>
                    </div>
                  </button>

                  {isExpanded ? (
                    <div className="mt-4 space-y-4">
                      {group.uploadLocked ? (
                        <div className="rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/40 p-4 text-sm text-slate-900 dark:text-slate-100">
                          All required documentation for this shipment is
                          already completed. You can preview files here, and
                          upload actions are locked.
                        </div>
                      ) : null}

                      <div className="space-y-5">
                        {categoryGroups.map((categoryGroup) => (
                          <section
                            key={`${group.shipment.id}-${categoryGroup.categoryName}`}
                            className="space-y-4 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs"
                          >
                            <div className="space-y-1 border-b border-slate-100 dark:border-slate-800 pb-4">
                              <p className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                                {categoryGroup.categoryName}
                              </p>
                              <p className="text-sm text-slate-500 dark:text-slate-400">
                                {categoryGroup.requirements.length} requirement
                                {categoryGroup.requirements.length === 1
                                  ? ""
                                  : "s"}{" "}
                                in this category.
                              </p>
                            </div>

                            <div className="grid gap-4 xl:grid-cols-2">
                              {categoryGroup.requirements.map((requirement) => {
                                const workflowRequirement =
                                  mapToWorkflowRequirement(requirement);
                                const workflowVersion =
                                  mapToWorkflowVersion(requirement);
                                const status =
                                  getRequirementStatus(requirement);
                                const submission =
                                  requirement.customerSubmissions[0];
                                const isConfirming =
                                  submissionActionState?.jobId ===
                                    requirement.jobId &&
                                  submissionActionState?.requirementId ===
                                    requirement.id &&
                                  submissionActionState.action === "confirm";

                                if (workflowVersion) {
                                  return (
                                    <UploadedWorkflowDocumentCard
                                      key={requirement.id}
                                      requirement={workflowRequirement}
                                      version={workflowVersion}
                                      loadingKey={
                                        uploading &&
                                        uploadTarget?.requirement.id ===
                                          requirement.id
                                          ? `doc-${requirement.id}`
                                          : null
                                      }
                                      currentUserId=""
                                      canDelete={false}
                                      showDeleteAction={false}
                                      showExceptionActions={false}
                                      uploadDisabled={uploadsDisabled}
                                      statusOverride={status}
                                      uploadButtonLabel={
                                        group.uploadLocked
                                          ? "Upload Complete"
                                          : status === "REJECTED" ||
                                              status === "REUPLOAD_REQUIRED"
                                            ? "Upload Corrected File"
                                            : "Upload Revision"
                                      }
                                      helperContent={
                                        status === "UPLOADED" ? (
                                          <div className="space-y-1.5">
                                            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                                              Verify this upload before CHA
                                              review
                                            </p>
                                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                              Confirm it if everything looks
                                              correct, or upload a corrected
                                              file from the same card.
                                            </p>
                                          </div>
                                        ) : status === "UNDER_REVIEW" ? (
                                          <div className="space-y-1.5">
                                            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                                              Submitted for verification
                                            </p>
                                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                              The CHA team is reviewing this
                                              file now. You can still preview it
                                              from this card.
                                            </p>
                                          </div>
                                        ) : submission?.reviewerComment ? (
                                          <div className="space-y-1.5">
                                            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                                              Review feedback
                                            </p>
                                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                              {submission.reviewerComment}
                                            </p>
                                          </div>
                                        ) : submission?.customerComment ? (
                                          <div className="space-y-1.5">
                                            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                                              Your upload note
                                            </p>
                                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                              {submission.customerComment}
                                            </p>
                                          </div>
                                        ) : null
                                      }
                                      footerActions={
                                        status === "UPLOADED" &&
                                        !uploadsDisabled ? (
                                          <button
                                            type="button"
                                            disabled={uploading || isConfirming}
                                            onClick={() =>
                                              void handleConfirmUpload(
                                                requirement,
                                              )
                                            }
                                            className="inline-flex items-center gap-2 py-1.5 px-3 bg-gradient-to-r from-indigo-600 via-indigo-700 to-indigo-600 hover:from-indigo-700 hover:to-indigo-800 text-white font-semibold text-xs rounded-lg shadow-lg shadow-indigo-600/25 transition-all active:scale-[0.99] disabled:opacity-60"
                                          >
                                            <CheckCircle2 size={14} />
                                            {isConfirming
                                              ? "Sending..."
                                              : "Confirm & Send"}
                                          </button>
                                        ) : null
                                      }
                                      onPreview={() =>
                                        window.open(
                                          `/api/customer-portal/document-versions/${workflowVersion.id}`,
                                          "_blank",
                                          "noopener,noreferrer",
                                        )
                                      }
                                      onDelete={() => undefined}
                                      onDeclareExemption={() => undefined}
                                      onMarkNa={() => undefined}
                                      onUpload={() =>
                                        !kycUploadsAllowed
                                          ? toast.error(
                                              "Uploads are disabled for this customer.",
                                            )
                                          : group.uploadLocked
                                            ? toast.error(
                                                "All documentation for this shipment is already completed.",
                                              )
                                            : setUploadTarget({
                                                jobId: requirement.jobId,
                                                jobNumber:
                                                  requirement.jobNumber,
                                                requirement,
                                              })
                                      }
                                    />
                                  );
                                }

                                return (
                                  <RequirementDocumentCard
                                    key={requirement.id}
                                    requirement={workflowRequirement}
                                    loadingKey={
                                      uploading &&
                                      uploadTarget?.requirement.id ===
                                        requirement.id
                                        ? `doc-${requirement.id}`
                                        : null
                                    }
                                    showExceptionActions={false}
                                    hideUploadWhenExempted={true}
                                    uploadDisabled={uploadsDisabled}
                                    uploadButtonLabel={
                                      group.uploadLocked
                                        ? "Upload Complete"
                                        : "Upload File"
                                    }
                                    onUndo={() => undefined}
                                    onDeclareExemption={() => undefined}
                                    onMarkNa={() => undefined}
                                    onUpload={() =>
                                      !kycUploadsAllowed
                                        ? toast.error(
                                            "Uploads are disabled for this customer.",
                                          )
                                        : group.uploadLocked
                                          ? toast.error(
                                              "All documentation for this shipment is already completed.",
                                            )
                                          : setUploadTarget({
                                              jobId: requirement.jobId,
                                              jobNumber: requirement.jobNumber,
                                              requirement,
                                            })
                                    }
                                  />
                                );
                              })}
                            </div>
                          </section>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </section>
      )}

      <WorkspaceDialog
        open={Boolean(uploadTarget)}
        onClose={() => {
          if (uploading) return;
          setUploadTarget(null);
          setSelectedFile(null);
          setComment("");
        }}
        eyebrow="Document upload"
        title={
          uploadTarget
            ? `Upload ${uploadTarget.requirement.name}`
            : "Upload document"
        }
        description={
          uploadTarget
            ? `Shipment ${uploadTarget.jobNumber} • Use the same document workflow pattern as the CHA workspace.`
            : undefined
        }
        size="wide"
      >
        {uploadTarget ? (
          <div className="space-y-5">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 p-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-bold tracking-widest text-indigo-600 dark:text-indigo-400 uppercase">
                  {uploadTarget.jobNumber}
                </span>
                <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold border bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-transparent">
                  {uploadTarget.requirement.currentStage.toUpperCase()}
                </span>
              </div>
              <p className="mt-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                {uploadTarget.requirement.shipmentTitle}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {uploadTarget.requirement.clearanceType} •{" "}
                {uploadTarget.requirement.shipmentType}
              </p>
            </div>

            <FileUploadField
              id={`portal-kyc-upload-${uploadTarget.requirement.id}`}
              label="Upload Document"
              accept="application/pdf,image/jpeg,image/png,image/webp"
              helperText="PDF, JPG, PNG, and WebP are supported. Maximum upload size is 10 MB."
              triggerText={`Choose file for ${uploadTarget.requirement.name}`}
              uploading={uploading}
              uploadingLabel={`Uploading ${uploadTarget.requirement.name}...`}
              selectedFile={
                selectedFile
                  ? {
                      file: selectedFile,
                      name: selectedFile.name,
                      sizeBytes: selectedFile.size,
                      statusLabel: "Ready",
                    }
                  : null
              }
              onClear={() => setSelectedFile(null)}
              onInputChange={(event) =>
                setSelectedFile(event.target.files?.[0] ?? null)
              }
            />

            <div className="space-y-2">
              <label className="block text-[11px] font-bold tracking-widest text-slate-500 dark:text-slate-400 uppercase">
                Upload Remark
              </label>
              <input
                value={comment}
                onChange={(event) => setComment(event.target.value)}
                placeholder="Add an upload remark for the CHA team (optional)"
                className={FIELD_CLASSES}
              />
            </div>

            <div className="flex flex-wrap justify-end gap-3 border-t border-slate-100 dark:border-slate-800 pt-4">
              <button
                type="button"
                onClick={() => {
                  setUploadTarget(null);
                  setSelectedFile(null);
                  setComment("");
                }}
                disabled={uploading}
                className="py-2.5 px-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-sm rounded-xl transition-all disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleUploadSubmit}
                disabled={uploading || !selectedFile}
                className="py-2.5 px-4 bg-gradient-to-r from-indigo-600 via-indigo-700 to-indigo-600 hover:from-indigo-700 hover:to-indigo-800 text-white font-semibold text-sm rounded-xl shadow-lg shadow-indigo-600/25 transition-all active:scale-[0.99] disabled:opacity-60"
              >
                {uploading ? "Uploading..." : "Upload Document"}
              </button>
            </div>
          </div>
        ) : null}
      </WorkspaceDialog>
    </CustomerPortalPage>
  );
}
