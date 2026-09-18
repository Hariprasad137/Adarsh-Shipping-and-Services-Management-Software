import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import { getSession } from "@/lib/auth";
import { listAutomationRules, listAutomationLogs } from "@/modules/payroll/automation-actions";
import { AutomationRulesClient } from "@/modules/payroll/components/automation-rules-client";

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
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
}) {
  return (
    <header>
      <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">{title}</h2>
      {description ? (
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{description}</p>
      ) : null}
    </header>
  );
}

function Alert({ children }: { children: React.ReactNode }) {
  return (
    <div
      role="alert"
      className="rounded-xl border border-(--frappe-primary-soft-border) bg-(--frappe-primary-soft) px-4 py-3 text-sm text-(--frappe-primary-strong)"
    >
      {children}
    </div>
  );
}

// Scoped payroll automation, not a generic workflow engine: a fixed set of
// real payroll lifecycle triggers wired to real existing actions
// (notification, to-do task). No custom trigger/action authoring.
export default async function PayrollAutomationPage() {
  const session = await getSession();
  if (!session?.user?.orgId) redirect("/login");

  const [rules, logs] = await Promise.all([
    listAutomationRules(session.user.orgId),
    listAutomationLogs(session.user.orgId),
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
          title="Payroll Automation"
          description="Fixed set of real payroll triggers wired to real actions — not a generic workflow builder."
        />
        <Alert>
          Only two triggers are wired to real events right now: a loan being fully repaid (manual
          or auto payroll-deduction), and a salary revision being approved. &quot;Notify manager&quot; needs
          the employee to have a manager set in HRMS; &quot;Notify HR&quot;/&quot;Create to-do&quot; go to every
          user with salary-management permission.
        </Alert>
        <AutomationRulesClient
          rules={rules.map((r) => ({ id: r.id, trigger: r.trigger, actionType: r.actionType, enabled: r.enabled }))}
          logs={logs.map((l) => ({ id: l.id, triggeredAt: l.triggeredAt.toISOString(), subjectType: l.subjectType, outcome: l.outcome, detail: l.detail }))}
        />
      </Panel>
    </div>
  );
}
