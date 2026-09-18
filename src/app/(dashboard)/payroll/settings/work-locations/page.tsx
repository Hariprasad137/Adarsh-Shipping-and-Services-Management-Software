import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";

function Panel({ className, ...props }: React.HTMLAttributes<HTMLElement>) {
  return (
    <section
      className={cn(
        "rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4",
        className,
      )}
      {...props}
    />
  );
}

function SectionHeading({
  title,
  description,
  actions,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">{title}</h2>
        {description ? (
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{description}</p>
        ) : null}
      </div>
      {actions ? <div>{actions}</div> : null}
    </header>
  );
}

const secondaryButtonClass =
  "inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800";

function SimpleTable({
  columns,
  rows,
}: {
  columns: string[];
  rows: { key: string; cells: React.ReactNode[] }[];
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
            {columns.map((column) => (
              <th key={column} className="py-2 pr-4">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.key} className="border-b border-slate-100 dark:border-slate-800/60">
              {row.cells.map((cell, index) => (
                <td key={index} className="py-2 pr-4 text-slate-900 dark:text-slate-100">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// Phase 10: work locations / departments / designations are NOT duplicated
// here — Branch and Department are canonical HRMS masters
// (docs/payroll/MONOLITH_PAYROLL_INTEGRATION_MAP.md, section 1). This page
// is Payroll's read-only, payroll-scoped view of them, linking to the
// canonical HRMS org-structure manager for edits. Designation has no
// separate master table in this repo — it is a free-text field on User, so
// it is shown as the distinct set of values currently in use.
export default async function PayrollWorkLocationsPage() {
  const session = await getSession();
  if (!session?.user?.orgId) redirect("/login");
  const orgId = session.user.orgId;

  const [branches, departments, designationRows] = await Promise.all([
    db.branch.findMany({
      where: { orgId },
      select: { id: true, name: true, _count: { select: { users: true } } },
      orderBy: { name: "asc" },
    }),
    db.department.findMany({
      where: { orgId },
      select: { id: true, name: true, _count: { select: { users: true } } },
      orderBy: { name: "asc" },
    }),
    db.user.findMany({
      where: { orgId, designation: { not: null } },
      select: { designation: true },
      distinct: ["designation"],
      orderBy: { designation: "asc" },
    }),
  ]);

  return (
    <div className="space-y-6">
      <Link
        href="/payroll/settings"
        className="inline-flex items-center gap-1 text-sm text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to Settings
      </Link>

      <Panel>
        <SectionHeading
          title="Work Locations"
          description="Canonical HRMS branches. Payroll reads these directly — no duplicate master."
          actions={
            <Link className={secondaryButtonClass} href="/hrms/org-structure">
              Manage in HRMS
            </Link>
          }
        />
        {branches.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">No branches configured yet.</p>
        ) : (
          <SimpleTable
            columns={["Name", "Employees"]}
            rows={branches.map((branch) => ({
              key: branch.id,
              cells: [branch.name, branch._count.users],
            }))}
          />
        )}
      </Panel>

      <Panel>
        <SectionHeading
          title="Departments"
          description="Canonical HRMS departments."
          actions={
            <Link className={secondaryButtonClass} href="/hrms/org-structure">
              Manage in HRMS
            </Link>
          }
        />
        {departments.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">No departments configured yet.</p>
        ) : (
          <SimpleTable
            columns={["Name", "Employees"]}
            rows={departments.map((department) => ({
              key: department.id,
              cells: [department.name, department._count.users],
            }))}
          />
        )}
      </Panel>

      <Panel>
        <SectionHeading
          title="Designations"
          description="Designation is a free-text field on the employee record in this repository — there is no separate designation master to manage. Shown here are the distinct values currently in use."
        />
        {designationRows.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">No designations recorded yet.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {designationRows.map((row) => (
              <span
                key={row.designation}
                className="rounded-full border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 px-3 py-1 text-xs text-slate-900 dark:text-slate-100"
              >
                {row.designation}
              </span>
            ))}
          </div>
        )}
      </Panel>
    </div>
  );
}
