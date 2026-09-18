import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import { getSession } from "@/lib/auth";
import { listPtSlabs } from "@/modules/payroll/statutory-pt-actions";
import { PtSlabsClient } from "@/modules/payroll/components/pt-slabs-client";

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
  return (
    <header>
      <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">{title}</h2>
    </header>
  );
}

export default async function PayrollStatutoryPtPage() {
  const session = await getSession();
  if (!session?.user?.orgId) redirect("/login");

  const slabs = await listPtSlabs(session.user.orgId);

  return (
    <div className="space-y-6">
      <Link
        href="/payroll/settings/organization"
        className="inline-flex items-center gap-1 text-sm text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to Organization &amp; Taxes
      </Link>
      <Panel>
        <SectionHeading title="Professional Tax" />
        <PtSlabsClient
          slabs={slabs.map((s) => ({
            id: s.id,
            state: s.state,
            minGross: s.minGross,
            maxGross: s.maxGross,
            monthlyAmount: s.monthlyAmount,
          }))}
        />
      </Panel>
    </div>
  );
}
