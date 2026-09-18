"use client";

import { NativeSelect } from "@/components/ui/native-select";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "@/modules/notifications/client";
import { ChevronRight, Edit, Plus, Save, Search, ShieldCheck, Trash2, Truck, Users, Workflow, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  updateSettingsAction,
  createJobTypeAction,
  updateJobTypeManifestConfigAction,
  deleteJobTypeAction,
  createShipmentTypeAction,
  deleteShipmentTypeAction,
  createTeamGroupAction,
  deleteTeamGroupAction,
  upsertDocumentCategoryAction,
  deleteDocumentCategoryAction,
  upsertDocumentItemAction,
  deleteDocumentItemAction,
} from "@/modules/cha/actions";
import { setPortalFeatureFlagAction } from "@/modules/customer-portal/actions";

interface SettingsFormProps {
  initialSettings: {
    id: string;
    selfApprovalAllowed: boolean;
    managerApprovalPolicy: "ANY" | "ALL";
    jobCreatorRoles: string[];
    jobCreatorUsers: string[];
    expenseCategories: string[];
    jobNumberPrefix?: string;
    jobNumberNextNum?: number;
    portalUploadsEnabled: boolean;
  };
  availableRoles: string[];
  availableEmployees: { id: string; name: string }[];
  branches: { id: string; name: string; code: string }[];
  branchNumberingRules: {
    id: string;
    branchId: string;
    prefix: string;
    suffix: string | null;
    startingSequence: number;
    currentSequence: number;
    numberPadding: number;
    useFinancialYear: boolean;
    financialYearFormat: string | null;
    isActive: boolean;
  }[];
  jobTypes: {
    id: string;
    name: string;
    movementDirection: "IMPORT" | "EXPORT" | "BOTH" | "OTHER" | null;
    manifestRequirement: "IGM" | "EGM" | "BOTH" | "NONE" | "CUSTOM" | null;
    customManifestLabel: string | null;
    isManifestMandatory: boolean;
    manifestHelpText: string | null;
    isActive: boolean;
    filingFlowCategory: string | null;
  }[];
  shipmentTypes: { id: string; name: string; isActive: boolean }[];
  teamGroups: {
    id: string;
    name: string;
    memberIds: any;
  }[];
  documentCategories: {
    id: string;
    name: string;
    description: string | null;
    sortOrder: number;
    isActive: boolean;
    items: {
      id: string;
      categoryId: string;
      name: string;
      description: string | null;
      sortOrder: number;
      isRequiredDefault: boolean;
      isActive: boolean;
    }[];
  }[];
}

type SettingsTab = "overview" | "numbering" | "access" | "operations" | "taxonomy" | "teams" | "documents";
type BadgeTone = "success" | "danger" | "warning" | "accent" | "neutral";

const SETTINGS_TABS: { key: SettingsTab; label: string; description: string }[] = [
  { key: "overview", label: "Overview", description: "Health, counts, and quick links" },
  { key: "numbering", label: "Numbering", description: "Branch-wise job numbers" },
  { key: "access", label: "Access", description: "Creators and approvals" },
  { key: "operations", label: "Operations", description: "Expenses and workflows" },
  { key: "taxonomy", label: "Clearance Data", description: "Job and shipment types" },
  { key: "teams", label: "Teams", description: "Reusable work groups" },
  { key: "documents", label: "Documents", description: "Required document matrix" },
];

const cardClass =
  "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs";

const inputClass =
  "h-9 w-full min-w-0 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 outline-none focus:border-(--frappe-primary) focus:ring-2 focus:ring-(--frappe-primary-soft) disabled:opacity-60";

const selectClass =
  "h-9 w-full min-w-0 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 outline-none focus:border-(--frappe-primary) focus:ring-2 focus:ring-(--frappe-primary-soft) disabled:opacity-60";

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

