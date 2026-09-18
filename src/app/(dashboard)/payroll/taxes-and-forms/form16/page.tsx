import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { getPayrollOrgTaxProfile } from "@/modules/payroll/org-tax-profile-actions";
import { listForm16Filings } from "@/modules/payroll/form16-filing-actions";
import { Form16EmployeeRow } from "@/modules/payroll/components/form16-employee-row";
import {
  PeopleTable,
  PeopleTableBody,
  PeopleTableHead,
  PeopleTableHeader,
  PeopleTableRow,
} from "@/modules/people/components";

function Panel({ className = "", ...props }: React.HTMLAttributes<HTMLElement>) {
  return (
    <section
      className={`rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4 ${className}`}
      {...props}
    />
  );
}

function SectionHeading({
  index,
  title,
  description,
}: {
  index?: string;
  title: React.ReactNode;
  description?: React.ReactNode;
}) {
  return (
    <header>
      <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
        {index ? <span className="mr-2 text-(--frappe-primary)">{index}</span> : null}
        {title}
      </h2>
      {description ? (
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{description}</p>
      ) : null}
    </header>
  );
}

function Alert({
  children,
  variant = "info",
}: {
  children: React.ReactNode;
  variant?: "info" | "warning" | "success";
}) {
  const tone =
    variant === "warning"
      ? "border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-500/10 text-amber-800 dark:text-amber-300"
      : variant === "success"
        ? "border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
        : "border-(--frappe-primary-soft-border) bg-(--frappe-primary-soft) text-(--frappe-primary-strong)";
  return (
    <div role="alert" className={`rounded-xl border px-4 py-3 text-sm ${tone}`}>
      {children}
    </div>
  );
}

function currentFiscalYear() {
  const now = new Date();
  const startYear = now.getUTCMonth() >= 3 ? now.getUTCFullYear() : now.getUTCFullYear() - 1;
  return `${startYear}-${String((startYear + 1) % 100).padStart(2, "0")}`;
}

// Phase 28, rebuilt 2026-08-25: real PDF generation (estimated Part B —
// see the banner on the PDF itself) replaces the static "not implemented"
// step list. E-filing to the govt. portal is still a manual-tracking stub
// (Form16Filing) — this repo has no GSP API credentials or DSC-signing
// infrastructure, and fabricating that integration isn't appropriate.
export default async function PayrollForm16Page() {
  const session = await getSession();
  if (!session?.user?.orgId) redirect("/login");
  const orgId = session.user.orgId;

  const fiscalYear = currentFiscalYear();
  const [profile, employees, filings] = await Promise.all([
    getPayrollOrgTaxProfile(orgId),
    db.user.findMany({
      where: { orgId, active: true },
      select: { id: true, name: true, employeeNumber: true },
      orderBy: { name: "asc" },
    }),
    listForm16Filings(orgId, fiscalYear),
  ]);
  const deductorFound = Boolean(profile?.pan && profile?.tan);
  const filingByEmployee = new Map(filings.map((f) => [f.employeeId, f]));

  return (
    <div className="space-y-6">
      <Link
        href="/payroll/taxes-and-forms"
        className="inline-flex items-center gap-1 text-sm text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to Taxes &amp; Forms
      </Link>

      <Panel>
        <SectionHeading
          index="01"
          title={`Form 16 — Financial Year ${fiscalYear}`}
          description="Verify your tax deductor before generating Form 16."
        />
        {deductorFound ? (
          <Alert variant="success">
            Tax deductor verified — PAN {profile?.pan}, TAN {profile?.tan}.
          </Alert>
        ) : (
          <Alert variant="warning">
            Tax Deductor is not found.{" "}
            <Link href="/payroll/settings/organization" className="underline">
              Add Tax Deductor
            </Link>
          </Alert>
        )}
      </Panel>

      {deductorFound ? (
        <Panel>
          <SectionHeading
            index="02"
            title="Generate & track filing"
            description="Each PDF is an estimate (see the banner on the document) — verify before filing, then record the outcome here."
          />
          <PeopleTable>
            <PeopleTableHeader>
              <PeopleTableRow>
                <PeopleTableHead>Employee</PeopleTableHead>
                <PeopleTableHead>Status</PeopleTableHead>
                <PeopleTableHead>Actions</PeopleTableHead>
              </PeopleTableRow>
            </PeopleTableHeader>
            <PeopleTableBody>
              {employees.map((employee) => (
                <Form16EmployeeRow
                  key={employee.id}
                  employeeId={employee.id}
                  employeeName={employee.name}
                  employeeNumber={employee.employeeNumber == null ? "-" : String(employee.employeeNumber)}
                  fiscalYear={fiscalYear}
                  status={(filingByEmployee.get(employee.id)?.status as "NOT_FILED" | "GENERATED" | "FILED") ?? "NOT_FILED"}
                />
              ))}
            </PeopleTableBody>
          </PeopleTable>
        </Panel>
      ) : null}
    </div>
  );
}
