"use client";

import { useState, useEffect } from "react";
import { Add, DocumentAdd, Star, StarFilled } from "@carbon/icons-react";

type Resume = {
  id: string;
  name: string;
  version: number;
  isBase: boolean;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
  updatedAt: string;
};

const cardClass =
  "rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs";

const inputClass =
  "h-9 w-full min-w-0 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 outline-none focus:border-(--frappe-primary) focus:ring-2 focus:ring-(--frappe-primary-soft)";

const primaryBtnClass =
  "inline-flex items-center gap-1.5 py-2.5 px-4 bg-gradient-to-r from-indigo-600 via-indigo-700 to-indigo-600 hover:from-indigo-700 hover:to-indigo-800 text-white font-semibold text-sm rounded-xl shadow-lg shadow-indigo-600/25 transition-all active:scale-[0.99] disabled:opacity-60";

const secondaryBtnClass =
  "py-2.5 px-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-sm rounded-xl transition-all disabled:opacity-60";

function FieldLabel({ children }: { children: React.ReactNode }) {
  return (
    <label className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">
      {children}
    </label>
  );
}

export default function CareerResumesPage() {
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [addForm, setAddForm] = useState({
    name: "",
    fileKey: "",
    fileName: "",
    mimeType: "application/pdf",
    sizeBytes: 0,
    isBase: false,
  });
  const [adding, setAdding] = useState(false);

  const load = async () => {
    setLoading(true);
    const res = await fetch("/api/recruit/jobseeker/resumes");
    if (res.ok) {
      const data = await res.json();
      setResumes(data.data ?? []);
    }
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addForm.name || !addForm.fileName) return;
    setAdding(true);
    const res = await fetch("/api/recruit/jobseeker/resumes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...addForm,
        fileKey: addForm.fileKey || addForm.fileName,
        sizeBytes: addForm.sizeBytes || 1,
      }),
    });
    if (res.ok) {
      setShowAdd(false);
      setAddForm({
        name: "",
        fileKey: "",
        fileName: "",
        mimeType: "application/pdf",
        sizeBytes: 0,
        isBase: false,
      });
      load();
    }
    setAdding(false);
  };

  const setBase = async (id: string) => {
    await fetch("/api/recruit/jobseeker/resumes", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, isBase: true }),
    });
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-800 dark:text-slate-100">
            My Resumes
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Manage your resume versions — private to you
          </p>
        </div>
        <button type="button" onClick={() => setShowAdd(!showAdd)} className={primaryBtnClass}>
          <Add size={16} />
          Add Resume
        </button>
      </div>

      {showAdd && (
        <form onSubmit={handleAdd} className={`space-y-3 p-5 ${cardClass}`}>
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">Register Resume</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Register an existing resume file by name. File upload integration
            connects here.
          </p>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel>Label / Version Name *</FieldLabel>
              <input
                required
                value={addForm.name}
                onChange={(e) =>
                  setAddForm((f) => ({ ...f, name: e.target.value }))
                }
                className={inputClass}
                placeholder="e.g. Senior Engineer v3"
              />
            </div>
            <div>
              <FieldLabel>File Name *</FieldLabel>
              <input
                required
                value={addForm.fileName}
                onChange={(e) =>
                  setAddForm((f) => ({ ...f, fileName: e.target.value }))
                }
                className={inputClass}
                placeholder="resume-2026.pdf"
              />
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
            <input
              type="checkbox"
              checked={addForm.isBase}
              onChange={(e) =>
                setAddForm((f) => ({ ...f, isBase: e.target.checked }))
              }
              className="size-4 rounded border-slate-300 dark:border-slate-600 accent-(--frappe-primary)"
            />
            Mark as base / master resume
          </label>
          <div className="flex gap-2">
            <button type="submit" disabled={adding} className={primaryBtnClass}>
              {adding ? "Saving..." : "Save"}
            </button>
            <button type="button" onClick={() => setShowAdd(false)} className={secondaryBtnClass}>
              Cancel
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <p className="text-sm text-slate-500 dark:text-slate-400">Loading resumes...</p>
      ) : resumes.length === 0 ? (
        <div className={`border-dashed p-12 text-center ${cardClass}`}>
          <DocumentAdd size={40} className="mx-auto mb-3 text-slate-400" />
          <p className="font-bold text-slate-800 dark:text-slate-100">No resumes yet</p>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Register your first resume to start tracking tailored versions
          </p>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {resumes.map((r) => (
            <div
              key={r.id}
              className={`relative flex flex-col gap-3 p-4 ${
                r.isBase ? "border-(--frappe-primary) shadow-xs" : "border-slate-200/90 dark:border-slate-800"
              } rounded-2xl border bg-white dark:bg-slate-900`}
            >
              {r.isBase && (
                <span className="absolute right-3 top-3 flex items-center gap-1 rounded-full bg-(--frappe-primary-soft) px-2 py-0.5 text-[10px] font-bold text-(--frappe-primary-strong)">
                  <StarFilled size={10} />
                  BASE
                </span>
              )}
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-(--frappe-primary-soft)">
                  <DocumentAdd size={18} className="text-(--frappe-primary)" />
                </div>
                <div className="min-w-0 flex-1 pr-12">
                  <p className="truncate font-bold text-slate-800 dark:text-slate-100">
                    {r.name}
                  </p>
                  <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                    v{r.version}
                  </p>
                </div>
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Updated {new Date(r.updatedAt).toLocaleDateString()}
                <span className="ml-2">
                  · {Math.round(r.sizeBytes / 1024)} KB
                </span>
              </div>
              {!r.isBase && (
                <button
                  type="button"
                  onClick={() => setBase(r.id)}
                  className="flex items-center gap-1 text-xs text-slate-500 hover:text-(--frappe-primary) dark:text-slate-400"
                >
                  <Star size={12} />
                  Set as base
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
