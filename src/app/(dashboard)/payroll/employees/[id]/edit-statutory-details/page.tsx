import { notFound, redirect } from "next/navigation";
import { cn } from "@/lib/utils";
import { getSession } from "@/lib/auth";
import { getPayrollEmployeeDetail } from "@/modules/payroll/employee-detail-service";
import { EditStatutoryDetailsForm } from "@/modules/payroll/components/edit-statutory-details-form";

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

function SectionHeading({ title }: { title: React.ReactNode }) {
  return <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">{title}</h2>;
}

export default async function PayrollEmployeeEditStatutoryDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getSession();
  if (!session?.user?.orgId) redirect("/login");

  const { id } = await params;
  const employee = await getPayrollEmployeeDetail(session.user.orgId, id);
  if (!employee) notFound();

  return (
    <div className="space-y-6">
      <Panel>
        <SectionHeading title={`${employee.name}'s statutory information`} />
        <EditStatutoryDetailsForm
          initial={{
            employeeId: employee.id,
            pfAccountNumber: employee.pfAccountNumber ?? "",
            uan: employee.uan ?? "",
            contributeToEps: employee.contributeToEps,
            esiInsuranceNumber: employee.esiInsuranceNumber ?? "",
            professionalTaxOptIn: employee.statutory.professionalTaxEnabled,
          }}
        />
      </Panel>
    </div>
  );
}
