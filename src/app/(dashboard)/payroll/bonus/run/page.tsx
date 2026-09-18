import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getSession } from "@/lib/auth";
import { requirePermission } from "@/lib/rbac";
import { BonusRunClient } from "@/modules/payroll/components/bonus-run-client";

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

export default async function PayrollBonusRunPage() {
  const session = await getSession();
  if (!session?.user) redirect("/login");
  await requirePermission(session.user.id, "hrms.salary.manage");

  return (
    <div className="space-y-4">
      <Link
        href="/payroll/settings/statutory/bonus"
        className="inline-flex items-center gap-1 text-sm text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to Bonus Settings
      </Link>
      <Panel>
        <SectionHeading index="01" title="Statutory Bonus Run" description="Preview eligible employees for a fiscal year, then confirm to post the run." />
        <BonusRunClient />
      </Panel>
    </div>
  );
}
