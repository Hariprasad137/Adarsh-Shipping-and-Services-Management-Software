import { getSession } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { redirect } from "next/navigation";
import { listThreads } from "@/modules/alpha-testing/service";
import { AlphaTestingClient } from "./alpha-testing-client";

export default async function AlphaTestingPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const [canView, canCreate] = await Promise.all([
    can(session.user.id, "alpha_testing.thread.manage"),
    can(session.user.id, "alpha_testing.thread.create"),
  ]);
  if (!canView && !canCreate) redirect("/dashboard");

  const threads = await listThreads(session.user.orgId!, {
    reporterUserId: canView ? undefined : session.user.id,
  });

  return (
    <AlphaTestingClient
      initialThreads={threads.map((t) => ({
        id: t.id,
        title: t.title,
        category: t.category,
        priority: t.priority,
        severity: t.severity,
        status: t.status,
        module: t.module,
        reporter: t.reporter.name,
        reporterIsAgent: t.reporterIsAgent,
        assignee: t.assignee?.name ?? null,
        commentCount: t._count.comments,
        createdAt: t.createdAt.toISOString(),
      }))}
      canManage={canView}
    />
  );
}
