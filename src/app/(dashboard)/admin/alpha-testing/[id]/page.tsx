import { getSession } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { redirect, notFound } from "next/navigation";
import { getThread } from "@/modules/alpha-testing/service";
import { ThreadDetailClient } from "./thread-detail-client";

export default async function AlphaTestThreadPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/login");

  const [canView, canManage] = await Promise.all([
    can(session.user.id, "alpha_testing.thread.create"),
    can(session.user.id, "alpha_testing.thread.manage"),
  ]);
  if (!canView && !canManage) redirect("/dashboard");

  const { id } = await params;
  const thread = await getThread(session.user.orgId!, id);
  if (!thread) notFound();

  if (!canManage && thread.reporterUserId !== session.user.id) redirect("/admin/alpha-testing");

  return (
    <ThreadDetailClient
      thread={{
        id: thread.id,
        title: thread.title,
        description: thread.description,
        category: thread.category,
        priority: thread.priority,
        severity: thread.severity,
        status: thread.status,
        module: thread.module,
        page: thread.page,
        reporter: thread.reporter.name,
        reporterIsAgent: thread.reporterIsAgent,
        assignee: thread.assignee?.name ?? null,
        reproSteps: thread.reproSteps,
        expectedBehavior: thread.expectedBehavior,
        actualBehavior: thread.actualBehavior,
        resolutionDetails: thread.resolutionDetails,
        fixReference: thread.fixReference,
        verificationStatus: thread.verificationStatus,
        createdAt: thread.createdAt.toISOString(),
        comments: thread.comments.map((c) => ({
          id: c.id,
          body: c.body,
          author: c.author.name,
          authorIsAgent: c.authorIsAgent,
          createdAt: c.createdAt.toISOString(),
        })),
        evidence: thread.evidence.map((e) => ({
          id: e.id,
          url: e.url,
          routePath: e.routePath,
          stackTrace: e.stackTrace,
          agentReasoningSummary: e.agentReasoningSummary,
          createdAt: e.createdAt.toISOString(),
        })),
      }}
      canManage={canManage}
    />
  );
}
