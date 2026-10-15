"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ChangeEvent,
} from "react";
import {
  Building2,
  Download,
  Eye,
  FileText,
  FolderLock,
  Search,
  ShieldCheck,
  Upload,
  UserRound,
  UsersRound,
} from "lucide-react";
import { toast } from "@/modules/notifications/client";
import { Input } from "@/components/ui/input";
import { FileUploadField } from "@/components/forms/file-upload/file-upload-field";
import { ListPagination, paginate } from "@/components/data-display/list-pagination";

type DocumentCategory = "MY_SPACE" | "COMPANY_FILES" | "EMPLOYEE_SHARED";

type EmployeeTarget = {
  id: string;
  name: string;
  employeeNumber: number | null;
};

type DocumentFile = {
  id: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
  downloadUrl: string;
  owner: EmployeeTarget | null;
  uploadedBy: EmployeeTarget | null;
};

type DocumentDriveData = {
  category: DocumentCategory;
  files: DocumentFile[];
  selectedEmployeeId: string | null;
  employeeTargets: EmployeeTarget[];
  permissions: {
    canUpload: boolean;
    isHrAdmin: boolean;
  };
  storage: {
    configured: boolean;
  };
};

type ApiResponse<T> = {
  ok: boolean;
  data?: T;
  error?: {
    message?: string;
  };
};

const TABS: Array<{
  category: DocumentCategory;
  label: string;
  icon: typeof UserRound;
}> = [
  { category: "MY_SPACE", label: "My Space Files", icon: UserRound },
  { category: "COMPANY_FILES", label: "Company Files", icon: Building2 },
  {
    category: "EMPLOYEE_SHARED",
    label: "Employee Shared",
    icon: UsersRound,
  },
];

const CATEGORY_DETAILS: Record<
  DocumentCategory,
  { title: string; description: string }
> = {
  MY_SPACE: {
    title: "Private to you",
    description:
      "Only you can list, open, download, or add files in this personal workspace.",
  },
  COMPANY_FILES: {
    title: "Organisation-wide",
    description:
      "Everyone in the organisation can view these policies and common documents. Only HR can upload.",
  },
  EMPLOYEE_SHARED: {
    title: "Controlled employee record",
    description:
      "The employee, their primary and secondary reporting managers, and HR can view these files. Other employees cannot.",
  },
};

const cardClass =
  "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs";
const selectClass =
  "h-10 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-(--frappe-primary-soft-border)";

