import { notFound, redirect } from "next/navigation";
import { cn } from "@/lib/utils";
import { getSession } from "@/lib/auth";
import { getPayrollEmployeeDetail } from "@/modules/payroll/employee-detail-service";
import { formatPayrollDate } from "@/modules/payroll/service";
import { EditPersonalDetailsForm } from "@/modules/payroll/components/edit-personal-details-form";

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

function SectionHeading({ title, description }: { title: React.ReactNode; description?: React.ReactNode }) {
  return (
    <header>
      <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">{title}</h2>
      {description ? (
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{description}</p>
      ) : null}
    </header>
  );
}

export default async function PayrollEmployeeEditPersonalDetailsPage({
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
        <SectionHeading
          title={`${employee.name}'s personal information`}
          description="Father's Name, Differently Abled Type, Personal Email, and Residential Address are payroll-editable. Date of Birth and PAN are synced from the HRMS employee profile."
        />
        <EditPersonalDetailsForm
          initial={{
            employeeId: employee.id,
            dob: formatPayrollDate(employee.dob),
            pan: employee.pan,
            fatherName: employee.fatherName ?? "",
            differentlyAbledType: employee.differentlyAbledType ?? "",
            personalEmail: employee.personalEmail ?? "",
            presentAddress: employee.residentialAddress ?? "",
            presentStateCode: employee.residentialStateCode ?? "",
          }}
        />
      </Panel>
    </div>
  );
}
