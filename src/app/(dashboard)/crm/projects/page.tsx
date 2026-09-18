import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { listProjects } from "@/modules/crm/service";
import { requirePermission } from "@/lib/rbac";
import { AlertTriangle, Search, FolderKanban, Calendar, Save } from "lucide-react";
import { createProjectAction, deleteProjectAction } from "@/modules/crm/actions";
import { DeleteRecordButton } from "@/modules/crm/components/delete-record-button";

interface SearchParams {
  search?: string;
}

const fieldClass =
  "w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-(--frappe-primary-soft-border) focus:border-(--frappe-primary) transition-colors";

const labelClass = "block text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-1";

export default async function CrmProjectsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const session = await getSession();
  if (!session?.user) redirect("/login");

  const orgId = session.user.orgId;
  if (!orgId) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-10 flex flex-col items-center text-center">
        <AlertTriangle size={22} className="text-rose-500 mb-2" />
        <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">Configuration required</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Missing organisation context.</p>
      </div>
    );
  }

  try {
    await requirePermission(session.user.id, "crm.project.manage");
  } catch {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-10 flex flex-col items-center text-center">
        <AlertTriangle size={22} className="text-amber-500 mb-2" />
        <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">Access restricted</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          You do not have permission to view CRM operational projects.
        </p>
      </div>
    );
  }

  const awaitedParams = await searchParams;
  const search = awaitedParams.search || "";

  const projects = await listProjects(orgId, { search });

  const [accounts, employees] = await Promise.all([
    db.crmAccount.findMany({
      where: { orgId },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    db.user.findMany({
      where: { orgId },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
  ]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
      <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-5 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider">
            Active Operations
          </h3>
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            {projects.length} running projects
          </span>
        </div>

        <form method="GET" className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            name="search"
            defaultValue={search}
            placeholder="Search projects by name..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-(--frappe-primary-soft-border) focus:border-(--frappe-primary) transition-colors"
          />
        </form>

        {projects.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-6 text-center">
            <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-2">
              <FolderKanban size={20} className="text-slate-400" />
            </div>
            <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
              No operational projects tracked.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {projects.map((project) => (
              <div key={project.id} className="py-4 flex items-center justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <span className="font-semibold text-slate-900 dark:text-slate-100 text-sm block truncate">
                    {project.name}
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400 block mt-0.5">
                    Client: {project.account?.name || "No Account"} • Status: {project.status}
                  </span>
                  <div className="flex gap-4 text-[11px] text-slate-500 dark:text-slate-400 mt-1.5">
                    {project.startDate ? (
                      <span className="flex items-center gap-1">
                        <Calendar size={12} />
                        Start: {new Date(project.startDate).toLocaleDateString("en-IN")}
                      </span>
                    ) : null}
                    {project.endDate ? (
                      <span className="flex items-center gap-1">
                        <Calendar size={12} />
                        Target: {new Date(project.endDate).toLocaleDateString("en-IN")}
                      </span>
                    ) : null}
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span
                    className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                      project.status === "COMPLETED"
                        ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400"
                        : "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400"
                    }`}
                  >
                    {project.status.replace("_", " ")}
                  </span>
                  <DeleteRecordButton
                    recordId={project.id}
                    deleteAction={deleteProjectAction}
                    confirmMessage="Are you sure you want to delete this project?"
                    className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer shrink-0 transition-colors"
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-5">
        <div className="flex items-center gap-2 border-b border-slate-100 dark:border-slate-800 pb-3 mb-4">
          <FolderKanban size={16} className="text-(--frappe-primary)" />
          <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider">
            Start Operation Project
          </h3>
        </div>

        <form
          action={async (fd) => {
            "use server";
            await createProjectAction(fd);
          }}
          className="space-y-4"
        >
          <div>
            <label className={labelClass}>Project Title *</label>
            <input
              type="text"
              name="name"
              placeholder="e.g. Adarsh Cargo Dispatch setup"
              className={fieldClass}
              required
            />
          </div>
          <div>
            <label className={labelClass}>Linked Client Account *</label>
            <select name="accountId" className={`${fieldClass} appearance-none`} required defaultValue="">
              <option value="" disabled>
                Select Customer
              </option>
              {accounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.name}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Start Date</label>
              <input type="date" name="startDate" className={fieldClass} />
            </div>
            <div>
              <label className={labelClass}>End Date</label>
              <input type="date" name="endDate" className={fieldClass} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Status</label>
              <select name="status" defaultValue="PLANNING" className={`${fieldClass} appearance-none`}>
                <option value="PLANNING">Planning</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="ON_HOLD">On Hold</option>
                <option value="COMPLETED">Completed</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Project Owner *</label>
              <select name="ownerId" className={`${fieldClass} appearance-none`} required>
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className={labelClass}>Description</label>
            <textarea name="description" placeholder="Log operational instructions..." rows={3} className={fieldClass} />
          </div>
          <button
            type="submit"
            className="w-full flex items-center justify-center gap-1.5 py-2.5 bg-(--frappe-primary) hover:bg-(--frappe-primary-hover) text-white font-semibold text-sm rounded-xl shadow-sm transition-colors"
          >
            <Save size={14} />
            <span>Launch Project</span>
          </button>
        </form>
      </div>
    </div>
  );
}