function formatBytes(size: number) {
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

function employeeLabel(employee: EmployeeTarget) {
  return employee.employeeNumber !== null
    ? `${employee.name} · ID ${employee.employeeNumber}`
    : employee.name;
}

async function readApiResponse<T>(response: Response) {
  const payload = (await response.json().catch(() => null)) as
    | ApiResponse<T>
    | null;
  if (!response.ok || !payload?.ok || !payload.data) {
    throw new Error(
      payload?.error?.message || "The document drive request failed.",
    );
  }
  return payload.data;
}

export function FilesView() {
  const [category, setCategory] =
    useState<DocumentCategory>("MY_SPACE");
  const [data, setData] = useState<DocumentDriveData | null>(null);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string | null>(
    null,
  );
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showUpload, setShowUpload] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const loadDocuments = useCallback(
    async (nextCategory = category, employeeId = selectedEmployeeId) => {
      setLoading(true);
      setError(null);
      try {
        const query = new URLSearchParams({ category: nextCategory });
        if (nextCategory === "EMPLOYEE_SHARED" && employeeId) {
          query.set("employeeId", employeeId);
        }
        const response = await fetch(`/api/hrms/files?${query.toString()}`, {
          cache: "no-store",
        });
        const nextData = await readApiResponse<DocumentDriveData>(response);
        setData(nextData);
        setSelectedEmployeeId(nextData.selectedEmployeeId);
      } catch (loadError) {
        setError(
          loadError instanceof Error
            ? loadError.message
            : "The document drive could not be loaded.",
        );
      } finally {
        setLoading(false);
      }
    },
    [category, selectedEmployeeId],
  );

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void loadDocuments();
    }, 0);
    return () => window.clearTimeout(timeoutId);
  }, [loadDocuments]);

  const filteredFiles = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();
    if (!term) return data?.files || [];
    return (data?.files || []).filter((file) =>
      file.name.toLocaleLowerCase().includes(term),
    );
  }, [data?.files, search]);

  const { paginated: pagedFiles, currentPage, totalPages } = paginate(
    filteredFiles,
    page,
    rowsPerPage,
  );

  useEffect(() => {
    setPage(1);
  }, [category, selectedEmployeeId, search, rowsPerPage]);

  function changeCategory(nextCategory: DocumentCategory) {
    if (nextCategory === category) return;
    setCategory(nextCategory);
    setSelectedEmployeeId(null);
    setSearch("");
    setShowUpload(false);
    setSelectedFile(null);
  }

  function changeEmployee(employeeId: string) {
    setSelectedEmployeeId(employeeId);
    setShowUpload(false);
    setSelectedFile(null);
  }

  function selectUploadFile(event: ChangeEvent<HTMLInputElement>) {
    setSelectedFile(event.target.files?.[0] || null);
  }

  async function uploadSelectedFile() {
    if (!selectedFile) {
      toast.error("Choose a file to upload.");
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.set("category", category);
      formData.set("file", selectedFile);
      if (category === "EMPLOYEE_SHARED" && selectedEmployeeId) {
        formData.set("employeeId", selectedEmployeeId);
      }
      const response = await fetch("/api/hrms/files", {
        method: "POST",
        body: formData,
      });
      await readApiResponse<DocumentFile>(response);
      toast.success("File saved to the HR folder in the Shared Drive.");
      setSelectedFile(null);
      setShowUpload(false);
      await loadDocuments(category, selectedEmployeeId);
    } catch (uploadError) {
      toast.error(
        uploadError instanceof Error
          ? uploadError.message
          : "The file could not be uploaded.",
      );
    } finally {
      setUploading(false);
    }
  }

  const detail = CATEGORY_DETAILS[category];

  if (loading && !data) {
    return (
      <div className={`${cardClass} p-10 flex items-center justify-center text-sm text-slate-500 dark:text-slate-400`}>
        Loading your authorised HR document folders.
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className={`${cardClass} p-10 flex flex-col items-center text-center gap-3`}>
        <p className="text-sm text-rose-600 dark:text-rose-400">{error}</p>
        <button onClick={() => void loadDocuments()} className="py-2.5 px-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-sm rounded-xl transition-all disabled:opacity-60">
          Try again
        </button>
      </div>
    );
  }

  return (
    <div className={cardClass}>
      <div className="border-b border-slate-200/90 dark:border-slate-800 px-6 py-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">Shared Drive</p>
          <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100 mt-0.5">Document access</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Files are stored in managed Shared Drive folders and shown according to employee reporting access.
          </p>
        </div>
        {data?.permissions.canUpload ? (
          <button onClick={() => setShowUpload((value) => !value)} className="inline-flex items-center gap-1.5 py-2.5 px-4 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-sm rounded-xl shadow-lg shadow-primary/25 transition-all active:scale-[0.99] disabled:opacity-60">
            <Upload className="size-4" aria-hidden="true" />
            {showUpload ? "Close upload" : "Upload file"}
          </button>
        ) : null}
      </div>

      <div className="grid gap-4 p-6">
        <div
          className="flex flex-wrap gap-2"
          role="tablist"
          aria-label="HR document categories"
        >
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = category === tab.category;
            return (
              <button
                key={tab.category}
                role="tab"
                aria-selected={active}
                onClick={() => changeCategory(tab.category)}
                className={active ? "inline-flex items-center gap-1.5 py-2 px-3.5 bg-primary text-primary-foreground font-semibold text-sm rounded-xl shadow-sm transition-all" :"inline-flex items-center gap-1.5 py-2 px-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-sm rounded-xl transition-all"}
              >
                <Icon className="size-4" aria-hidden="true" />
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-start gap-2 rounded-lg bg-(--frappe-primary-soft) px-3 py-2 text-xs text-(--frappe-primary-strong)">
          <FolderLock className="size-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            <strong>{detail.title}.</strong> {detail.description}
          </span>
        </div>

        {!data?.storage.configured ? (
          <div className="flex items-start gap-2 rounded-lg bg-amber-50 dark:bg-amber-950/40 px-3 py-2 text-xs text-amber-700 dark:text-amber-400">
            <ShieldCheck className="size-4 shrink-0 mt-0.5" aria-hidden="true" />
            The organisation Shared Drive or a Drive-enabled Google Workspace
            connection still needs to be configured before the first upload.
          </div>
        ) : null}

        {category === "EMPLOYEE_SHARED" &&
        (data?.employeeTargets.length || 0) > 1 ? (
          <div className="max-w-xl space-y-1.5">
            <label htmlFor="hr-document-employee" className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Employee folder
            </label>
            <select
              id="hr-document-employee"
              value={selectedEmployeeId || ""}
              onChange={(event) => changeEmployee(event.target.value)}
              className={selectClass}
            >
              {data?.employeeTargets.map((employee) => (
                <option key={employee.id} value={employee.id}>
                  {employeeLabel(employee)}
                </option>
              ))}
            </select>
            <small className="block text-xs text-slate-500 dark:text-slate-400">
              Only employees within your HR or direct reporting access are
              listed.
            </small>
          </div>
        ) : null}

        {showUpload && data?.permissions.canUpload ? (
          <div className="grid gap-4 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-4 sm:p-5">
            <FileUploadField
              id="hr-document-upload"
              selectedFile={
                selectedFile
                  ? {
                      file: selectedFile,
                      name: selectedFile.name,
                      sizeBytes: selectedFile.size,
                      statusLabel: "Ready to save",
                    }
                  : null
              }
              onInputChange={selectUploadFile}
              onClear={() => setSelectedFile(null)}
              disabled={uploading}
              uploading={uploading}
              triggerText="Choose an HR document"
              helperText="PDF, image, spreadsheet, document, or other business file · maximum 25 MB"
            />
            <div className="flex justify-end gap-2">
              <button
                disabled={uploading}
                onClick={() => {
                  setShowUpload(false);
                  setSelectedFile(null);
                }}
                className="py-2.5 px-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-sm rounded-xl transition-all disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                disabled={!selectedFile || uploading}
                onClick={() => void uploadSelectedFile()}
                className="inline-flex items-center gap-1.5 py-2.5 px-4 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-sm rounded-xl shadow-lg shadow-primary/25 transition-all active:scale-[0.99] disabled:opacity-60"
              >
                <Upload className="size-4" aria-hidden="true" />
                {uploading ? "Saving…" : "Save to Shared Drive"}
              </button>
            </div>
          </div>
        ) : null}

        <div className="relative max-w-xl">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400" aria-hidden="true" />
          <Input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search files in this folder"
            aria-label="Search files"
            className="pl-9"
          />
        </div>

        {error ? (
          <div className="rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 px-3 py-2 text-sm">{error}</div>
        ) : null}

        <div className="overflow-x-auto rounded-xl border border-slate-200/90 dark:border-slate-800">
          <table className="w-full text-sm" aria-label={`${TABS.find((tab) => tab.category === category)?.label} files`}>
            <thead>
              <tr className="text-left text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-200/90 dark:border-slate-800">
                <th className="px-4 py-2.5">File</th>
                <th className="px-4 py-2.5">
                  {category === "COMPANY_FILES" ? "Access" : "Employee"}
                </th>
                <th className="px-4 py-2.5">Uploaded by</th>
                <th className="px-4 py-2.5">Uploaded on</th>
                <th className="px-4 py-2.5">Size</th>
                <th className="px-4 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-xs italic text-slate-500 dark:text-slate-400">
                    Refreshing files…
                  </td>
                </tr>
              ) : filteredFiles.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-xs italic text-slate-500 dark:text-slate-400">
                    {search
                      ? "No files match this search."
                      : "No files have been uploaded to this folder."}
                  </td>
                </tr>
              ) : (
                pagedFiles.map((file) => (
                  <tr key={file.id} className="transition-colors hover:bg-(--frappe-primary-soft)">
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-2.5">
                        <span className="flex size-8 items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 shrink-0">
                          <FileText className="size-4" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <p className="font-medium text-slate-800 dark:text-slate-100 truncate" title={file.name}>{file.name}</p>
                          <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 mt-0.5">
                            Protected
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-2.5 text-slate-600 dark:text-slate-300">
                      {category === "COMPANY_FILES"
                        ? "Everyone"
                        : file.owner
                          ? employeeLabel(file.owner)
                          : "—"}
                    </td>
                    <td className="px-4 py-2.5 text-slate-600 dark:text-slate-300">
                      {file.uploadedBy?.name || "Employee"}
                    </td>
                    <td className="px-4 py-2.5 text-slate-500 dark:text-slate-400">
                      {new Date(file.createdAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-2.5 text-slate-500 dark:text-slate-400">{formatBytes(file.sizeBytes)}</td>
                    <td className="px-4 py-2.5 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <a href={file.downloadUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 py-1.5 px-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-xs rounded-lg transition-all">
                          <Eye className="size-4" aria-hidden="true" />
                          Open
                        </a>
                        <a href={`${file.downloadUrl}?download=true`} className="inline-flex items-center gap-1.5 py-1.5 px-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-xs rounded-lg transition-all">
                          <Download className="size-4" aria-hidden="true" />
                          Download
                        </a>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <ListPagination
          page={currentPage}
          totalPages={totalPages}
          totalItems={filteredFiles.length}
          rowsPerPage={rowsPerPage}
          onPageChange={setPage}
          onRowsPerPageChange={setRowsPerPage}
          itemLabel="files"
        />
      </div>
    </div>
  );
}