function Badge({ tone, children }: { tone: BadgeTone; children: React.ReactNode }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[10px] font-bold whitespace-nowrap ${BADGE_TONE_CLASS[tone]}`}
    >
      {children}
    </span>
  );
}

function FieldLabel({ children }: { children: React.ReactNode }) {
  return (
    <span className="block text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">
      {children}
    </span>
  );
}

function Section({
  title,
  children,
  className = "",
}: {
  title: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`p-5 ${cardClass} ${className}`}>
      <h2 className="mb-4 text-sm font-bold text-slate-800 dark:text-slate-100">{title}</h2>
      {children}
    </div>
  );
}

export function SettingsForm({
  initialSettings,
  availableRoles,
  availableEmployees,
  branches,
  branchNumberingRules,
  jobTypes,
  shipmentTypes,
  teamGroups,
  documentCategories,
}: SettingsFormProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<SettingsTab>("overview");
  const [selfApprovalAllowed, setSelfApprovalAllowed] = useState(initialSettings.selfApprovalAllowed);
  const [managerApprovalPolicy, setManagerApprovalPolicy] = useState(initialSettings.managerApprovalPolicy);
  const [portalUploadsEnabled, setPortalUploadsEnabled] = useState(initialSettings.portalUploadsEnabled);
  const [jobCreatorRoles, setJobCreatorRoles] = useState<string[]>(initialSettings.jobCreatorRoles);
  const [jobCreatorUsers, setJobCreatorUsers] = useState<string[]>(initialSettings.jobCreatorUsers);
  const [expenseCategories, setExpenseCategories] = useState<string[]>(initialSettings.expenseCategories);
  const [categoryInput, setCategoryInput] = useState("");
  const [employeeSearch, setEmployeeSearch] = useState("");

  // Document Requirements State
  const [docCategories, setDocCategories] = useState(documentCategories || []);
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newCategoryDesc, setNewCategoryDesc] = useState("");
  const [newCategorySort, setNewCategorySort] = useState(1);
  const [newCategoryActive, setNewCategoryActive] = useState(true);

  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [editingCategoryName, setEditingCategoryName] = useState("");
  const [editingCategoryDesc, setEditingCategoryDesc] = useState("");
  const [editingCategorySort, setEditingCategorySort] = useState(1);
  const [editingCategoryActive, setEditingCategoryActive] = useState(true);

  const [addingItemCategoryId, setAddingItemCategoryId] = useState<string | null>(null);
  const [newItemName, setNewItemName] = useState("");
  const [newItemDesc, setNewItemDesc] = useState("");
  const [newItemSort, setNewItemSort] = useState(1);
  const [newItemRequired, setNewItemRequired] = useState(false);
  const [newItemActive, setNewItemActive] = useState(true);

  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editingItemName, setEditingItemName] = useState("");
  const [editingItemDesc, setEditingItemDesc] = useState("");
  const [editingItemSort, setEditingItemSort] = useState(1);
  const [editingItemRequired, setEditingItemRequired] = useState(false);
  const [editingItemActive, setEditingItemActive] = useState(true);

  const [jobNumberPrefix, setJobNumberPrefix] = useState(initialSettings.jobNumberPrefix || "CHA");
  const [jobNumberNextNum, setJobNumberNextNum] = useState(initialSettings.jobNumberNextNum || 1);
  const [jobTypesList, setJobTypesList] = useState(jobTypes || []);
  const [newJobTypeName, setNewJobTypeName] = useState("");
  const [newJobTypeMovementDirection, setNewJobTypeMovementDirection] = useState<"IMPORT" | "EXPORT" | "BOTH" | "OTHER">("IMPORT");
  const [newJobTypeManifestRequirement, setNewJobTypeManifestRequirement] = useState<"IGM" | "EGM" | "BOTH" | "NONE" | "CUSTOM">("IGM");
  const [newJobTypeCustomManifestLabel, setNewJobTypeCustomManifestLabel] = useState("");
  const [newJobTypeManifestMandatory, setNewJobTypeManifestMandatory] = useState(true);
  const [newJobTypeManifestHelpText, setNewJobTypeManifestHelpText] = useState("");
  const [addingJobType, setAddingJobType] = useState(false);
  const [savingJobTypeId, setSavingJobTypeId] = useState<string | null>(null);
  const [shipmentTypesList, setShipmentTypesList] = useState(shipmentTypes || []);
  const [newShipmentTypeName, setNewShipmentTypeName] = useState("");
  const [addingShipmentType, setAddingShipmentType] = useState(false);
  const [branchRules, setBranchRules] = useState(
    branches.map((branch) => {
      const existingRule = branchNumberingRules.find((rule) => rule.branchId === branch.id);
      return {
        branchId: branch.id,
        branchName: branch.name,
        branchCode: branch.code,
        prefix: existingRule?.prefix || `CHA-${branch.code.toUpperCase()}`,
        suffix: existingRule?.suffix || "",
        startingSequence: existingRule?.startingSequence || 1,
        currentSequence: existingRule?.currentSequence || 0,
        numberPadding: existingRule?.numberPadding || 4,
        useFinancialYear: existingRule?.useFinancialYear || false,
        financialYearFormat: existingRule?.financialYearFormat || "YYYY-YY",
        isActive: existingRule?.isActive ?? true,
      };
    }),
  );

  // Team Groups state and handlers
  const [teamGroupsList, setTeamGroupsList] = useState(teamGroups || []);
  const [newGroupName, setNewGroupName] = useState("");
  const [groupMembers, setGroupMembers] = useState<string[]>([]);
  const [addingGroup, setAddingGroup] = useState(false);
  const [groupMemberSearch, setGroupMemberSearch] = useState("");

  const parseJsonArray = (value: any): string[] => {
    if (!value) return [];
    if (typeof value === "string") {
      try {
        return JSON.parse(value);
      } catch {
        return [];
      }
    }
    if (Array.isArray(value)) {
      return value as string[];
    }
    return [];
  };

  const buildFinancialYearLabel = (format?: string | null) => {
    const now = new Date();
    const startYear = now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1;
    const endYear = startYear + 1;
    const normalized = (format || "YYYY-YY").toUpperCase();

    switch (normalized) {
      case "YYYY-YYYY":
        return `${startYear}-${endYear}`;
      case "YY-YY":
        return `${String(startYear).slice(-2)}-${String(endYear).slice(-2)}`;
      case "YYYYYY":
        return `${startYear}${String(endYear).slice(-2)}`;
      case "YYYY-YY":
      default:
        return `${startYear}-${String(endYear).slice(-2)}`;
    }
  };

  const updateBranchRule = (
    branchId: string,
    updates: Partial<(typeof branchRules)[number]>,
  ) => {
    setBranchRules((prev) =>
      prev.map((rule) => (rule.branchId === branchId ? { ...rule, ...updates } : rule)),
    );
  };

  const getBranchRulePreview = (rule: (typeof branchRules)[number]) => {
    const parts = [rule.prefix.trim()];
    if (rule.useFinancialYear) {
      parts.push(buildFinancialYearLabel(rule.financialYearFormat));
    }
    parts.push(String(Math.max(rule.currentSequence + 1, rule.startingSequence, 1)).padStart(Math.max(rule.numberPadding, 1), "0"));
    if (rule.suffix.trim()) {
      parts.push(rule.suffix.trim());
    }
    return parts.filter(Boolean).join("-");
  };

  const handleAddTeamGroup = async () => {
    const trimmed = newGroupName.trim();
    if (!trimmed) {
      toast.error("Please enter a group name.");
      return;
    }
    if (groupMembers.length === 0) {
      toast.error("Please select at least one team member.");
      return;
    }
    setAddingGroup(true);
    try {
      const res = await createTeamGroupAction(trimmed, groupMembers);
      if (res.ok) {
        setTeamGroupsList((prev) => [...prev, res.data]);
        setNewGroupName("");
        setGroupMembers([]);
        setGroupMemberSearch("");
        toast.success(`Team group '${trimmed}' added successfully.`);
      } else {
        toast.error(res.error || "Failed to add team group.");
      }
    } catch (err: any) {
      toast.error(err.message || "An error occurred.");
    } finally {
      setAddingGroup(false);
    }
  };

  const handleDeleteTeamGroup = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete the team group '${name}'?`)) return;
    try {
      const res = await deleteTeamGroupAction(id);
      if (res.ok) {
        setTeamGroupsList((prev) => prev.filter((g) => g.id !== id));
        toast.success(`Team group '${name}' deleted.`);
      } else {
        toast.error(res.error || "Failed to delete team group.");
      }
    } catch (err: any) {
      toast.error(err.message || "An error occurred.");
    }
  };

  const handleGroupMemberToggle = (userId: string) => {
    setGroupMembers((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
    );
  };

  const handleAddJobType = async () => {
    const trimmed = newJobTypeName.trim();
    if (!trimmed) return;
    setAddingJobType(true);
    try {
      const res = await createJobTypeAction({
        name: trimmed,
        movementDirection: newJobTypeMovementDirection,
        manifestRequirement: newJobTypeManifestRequirement,
        customManifestLabel: newJobTypeManifestRequirement === "CUSTOM" ? newJobTypeCustomManifestLabel : null,
        isManifestMandatory: newJobTypeManifestMandatory,
        manifestHelpText: newJobTypeManifestHelpText || null,
        isActive: true,
      });
      if (res.ok) {
        setJobTypesList((prev) => [...prev, res.data]);
        setNewJobTypeName("");
        setNewJobTypeMovementDirection("IMPORT");
        setNewJobTypeManifestRequirement("IGM");
        setNewJobTypeCustomManifestLabel("");
        setNewJobTypeManifestMandatory(true);
        setNewJobTypeManifestHelpText("");
        toast.success(`Clearance job type '${trimmed}' added.`);
      } else {
        toast.error(res.error || "Failed to add job type.");
      }
    } catch (err: any) {
      toast.error(err.message || "An error occurred.");
    } finally {
      setAddingJobType(false);
    }
  };

  const handleJobTypeFieldChange = (
    id: string,
    field:
      | "name"
      | "movementDirection"
      | "manifestRequirement"
      | "customManifestLabel"
      | "manifestHelpText"
      | "isManifestMandatory"
      | "isActive"
      | "filingFlowCategory",
    value: string | boolean | null,
  ) => {
    setJobTypesList((prev) =>
      prev.map((jt) =>
        jt.id === id
          ? {
              ...jt,
              [field]: value,
              ...(field === "manifestRequirement" && value !== "CUSTOM" ? { customManifestLabel: null } : {}),
            }
          : jt,
      ),
    );
  };

  const handleSaveJobType = async (jobType: (typeof jobTypesList)[number]) => {
    setSavingJobTypeId(jobType.id);
    try {
      const res = await updateJobTypeManifestConfigAction(jobType.id, {
        name: jobType.name,
        movementDirection: (jobType.movementDirection || "OTHER") as "IMPORT" | "EXPORT" | "BOTH" | "OTHER",
        manifestRequirement: (jobType.manifestRequirement || "NONE") as "IGM" | "EGM" | "BOTH" | "NONE" | "CUSTOM",
        customManifestLabel: jobType.customManifestLabel,
        isManifestMandatory: jobType.isManifestMandatory,
        manifestHelpText: jobType.manifestHelpText,
        isActive: jobType.isActive,
        filingFlowCategory: jobType.filingFlowCategory,
      });
      if (res.ok) {
        setJobTypesList((prev) => prev.map((jt) => (jt.id === jobType.id ? res.data : jt)));
        toast.success(`Clearance job type '${jobType.name}' updated.`);
      } else {
        toast.error(res.error || "Failed to update clearance job type.");
      }
    } catch (err: any) {
      toast.error(err.message || "An error occurred.");
    } finally {
      setSavingJobTypeId(null);
    }
  };

  const handleDeleteJobType = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete clearance job type '${name}'?`)) return;
    try {
      const res = await deleteJobTypeAction(id);
      if (res.ok) {
        setJobTypesList((prev) => prev.filter((jt) => jt.id !== id));
        toast.success(`Clearance job type '${name}' deleted.`);
      } else {
        toast.error(res.error || "Failed to delete job type.");
      }
    } catch (err: any) {
      toast.error(err.message || "An error occurred.");
    }
  };

  const handleAddShipmentType = async () => {
    const trimmed = newShipmentTypeName.trim();
    if (!trimmed) return;
    setAddingShipmentType(true);
    try {
      const res = await createShipmentTypeAction(trimmed);
      if (res.ok) {
        setShipmentTypesList((prev) => [...prev, res.data]);
        setNewShipmentTypeName("");
        toast.success(`Shipment type '${trimmed}' added.`);
      } else {
        toast.error(res.error || "Failed to add shipment type.");
      }
    } catch (err: any) {
      toast.error(err.message || "An error occurred.");
    } finally {
      setAddingShipmentType(false);
    }
  };

  const handleDeleteShipmentType = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete shipment type '${name}'?`)) return;
    try {
      const res = await deleteShipmentTypeAction(id);
      if (res.ok) {
        setShipmentTypesList((prev) => prev.filter((shipmentType) => shipmentType.id !== id));
        toast.success(`Shipment type '${name}' deleted.`);
      } else {
        toast.error(res.error || "Failed to delete shipment type.");
      }
    } catch (err: any) {
      toast.error(err.message || "An error occurred.");
    }
  };

  const handleRoleToggle = (role: string) => {
    setJobCreatorRoles((prev) =>
      prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role]
    );
  };

  const handleUserToggle = (userId: string) => {
    setJobCreatorUsers((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    if (expenseCategories.length === 0) {
      toast.error("At least one expense category is required.");
      setLoading(false);
      return;
    }

    try {
      const res = await updateSettingsAction({
        jobCreatorRoles,
        jobCreatorUsers,
        selfApprovalAllowed,
        managerApprovalPolicy,
        expenseCategories,
        jobNumberPrefix,
        jobNumberNextNum,
        branchNumberingRules: branchRules.map((rule) => ({
          branchId: rule.branchId,
          prefix: rule.prefix,
          suffix: rule.suffix,
          startingSequence: rule.startingSequence,
          currentSequence: rule.currentSequence,
          numberPadding: rule.numberPadding,
          useFinancialYear: rule.useFinancialYear,
          financialYearFormat: rule.financialYearFormat,
          isActive: rule.isActive,
        })),
      });

      const portalRes = await setPortalFeatureFlagAction("CUSTOMER_PORTAL_SHIPMENT_UPLOADS", portalUploadsEnabled);

      if (!res.ok) {
        toast.error(res.error || "Failed to update settings.");
        return;
      }
      if (!portalRes.ok) {
        toast.error(portalRes.error || "Failed to update customer portal uploads setting.");
        return;
      }

      toast.success("CHA operational settings updated successfully.");
      router.refresh();
    } catch (err: any) {
      toast.error(err.message || "An unexpected error occurred.");
    } finally {
      setLoading(false);
    }
  };

  const filteredEmployees = availableEmployees.filter((emp) =>
    emp.name.toLowerCase().includes(employeeSearch.toLowerCase())
  );

  const handleSaveCategory = async (id?: string) => {
    const name = id ? editingCategoryName.trim() : newCategoryName.trim();
    const description = id ? editingCategoryDesc.trim() : newCategoryDesc.trim();
    const sortOrder = id ? editingCategorySort : newCategorySort;
    const isActive = id ? editingCategoryActive : newCategoryActive;

    if (!name) {
      toast.error("Category name is required");
      return;
    }

    try {
      const res = await upsertDocumentCategoryAction({
        id,
        name,
        description: description || undefined,
        sortOrder,
        isActive,
      });

      if (res.ok) {
        toast.success(id ? "Category updated" : "Category created");
        if (id) {
          setDocCategories((prev) =>
            prev.map((cat) =>
              cat.id === id
                ? { ...cat, name, description: description || null, sortOrder, isActive }
                : cat
            )
          );
          setEditingCategoryId(null);
        } else {
          setDocCategories((prev) => [
            ...prev,
            { ...res.data, items: [] },
          ]);
          setNewCategoryName("");
          setNewCategoryDesc("");
          setNewCategorySort(docCategories.length + 2);
          setNewCategoryActive(true);
          setIsAddingCategory(false);
        }
        router.refresh();
      } else {
        toast.error(res.error || "Failed to save category");
      }
    } catch (err: any) {
      toast.error(err.message || "An error occurred");
    }
  };

  const handleDeleteCategory = async (id: string) => {
    if (!confirm("Are you sure you want to delete this category? All its requirement items will be deleted as well.")) {
      return;
    }
    try {
      const res = await deleteDocumentCategoryAction(id);
      if (res.ok) {
        toast.success("Category deleted");
        setDocCategories((prev) => prev.filter((cat) => cat.id !== id));
        router.refresh();
      } else {
        toast.error(res.error || "Failed to delete category");
      }
    } catch (err: any) {
      toast.error(err.message || "An error occurred");
    }
  };

  const handleSaveItem = async (categoryId: string, id?: string) => {
    const name = id ? editingItemName.trim() : newItemName.trim();
    const description = id ? editingItemDesc.trim() : newItemDesc.trim();
    const sortOrder = id ? editingItemSort : newItemSort;
    const isRequiredDefault = id ? editingItemRequired : newItemRequired;
    const isActive = id ? editingItemActive : newItemActive;

    if (!name) {
      toast.error("Item name is required");
      return;
    }

    try {
      const res = await upsertDocumentItemAction({
        id,
        categoryId,
        name,
        description: description || undefined,
        sortOrder,
        isRequiredDefault,
        isActive,
      });

      if (res.ok) {
        toast.success(id ? "Requirement updated" : "Requirement added");
        setDocCategories((prev) =>
          prev.map((cat) => {
            if (cat.id !== categoryId) return cat;
            if (id) {
              return {
                ...cat,
                items: cat.items.map((item) =>
                  item.id === id
                    ? { ...item, name, description: description || null, sortOrder, isRequiredDefault, isActive }
                    : item
                ),
              };
            } else {
              return {
                ...cat,
                items: [...cat.items, res.data].sort((a, b) => a.sortOrder - b.sortOrder),
              };
            }
          })
        );
        if (id) {
          setEditingItemId(null);
        } else {
          setNewItemName("");
          setNewItemDesc("");
          setNewItemSort(1);
          setNewItemRequired(false);
          setNewItemActive(true);
          setAddingItemCategoryId(null);
        }
        router.refresh();
      } else {
        toast.error(res.error || "Failed to save requirement");
      }
    } catch (err: any) {
      toast.error(err.message || "An error occurred");
    }
  };

  const handleDeleteItem = async (categoryId: string, id: string) => {
    if (!confirm("Are you sure you want to delete this requirement item?")) {
      return;
    }
    try {
      const res = await deleteDocumentItemAction(id);
      if (res.ok) {
        toast.success("Requirement item deleted");
        setDocCategories((prev) =>
          prev.map((cat) =>
            cat.id === categoryId
              ? { ...cat, items: cat.items.filter((item) => item.id !== id) }
              : cat
          )
        );
        router.refresh();
      } else {
        toast.error(res.error || "Failed to delete item");
      }
    } catch (err: any) {
      toast.error(err.message || "An error occurred");
    }
  };

  const activeShipmentTypesCount = shipmentTypesList.filter((item) => item.isActive !== false).length;
  const selectedEmployeeNames = jobCreatorUsers
    .map((userId) => availableEmployees.find((employee) => employee.id === userId)?.name)
    .filter(Boolean) as string[];

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-none space-y-5">
      <div className={`flex flex-wrap items-center justify-between gap-3 p-5 ${cardClass}`}>
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">
            CHA settings
          </span>
          <h1 className="mt-0.5 text-lg font-bold text-slate-800 dark:text-slate-100">Configuration</h1>
          <p className="mt-1 max-w-2xl text-xs text-slate-500 dark:text-slate-400">
            Control job numbering, access, expense workflows, clearance data, team groups and required-document rules for the CHA module.
          </p>
        </div>
        <Button type="submit" disabled={loading} className="w-full sm:w-auto">
          <Save size={16} />
          {loading ? "Saving..." : "Save Configuration"}
        </Button>
      </div>

      <div className="sticky top-0 z-20 grid w-full grid-cols-2 gap-2 py-1 backdrop-blur sm:grid-cols-3 lg:grid-cols-7">
        {SETTINGS_TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            title={`${tab.label} — ${tab.description}`}
            className={`flex min-h-12.5 min-w-0 items-center gap-2 rounded-xl border px-2.5 py-2 text-left transition-all ${
              activeTab === tab.key
                ? "border-(--frappe-primary) bg-(--frappe-primary-soft) text-(--frappe-primary-strong) shadow-xs"
                : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400 shadow-xs hover:border-(--frappe-primary)"
            }`}
          >
            <span className={`size-2 shrink-0 rounded-full ${activeTab === tab.key ? "bg-(--frappe-primary)" : "bg-slate-300 dark:bg-slate-600"}`} />
            <span className="block min-w-0 flex-1 truncate text-[11px] font-bold uppercase tracking-wide">{tab.label}</span>
          </button>
        ))}
      </div>

      {activeTab === "overview" ? (
        <section className="grid grid-cols-1 gap-4">
          <Section title="Configuration Health">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div className={`p-4 ${cardClass}`}>
                <FieldLabel>Job Creation</FieldLabel>
                <p className="mt-1 text-sm text-slate-800 dark:text-slate-100">
                  {jobCreatorRoles.length} role(s) and {jobCreatorUsers.length} user(s) can create CHA jobs.
                </p>
              </div>
              <div className={`p-4 ${cardClass}`}>
                <FieldLabel>Checklist Approval</FieldLabel>
                <p className="mt-1 text-sm text-slate-800 dark:text-slate-100">
                  {managerApprovalPolicy === "ANY" ? "Any assigned manager can approve." : "All assigned managers must approve."}
                </p>
              </div>
              <div className={`p-4 ${cardClass}`}>
                <FieldLabel>Expense Categories</FieldLabel>
                <p className="mt-1 text-sm text-slate-800 dark:text-slate-100">{expenseCategories.length} category option(s) available.</p>
              </div>
              <div className={`p-4 ${cardClass}`}>
                <FieldLabel>Shipment Types</FieldLabel>
                <p className="mt-1 text-sm text-slate-800 dark:text-slate-100">{activeShipmentTypesCount} active shipment type(s).</p>
              </div>
            </div>

            <div className={`mt-3 p-4 ${cardClass}`}>
              <div className="flex items-start gap-3">
                <ShieldCheck size={18} className="mt-0.5 text-(--frappe-primary)" />
                <div>
                  <p className="text-sm font-bold text-slate-800 dark:text-slate-100">Recommended setup order</p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Finish numbering, then clearance data, then document requirements. Access and team groups can be updated anytime.
                  </p>
                </div>
              </div>
            </div>
          </Section>

          <Section title="Related">
            <a
              href="/customer-portal"
              target="_blank"
              rel="noreferrer"
              className={`flex w-full items-center justify-between px-4 py-3 text-left transition-all hover:border-(--frappe-primary) ${cardClass}`}
            >
              <span>
                <span className="block text-sm font-bold text-slate-800 dark:text-slate-100">Customer Portal</span>
                <span className="block text-xs text-slate-500 dark:text-slate-400">Open the customer portal login &amp; shipment tracking dashboard</span>
              </span>
              <ChevronRight size={16} className="text-slate-400" />
            </a>
          </Section>
        </section>
      ) : null}

      {activeTab === "numbering" ? (
        <section className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,360px)_minmax(0,1fr)]">
          <Section title="Legacy Default">
            <div className="space-y-4">
              <label className="space-y-1.5">
                <FieldLabel>Default Prefix</FieldLabel>
                <input
                  type="text"
                  value={jobNumberPrefix}
                  onChange={(event) => setJobNumberPrefix(event.target.value)}
                  className={inputClass}
                  placeholder="CHA"
                />
              </label>
              <label className="space-y-1.5">
                <FieldLabel>Default Next Number</FieldLabel>
                <input
                  type="number"
                  min={1}
                  value={jobNumberNextNum}
                  onChange={(event) => setJobNumberNextNum(parseInt(event.target.value, 10) || 1)}
                  className={`${inputClass} font-mono`}
                />
              </label>
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 p-3 text-xs text-slate-500 dark:text-slate-400">
                Branch rules below are the primary numbering source. Legacy defaults are kept only for compatibility.
              </div>
            </div>
          </Section>

          <Section title="Branch Numbering Rules">
            <div className="grid grid-cols-1 gap-3 2xl:grid-cols-2">
              {branchRules.map((rule) => (
                <div key={rule.branchId} className={`p-4 ${cardClass}`}>
                  <div className="mb-3 flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-bold text-slate-800 dark:text-slate-100">{rule.branchName}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">Code: {rule.branchCode}</p>
                    </div>
                    <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-200">
                      <input
                        type="checkbox"
                        checked={rule.isActive}
                        onChange={(event) => updateBranchRule(rule.branchId, { isActive: event.target.checked })}
                        className="size-4 rounded border-slate-300 dark:border-slate-600 accent-(--frappe-primary)"
                      />
                      Active
                    </label>
                  </div>
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                    <label className="space-y-1.5">
                      <FieldLabel>Prefix</FieldLabel>
                      <input type="text" value={rule.prefix} onChange={(event) => updateBranchRule(rule.branchId, { prefix: event.target.value })} className={inputClass} />
                    </label>
                    <label className="space-y-1.5">
                      <FieldLabel>Suffix</FieldLabel>
                      <input type="text" value={rule.suffix} onChange={(event) => updateBranchRule(rule.branchId, { suffix: event.target.value })} className={inputClass} placeholder="Optional" />
                    </label>
                    <label className="space-y-1.5">
                      <FieldLabel>Padding</FieldLabel>
                      <input type="number" min={1} value={rule.numberPadding} onChange={(event) => updateBranchRule(rule.branchId, { numberPadding: parseInt(event.target.value, 10) || 1 })} className={`${inputClass} font-mono`} />
                    </label>
                    <label className="space-y-1.5">
                      <FieldLabel>Start</FieldLabel>
                      <input type="number" min={1} value={rule.startingSequence} onChange={(event) => updateBranchRule(rule.branchId, { startingSequence: parseInt(event.target.value, 10) || 1 })} className={`${inputClass} font-mono`} />
                    </label>
                    <label className="space-y-1.5">
                      <FieldLabel>Current</FieldLabel>
                      <input type="number" min={0} value={rule.currentSequence} onChange={(event) => updateBranchRule(rule.branchId, { currentSequence: parseInt(event.target.value, 10) || 0 })} className={`${inputClass} font-mono`} />
                    </label>
                    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 p-3">
                      <FieldLabel>Next Preview</FieldLabel>
                      <p className="mt-1 break-all font-mono text-sm text-slate-800 dark:text-slate-100">{getBranchRulePreview(rule)}</p>
                    </div>
                  </div>
                  <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
                    <label className="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-700 dark:text-slate-200">
                      <input
                        type="checkbox"
                        checked={rule.useFinancialYear}
                        onChange={(event) => updateBranchRule(rule.branchId, { useFinancialYear: event.target.checked })}
                        className="size-4 rounded border-slate-300 dark:border-slate-600 accent-(--frappe-primary)"
                      />
                      Include Financial Year
                    </label>
                    <label className="space-y-1.5">
                      <FieldLabel>Financial Year Format</FieldLabel>
                      <NativeSelect
                        value={rule.financialYearFormat}
                        onChange={(event) => updateBranchRule(rule.branchId, { financialYearFormat: event.target.value })}
                        className={selectClass}
                        disabled={!rule.useFinancialYear}
                      >
                        <option value="YYYY-YY">YYYY-YY</option>
                        <option value="YYYY-YYYY">YYYY-YYYY</option>
                        <option value="YY-YY">YY-YY</option>
                        <option value="YYYYYY">YYYYYY</option>
                      </NativeSelect>
                    </label>
                  </div>
                </div>
              ))}
            </div>
          </Section>
        </section>
      ) : null}

      {activeTab === "access" ? (
        <section className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(340px,0.75fr)]">
          <Section title="Job Creator Access">
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">Authorized Roles</h3>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {availableRoles.map((role) => {
                  const checked = jobCreatorRoles.includes(role);
                  return (
                    <label key={role} className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-2.5 transition ${checked ? "border-(--frappe-primary) bg-(--frappe-primary-soft) text-slate-800 dark:text-slate-100" : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400 hover:border-(--frappe-primary)"}`}>
                      <input type="checkbox" checked={checked} onChange={() => handleRoleToggle(role)} className="size-4 rounded border-slate-300 dark:border-slate-600 accent-(--frappe-primary)" />
                      <span className="text-sm font-medium">{role}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="mt-5 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">Specific Employees</h3>
              <div className="relative">
                <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search employees by name..."
                  value={employeeSearch}
                  onChange={(event) => setEmployeeSearch(event.target.value)}
                  className={`${inputClass} pl-9`}
                />
              </div>
              {selectedEmployeeNames.length > 0 ? (
                <div className="flex flex-wrap gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 p-2">
                  {selectedEmployeeNames.map((name) => (
                    <span key={name} className="inline-flex items-center gap-1 rounded-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 py-1 text-xs text-slate-700 dark:text-slate-200">
                      {name}
                    </span>
                  ))}
                </div>
              ) : null}
              <div className="grid max-h-72 grid-cols-1 gap-2 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 p-2 md:grid-cols-2">
                {filteredEmployees.length === 0 ? (
                  <p className="p-3 text-xs text-slate-500 dark:text-slate-400">No matching employees found.</p>
                ) : (
                  filteredEmployees.map((employee) => {
                    const checked = jobCreatorUsers.includes(employee.id);
                    return (
                      <label key={employee.id} className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-2 transition ${checked ? "border-(--frappe-primary) bg-(--frappe-primary-soft) text-slate-800 dark:text-slate-100" : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400 hover:border-(--frappe-primary)"}`}>
                        <input type="checkbox" checked={checked} onChange={() => handleUserToggle(employee.id)} className="size-4 rounded border-slate-300 dark:border-slate-600 accent-(--frappe-primary)" />
                        <span className="text-sm">{employee.name}</span>
                      </label>
                    );
                  })
                )}
              </div>
            </div>
          </Section>

          <Section title="Checklist Approval">
            <div className="space-y-4">
              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-xs">
                <input
                  type="checkbox"
                  checked={selfApprovalAllowed}
                  onChange={(event) => setSelfApprovalAllowed(event.target.checked)}
                  className="mt-1 size-4 rounded border-slate-300 dark:border-slate-600 accent-(--frappe-primary)"
                />
                <span>
                  <span className="block text-sm font-bold text-slate-800 dark:text-slate-100">Allow Self-Approval</span>
                  <span className="mt-1 block text-xs text-slate-500 dark:text-slate-400">Job owners with permission can approve without routing.</span>
                </span>
              </label>

              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-xs">
                <input
                  type="checkbox"
                  checked={portalUploadsEnabled}
                  onChange={(event) => setPortalUploadsEnabled(event.target.checked)}
                  className="mt-1 size-4 rounded border-slate-300 dark:border-slate-600 accent-(--frappe-primary)"
                />
                <span>
                  <span className="block text-sm font-bold text-(--frappe-primary)">Enable Customer Portal Document Uploads</span>
                  <span className="mt-1 block text-xs text-slate-500 dark:text-slate-400">Allow authorized customer portal contacts to upload KYC and shipment documents.</span>
                </span>
              </label>
              <div className={`p-4 ${cardClass}`}>
                <p className="text-sm font-bold text-slate-800 dark:text-slate-100">Manager Approval Policy</p>
                <div className="mt-3 space-y-2">
                  <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
                    <input type="radio" name="approvalPolicy" value="ANY" checked={managerApprovalPolicy === "ANY"} onChange={() => setManagerApprovalPolicy("ANY")} className="accent-(--frappe-primary)" />
                    ANY manager can approve
                  </label>
                  <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
                    <input type="radio" name="approvalPolicy" value="ALL" checked={managerApprovalPolicy === "ALL"} onChange={() => setManagerApprovalPolicy("ALL")} className="accent-(--frappe-primary)" />
                    ALL managers must approve
                  </label>
                </div>
              </div>
            </div>
          </Section>
        </section>
      ) : null}

      {activeTab === "operations" ? (
        <section className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(320px,0.65fr)]">
          <Section title="Expense Categories">
            <div className="space-y-3">
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Type category and press Enter"
                  value={categoryInput}
                  onChange={(event) => setCategoryInput(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      const trimmed = categoryInput.trim();
                      if (trimmed && !expenseCategories.includes(trimmed)) {
                        setExpenseCategories((prev) => [...prev, trimmed]);
                        setCategoryInput("");
                      }
                    }
                  }}
                  className={inputClass}
                />
                <Button
                  type="button"
                  onClick={() => {
                    const trimmed = categoryInput.trim();
                    if (trimmed && !expenseCategories.includes(trimmed)) {
                      setExpenseCategories((prev) => [...prev, trimmed]);
                      setCategoryInput("");
                    }
                  }}
                >
                  <Plus size={14} />
                  Add
                </Button>
              </div>
              <div className="flex min-h-24 flex-wrap content-start gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 p-3">
                {expenseCategories.length === 0 ? (
                  <p className="self-center text-xs text-slate-500 dark:text-slate-400">No categories added yet.</p>
                ) : (
                  expenseCategories.map((category) => (
                    <span key={category} className="inline-flex items-center gap-2 rounded-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200">
                      {category}
                      <button type="button" onClick={() => setExpenseCategories((prev) => prev.filter((entry) => entry !== category))} className="text-slate-400 hover:text-rose-600" aria-label={`Remove ${category}`}>
                        <X size={12} />
                      </button>
                    </span>
                  ))
                )}
              </div>
            </div>
          </Section>

          <div className="space-y-4">
            <Section title="Filing Workflows">
              <div className={`p-4 ${cardClass}`}>
                <div className="flex items-start gap-3">
                  <Workflow size={20} className="mt-0.5 text-(--frappe-primary)" />
                  <div>
                    <p className="text-sm font-bold text-slate-800 dark:text-slate-100">Node-based filing blueprint</p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Manage Import BE, Export SB, RMS, Open Bill, and custom routes in the workflow builder.</p>
                  </div>
                </div>
              </div>
              <Button type="button" variant="outline" className="mt-4 w-full justify-between" onClick={() => router.push("/cha/settings/filing-workflows")}>
                Manage Filing Workflows
                <ChevronRight size={16} />
              </Button>
            </Section>

            <Section title="Shipment Intelligence">
              <div className={`border-dashed p-4 ${cardClass}`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-bold text-slate-800 dark:text-slate-100">Live shipment tracking</p>
                      <Badge tone="warning">Future Work</Badge>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      This overview widget is currently disabled. Enablement, external tracking integration, and map intelligence are planned for a later release.
                    </p>
                  </div>
                  <label className="flex items-center gap-2 rounded-full border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 px-3 py-1.5 text-xs text-slate-500 dark:text-slate-400">
                    <input
                      type="checkbox"
                      checked={false}
                      disabled
                      aria-label="Enable live shipment tracking"
                      className="size-4 rounded border-slate-300 dark:border-slate-600"
                    />
                    Coming soon
                  </label>
                </div>
              </div>
              <div className="mt-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 p-3 text-xs text-slate-500 dark:text-slate-400">
                Keep this off for now. The setting is shown only as a placeholder so future rollout can be controlled from CHA settings once the backend configuration is ready.
              </div>
            </Section>
          </div>
        </section>
      ) : null}

      {activeTab === "taxonomy" ? (
        <section className="space-y-4">
          <Section title="Clearance Job Types">
            <div className={`p-4 ${cardClass}`}>
              <div className="grid grid-cols-1 gap-3 lg:grid-cols-5">
                <label className="space-y-1.5 lg:col-span-2">
                  <FieldLabel>Type Name</FieldLabel>
                  <input type="text" placeholder="Import Clearance" value={newJobTypeName} onChange={(event) => setNewJobTypeName(event.target.value)} className={inputClass} />
                </label>
                <label className="space-y-1.5">
                  <FieldLabel>Direction</FieldLabel>
                  <NativeSelect value={newJobTypeMovementDirection} onChange={(event) => setNewJobTypeMovementDirection(event.target.value as "IMPORT" | "EXPORT" | "BOTH" | "OTHER")} className={selectClass}>
                    <option value="IMPORT">Import</option>
                    <option value="EXPORT">Export</option>
                    <option value="BOTH">Both</option>
                    <option value="OTHER">Other</option>
                  </NativeSelect>
                </label>
                <label className="space-y-1.5">
                  <FieldLabel>Manifest</FieldLabel>
                  <NativeSelect value={newJobTypeManifestRequirement} onChange={(event) => setNewJobTypeManifestRequirement(event.target.value as "IGM" | "EGM" | "BOTH" | "NONE" | "CUSTOM")} className={selectClass}>
                    <option value="IGM">IGM</option>
                    <option value="EGM">EGM</option>
                    <option value="BOTH">Both</option>
                    <option value="NONE">None</option>
                    <option value="CUSTOM">Custom</option>
                  </NativeSelect>
                </label>
                <div className="flex items-end">
                  <Button type="button" disabled={addingJobType || !newJobTypeName.trim()} onClick={handleAddJobType} className="w-full">
                    <Plus size={14} />
                    Add Type
                  </Button>
                </div>
                {newJobTypeManifestRequirement === "CUSTOM" ? (
                  <label className="space-y-1.5 lg:col-span-2">
                    <FieldLabel>Custom Manifest Label</FieldLabel>
                    <input type="text" value={newJobTypeCustomManifestLabel} onChange={(event) => setNewJobTypeCustomManifestLabel(event.target.value)} className={inputClass} />
                  </label>
                ) : null}
                <label className="space-y-1.5 lg:col-span-2">
                  <FieldLabel>Help Text</FieldLabel>
                  <input type="text" value={newJobTypeManifestHelpText} onChange={(event) => setNewJobTypeManifestHelpText(event.target.value)} className={inputClass} />
                </label>
                <label className="flex items-center gap-2 self-end rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-700 dark:text-slate-200">
                  <input type="checkbox" checked={newJobTypeManifestMandatory} onChange={(event) => setNewJobTypeManifestMandatory(event.target.checked)} className="size-4 rounded border-slate-300 dark:border-slate-600 accent-(--frappe-primary)" />
                  Mandatory
                </label>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-1 gap-3 xl:grid-cols-2">
              {jobTypesList.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 text-center text-sm text-slate-500 dark:text-slate-400">No clearance job types added yet.</div>
              ) : (
                jobTypesList.map((jobType) => (
                  <div key={jobType.id} className={`p-4 ${cardClass}`}>
                    <div className="mb-3 flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <FieldLabel>Clearance Type</FieldLabel>
                        <input type="text" value={jobType.name} onChange={(event) => handleJobTypeFieldChange(jobType.id, "name", event.target.value)} className={`mt-1 ${inputClass}`} />
                      </div>
                      <button type="button" onClick={() => handleDeleteJobType(jobType.id, jobType.name)} className="rounded-lg p-2 text-slate-400 hover:text-rose-600" aria-label="Delete job type">
                        <Trash2 size={15} />
                      </button>
                    </div>
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                      <label className="space-y-1.5">
                        <FieldLabel>Direction</FieldLabel>
                        <NativeSelect value={jobType.movementDirection || "OTHER"} onChange={(event) => handleJobTypeFieldChange(jobType.id, "movementDirection", event.target.value)} className={selectClass}>
                          <option value="IMPORT">Import</option>
                          <option value="EXPORT">Export</option>
                          <option value="BOTH">Both</option>
                          <option value="OTHER">Other</option>
                        </NativeSelect>
                      </label>
                      <label className="space-y-1.5">
                        <FieldLabel>Manifest</FieldLabel>
                        <NativeSelect value={jobType.manifestRequirement || "NONE"} onChange={(event) => handleJobTypeFieldChange(jobType.id, "manifestRequirement", event.target.value)} className={selectClass}>
                          <option value="IGM">IGM</option>
                          <option value="EGM">EGM</option>
                          <option value="BOTH">Both</option>
                          <option value="NONE">None</option>
                          <option value="CUSTOM">Custom</option>
                        </NativeSelect>
                      </label>
                      {jobType.manifestRequirement === "CUSTOM" ? (
                        <label className="space-y-1.5 md:col-span-2">
                          <FieldLabel>Custom Manifest Label</FieldLabel>
                          <input type="text" value={jobType.customManifestLabel || ""} onChange={(event) => handleJobTypeFieldChange(jobType.id, "customManifestLabel", event.target.value)} className={inputClass} />
                        </label>
                      ) : null}
                      <label className="space-y-1.5 md:col-span-2">
                        <FieldLabel>Help Text</FieldLabel>
                        <input type="text" value={jobType.manifestHelpText || ""} onChange={(event) => handleJobTypeFieldChange(jobType.id, "manifestHelpText", event.target.value)} className={inputClass} />
                      </label>
                      <label className="space-y-1.5">
                        <FieldLabel>Filing Flow</FieldLabel>
                        <NativeSelect value={jobType.filingFlowCategory || ""} onChange={(event) => handleJobTypeFieldChange(jobType.id, "filingFlowCategory", event.target.value || null)} className={selectClass}>
                          <option value="">Catch-all Template</option>
                          <option value="IMPORT_BE">Import / Bill of Entry</option>
                          <option value="EXPORT_SB">Export / Shipping Bill</option>
                          <option value="CUSTOM">Custom Flow</option>
                        </NativeSelect>
                      </label>
                      <div className="grid grid-cols-2 gap-2 self-end">
                        <label className="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-700 dark:text-slate-200">
                          <input type="checkbox" checked={jobType.isManifestMandatory} onChange={(event) => handleJobTypeFieldChange(jobType.id, "isManifestMandatory", event.target.checked)} className="size-4 rounded border-slate-300 dark:border-slate-600 accent-(--frappe-primary)" />
                          Mandatory
                        </label>
                        <label className="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-700 dark:text-slate-200">
                          <input type="checkbox" checked={jobType.isActive} onChange={(event) => handleJobTypeFieldChange(jobType.id, "isActive", event.target.checked)} className="size-4 rounded border-slate-300 dark:border-slate-600 accent-(--frappe-primary)" />
                          Active
                        </label>
                      </div>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 px-3 py-2">
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        Required manifest: <span className="font-medium text-slate-800 dark:text-slate-100">{jobType.manifestRequirement === "CUSTOM" ? jobType.customManifestLabel || "Custom" : jobType.manifestRequirement || "None"}</span>
                      </span>
                      <Button type="button" size="sm" onClick={() => handleSaveJobType(jobType)} disabled={savingJobTypeId === jobType.id}>
                        {savingJobTypeId === jobType.id ? "Saving..." : "Save"}
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </Section>

          <Section title="Shipment Types">
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Rail, Sea, Air..."
                value={newShipmentTypeName}
                onChange={(event) => setNewShipmentTypeName(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    handleAddShipmentType();
                  }
                }}
                className={inputClass}
              />
              <Button type="button" disabled={addingShipmentType || !newShipmentTypeName.trim()} onClick={handleAddShipmentType}>
                <Plus size={14} />
                Add
              </Button>
            </div>
            <div className="mt-3 grid grid-cols-1 gap-2 md:grid-cols-2 xl:grid-cols-3">
              {shipmentTypesList.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 text-center text-sm text-slate-500 dark:text-slate-400 md:col-span-2 xl:col-span-3">No shipment types added yet.</div>
              ) : (
                shipmentTypesList.map((shipmentType) => (
                  <div key={shipmentType.id} className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2.5">
                    <div className="flex items-center gap-2">
                      <Truck size={15} className="text-slate-400" />
                      <span className="text-sm font-medium text-slate-800 dark:text-slate-100">{shipmentType.name}</span>
                    </div>
                    <button type="button" onClick={() => handleDeleteShipmentType(shipmentType.id, shipmentType.name)} className="rounded-lg p-1.5 text-slate-400 hover:text-rose-600" aria-label="Delete shipment type">
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))
              )}
            </div>
          </Section>
        </section>
      ) : null}

      {activeTab === "teams" ? (
        <section className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
          <Section title="Create Team Group">
            <div className="space-y-4">
              <label className="space-y-1.5">
                <FieldLabel>Group Name</FieldLabel>
                <input type="text" placeholder="Documentation Team" value={newGroupName} onChange={(event) => setNewGroupName(event.target.value)} className={inputClass} />
              </label>
              <label className="space-y-1.5">
                <FieldLabel>Search Members</FieldLabel>
                <input type="text" placeholder="Search employees..." value={groupMemberSearch} onChange={(event) => setGroupMemberSearch(event.target.value)} className={inputClass} />
              </label>
              <div className="grid max-h-64 grid-cols-1 gap-2 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 p-2">
                {availableEmployees
                  .filter((employee) => employee.name.toLowerCase().includes(groupMemberSearch.toLowerCase()))
                  .map((employee) => {
                    const checked = groupMembers.includes(employee.id);
                    return (
                      <label key={employee.id} className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-2 ${checked ? "border-(--frappe-primary) bg-(--frappe-primary-soft)" : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-(--frappe-primary)"}`}>
                        <input type="checkbox" checked={checked} onChange={() => handleGroupMemberToggle(employee.id)} className="size-4 rounded border-slate-300 dark:border-slate-600 accent-(--frappe-primary)" />
                        <span className="text-sm text-slate-800 dark:text-slate-100">{employee.name}</span>
                      </label>
                    );
                  })}
              </div>
              <Button type="button" disabled={addingGroup || !newGroupName.trim() || groupMembers.length === 0} onClick={handleAddTeamGroup} className="w-full">
                <Users size={16} />
                {addingGroup ? "Creating..." : "Create Team Group"}
              </Button>
            </div>
          </Section>

          <Section title="Configured Team Groups">
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
              {teamGroupsList.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center text-sm text-slate-500 dark:text-slate-400 lg:col-span-2">No team groups configured yet.</div>
              ) : (
                teamGroupsList.map((group) => {
                  const memberIds = parseJsonArray(group.memberIds);
                  const memberNames = memberIds.map((id) => availableEmployees.find((employee) => employee.id === id)?.name).filter(Boolean);
                  return (
                    <div key={group.id} className={`p-4 ${cardClass}`}>
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-sm font-bold text-slate-800 dark:text-slate-100">{group.name}</p>
                          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{memberNames.length} member(s)</p>
                        </div>
                        <button type="button" onClick={() => handleDeleteTeamGroup(group.id, group.name)} className="rounded-lg p-1.5 text-slate-400 hover:text-rose-600" aria-label="Delete team group">
                          <Trash2 size={14} />
                        </button>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {memberNames.map((name) => (
                          <span key={name} className="rounded-full border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 px-2 py-0.5 text-[11px] text-slate-500 dark:text-slate-400">{name}</span>
                        ))}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </Section>
        </section>
      ) : null}

      {activeTab === "documents" ? (
        <section className="space-y-4">
          <Section title="Document Requirements">
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-slate-500 dark:text-slate-400">Manage category headings and required document items without making the page endlessly long.</p>
              {!isAddingCategory ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setNewCategoryName("");
                    setNewCategoryDesc("");
                    setNewCategorySort(docCategories.length + 1);
                    setNewCategoryActive(true);
                    setIsAddingCategory(true);
                  }}
                >
                  <Plus size={14} />
                  Add Category
                </Button>
              ) : null}
            </div>

            {isAddingCategory ? (
              <div className={`mb-4 p-4 ${cardClass}`}>
                <div className="mb-3 flex items-center justify-between gap-3">
                  <p className="text-sm font-bold text-slate-800 dark:text-slate-100">New Document Category</p>
                  <button type="button" onClick={() => setIsAddingCategory(false)} className="rounded-lg p-1.5 text-slate-400 hover:text-rose-600" aria-label="Cancel category">
                    <X size={14} />
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-3 lg:grid-cols-5">
                  <label className="space-y-1.5 lg:col-span-2">
                    <FieldLabel>Category Name</FieldLabel>
                    <input type="text" value={newCategoryName} onChange={(event) => setNewCategoryName(event.target.value)} className={inputClass} />
                  </label>
                  <label className="space-y-1.5 lg:col-span-2">
                    <FieldLabel>Description</FieldLabel>
                    <input type="text" value={newCategoryDesc} onChange={(event) => setNewCategoryDesc(event.target.value)} className={inputClass} />
                  </label>
                  <label className="space-y-1.5">
                    <FieldLabel>Sort</FieldLabel>
                    <input type="number" value={newCategorySort} onChange={(event) => setNewCategorySort(parseInt(event.target.value, 10) || 1)} className={`${inputClass} font-mono`} />
                  </label>
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-200">
                    <input type="checkbox" checked={newCategoryActive} onChange={(event) => setNewCategoryActive(event.target.checked)} className="size-4 rounded border-slate-300 dark:border-slate-600 accent-(--frappe-primary)" />
                    Active
                  </label>
                  <div className="flex gap-2">
                    <Button type="button" variant="outline" onClick={() => setIsAddingCategory(false)}>Cancel</Button>
                    <Button type="button" onClick={() => handleSaveCategory()} disabled={!newCategoryName.trim()}>Save Category</Button>
                  </div>
                </div>
              </div>
            ) : null}

            <div className="space-y-3">
              {docCategories.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center text-sm text-slate-500 dark:text-slate-400">No document requirement categories configured yet.</div>
              ) : (
                [...docCategories]
                  .sort((left, right) => left.sortOrder - right.sortOrder)
                  .map((category) => (
                    <div key={category.id} className={`overflow-hidden ${cardClass}`}>
                      {editingCategoryId === category.id ? (
                        <div className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 p-4">
                          <div className="grid grid-cols-1 gap-3 lg:grid-cols-5">
                            <label className="space-y-1.5 lg:col-span-2">
                              <FieldLabel>Category Name</FieldLabel>
                              <input type="text" value={editingCategoryName} onChange={(event) => setEditingCategoryName(event.target.value)} className={inputClass} />
                            </label>
                            <label className="space-y-1.5 lg:col-span-2">
                              <FieldLabel>Description</FieldLabel>
                              <input type="text" value={editingCategoryDesc} onChange={(event) => setEditingCategoryDesc(event.target.value)} className={inputClass} />
                            </label>
                            <label className="space-y-1.5">
                              <FieldLabel>Sort</FieldLabel>
                              <input type="number" value={editingCategorySort} onChange={(event) => setEditingCategorySort(parseInt(event.target.value, 10) || 1)} className={`${inputClass} font-mono`} />
                            </label>
                          </div>
                          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                            <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-200">
                              <input type="checkbox" checked={editingCategoryActive} onChange={(event) => setEditingCategoryActive(event.target.checked)} className="size-4 rounded border-slate-300 dark:border-slate-600 accent-(--frappe-primary)" />
                              Active
                            </label>
                            <div className="flex gap-2">
                              <Button type="button" variant="outline" onClick={() => setEditingCategoryId(null)}>Cancel</Button>
                              <Button type="button" onClick={() => handleSaveCategory(category.id)}>Save</Button>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-col gap-3 border-b border-slate-200 dark:border-slate-800 p-4 sm:flex-row sm:items-center sm:justify-between">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="text-sm font-bold text-slate-800 dark:text-slate-100">{category.name}</p>
                              <Badge tone={category.isActive ? "success" : "warning"}>{category.isActive ? "Active" : "Inactive"}</Badge>
                              <Badge tone="neutral">Order {category.sortOrder}</Badge>
                              <Badge tone="neutral">{category.items.length} items</Badge>
                            </div>
                            {category.description ? <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{category.description}</p> : null}
                          </div>
                          <div className="flex items-center gap-2">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setEditingCategoryId(category.id);
                                setEditingCategoryName(category.name);
                                setEditingCategoryDesc(category.description || "");
                                setEditingCategorySort(category.sortOrder);
                                setEditingCategoryActive(category.isActive);
                              }}
                            >
                              <Edit size={14} />
                              Edit
                            </Button>
                            <Button type="button" variant="outline" size="sm" onClick={() => handleDeleteCategory(category.id)}>
                              <Trash2 size={14} />
                              Delete
                            </Button>
                            {addingItemCategoryId !== category.id ? (
                              <Button
                                type="button"
                                size="sm"
                                onClick={() => {
                                  setAddingItemCategoryId(category.id);
                                  setNewItemName("");
                                  setNewItemDesc("");
                                  setNewItemSort(category.items.length + 1);
                                  setNewItemRequired(false);
                                  setNewItemActive(true);
                                }}
                              >
                                <Plus size={14} />
                                Add Item
                              </Button>
                            ) : null}
                          </div>
                        </div>
                      )}

                      {addingItemCategoryId === category.id ? (
                        <div className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 p-4">
                          <div className="mb-3 flex items-center justify-between">
                            <p className="text-sm font-bold text-slate-800 dark:text-slate-100">Add Requirement Item</p>
                            <button type="button" onClick={() => setAddingItemCategoryId(null)} className="rounded-lg p-1.5 text-slate-400 hover:text-rose-600" aria-label="Cancel item">
                              <X size={14} />
                            </button>
                          </div>
                          <div className="grid grid-cols-1 gap-3 lg:grid-cols-5">
                            <label className="space-y-1.5 lg:col-span-2">
                              <FieldLabel>Item Name</FieldLabel>
                              <input type="text" value={newItemName} onChange={(event) => setNewItemName(event.target.value)} className={inputClass} />
                            </label>
                            <label className="space-y-1.5 lg:col-span-2">
                              <FieldLabel>Description</FieldLabel>
                              <input type="text" value={newItemDesc} onChange={(event) => setNewItemDesc(event.target.value)} className={inputClass} />
                            </label>
                            <label className="space-y-1.5">
                              <FieldLabel>Sort</FieldLabel>
                              <input type="number" value={newItemSort} onChange={(event) => setNewItemSort(parseInt(event.target.value, 10) || 1)} className={`${inputClass} font-mono`} />
                            </label>
                          </div>
                          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap gap-3 text-xs text-slate-700 dark:text-slate-200">
                              <label className="flex items-center gap-2"><input type="checkbox" checked={newItemRequired} onChange={(event) => setNewItemRequired(event.target.checked)} className="size-4 rounded border-slate-300 dark:border-slate-600 accent-(--frappe-primary)" /> Required by default</label>
                              <label className="flex items-center gap-2"><input type="checkbox" checked={newItemActive} onChange={(event) => setNewItemActive(event.target.checked)} className="size-4 rounded border-slate-300 dark:border-slate-600 accent-(--frappe-primary)" /> Active</label>
                            </div>
                            <div className="flex gap-2">
                              <Button type="button" variant="outline" onClick={() => setAddingItemCategoryId(null)}>Cancel</Button>
                              <Button type="button" onClick={() => handleSaveItem(category.id)} disabled={!newItemName.trim()}>Add Item</Button>
                            </div>
                          </div>
                        </div>
                      ) : null}

                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead>
                            <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                              <th className="px-4 py-2.5">Name</th>
                              <th className="px-4 py-2.5">Description</th>
                              <th className="px-4 py-2.5">Sort</th>
                              <th className="px-4 py-2.5">Required</th>
                              <th className="px-4 py-2.5">Status</th>
                              <th className="px-4 py-2.5 text-right">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                            {category.items.length === 0 ? (
                              <tr>
                                <td colSpan={6} className="px-4 py-6 text-center text-sm text-slate-500 dark:text-slate-400">No requirement items added for this category yet.</td>
                              </tr>
                            ) : (
                              [...category.items]
                                .sort((left, right) => left.sortOrder - right.sortOrder)
                                .map((item) => {
                                  const isEditingItem = editingItemId === item.id;
                                  return (
                                    <tr key={item.id}>
                                      <td className="px-4 py-2.5">
                                        {isEditingItem ? (
                                          <input type="text" value={editingItemName} onChange={(event) => setEditingItemName(event.target.value)} className={`${inputClass} h-8`} />
                                        ) : (
                                          <span className="text-sm font-medium text-slate-800 dark:text-slate-100">{item.name}</span>
                                        )}
                                      </td>
                                      <td className="px-4 py-2.5">
                                        {isEditingItem ? (
                                          <input type="text" value={editingItemDesc} onChange={(event) => setEditingItemDesc(event.target.value)} className={`${inputClass} h-8`} />
                                        ) : (
                                          <span className="text-xs text-slate-500 dark:text-slate-400">{item.description || "—"}</span>
                                        )}
                                      </td>
                                      <td className="px-4 py-2.5 font-mono">
                                        {isEditingItem ? (
                                          <input type="number" value={editingItemSort} onChange={(event) => setEditingItemSort(parseInt(event.target.value, 10) || 1)} className={`${inputClass} h-8 w-20`} />
                                        ) : (
                                          item.sortOrder
                                        )}
                                      </td>
                                      <td className="px-4 py-2.5">
                                        {isEditingItem ? (
                                          <input type="checkbox" checked={editingItemRequired} onChange={(event) => setEditingItemRequired(event.target.checked)} className="size-4 rounded border-slate-300 dark:border-slate-600 accent-(--frappe-primary)" />
                                        ) : (
                                          <Badge tone={item.isRequiredDefault ? "danger" : "neutral"}>{item.isRequiredDefault ? "Mandatory" : "Optional"}</Badge>
                                        )}
                                      </td>
                                      <td className="px-4 py-2.5">
                                        {isEditingItem ? (
                                          <input type="checkbox" checked={editingItemActive} onChange={(event) => setEditingItemActive(event.target.checked)} className="size-4 rounded border-slate-300 dark:border-slate-600 accent-(--frappe-primary)" />
                                        ) : (
                                          <Badge tone={item.isActive ? "success" : "warning"}>{item.isActive ? "Active" : "Inactive"}</Badge>
                                        )}
                                      </td>
                                      <td className="px-4 py-2.5 text-right">
                                        <div className="flex justify-end gap-1">
                                          {isEditingItem ? (
                                            <>
                                              <Button type="button" variant="outline" mode="icon" size="sm" onClick={() => handleSaveItem(category.id, item.id)} aria-label="Save item"><Save size={13} /></Button>
                                              <Button type="button" variant="outline" mode="icon" size="sm" onClick={() => setEditingItemId(null)} aria-label="Cancel item"><X size={13} /></Button>
                                            </>
                                          ) : (
                                            <>
                                              <Button
                                                type="button"
                                                variant="outline"
                                                mode="icon"
                                                size="sm"
                                                onClick={() => {
                                                  setEditingItemId(item.id);
                                                  setEditingItemName(item.name);
                                                  setEditingItemDesc(item.description || "");
                                                  setEditingItemSort(item.sortOrder);
                                                  setEditingItemRequired(item.isRequiredDefault);
                                                  setEditingItemActive(item.isActive);
                                                }}
                                                aria-label="Edit item"
                                              >
                                                <Edit size={13} />
                                              </Button>
                                              <Button type="button" variant="outline" mode="icon" size="sm" onClick={() => handleDeleteItem(category.id, item.id)} aria-label="Delete item">
                                                <Trash2 size={13} />
                                              </Button>
                                            </>
                                          )}
                                        </div>
                                      </td>
                                    </tr>
                                  );
                                })
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ))
              )}
            </div>
          </Section>
        </section>
      ) : null}
    </form>
  );
}
