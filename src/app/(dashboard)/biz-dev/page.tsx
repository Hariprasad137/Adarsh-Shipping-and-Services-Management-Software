import { getSession } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { redirect } from "next/navigation";
import { Bot } from "lucide-react";
import { WorkspacePageHeader, WorkspacePanel, WorkspaceSectionHeading } from "@/components/layout/workspace";
import { ButtonLink } from "@/components/ui/button";
import { TrendAreaChart } from "@/components/data-display/dashboard-live-charts";
import { getDashboardOverview } from "@/modules/biz-dev-agents/service";
import { LiveMetricsStrip } from "@/modules/biz-dev-agents/components/live-metrics-strip";
import { AgentChatFeed } from "@/modules/biz-dev-agents/components/agent-chat-feed";

export default async function BizDevOverviewPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!(await can(session.user.id, "biz_dev.access"))) redirect("/dashboard");

  const overview = await getDashboardOverview(session.user.orgId!);

  return (
    <div className="space-y-6">
      <WorkspacePageHeader
        eyebrow="AUTONOMOUS BIZ-DEV"
        icon={<Bot className="size-5.5" strokeWidth={1.9} aria-hidden="true" />}
        title="Biz-Dev Agent Pod"
        description="Six agents — niche scout, compliance researcher, niche rater, prospect finder, marketing, and sales — run the pipeline from market discovery to a CRM-ready lead. Token/credit spend is their literal operating budget."
        actions={
          <>
            <ButtonLink href="/biz-dev/niches" variant="secondary">
              Niche discovery
            </ButtonLink>
            <ButtonLink href="/biz-dev/campaigns">Campaigns</ButtonLink>
          </>
        }
      />

      <LiveMetricsStrip initial={overview} />

      <div className="grid gap-4 lg:grid-cols-2">
        <WorkspacePanel>
          <WorkspaceSectionHeading index={1} title="AI spend — last 7 days" level={3} />
          <TrendAreaChart series={overview.spendTrend} tone="success" height={120} className="mt-3" />
        </WorkspacePanel>

        <WorkspacePanel className="flex flex-col">
          <WorkspaceSectionHeading index={2} title="Live agent activity" level={3} />
          <div className="mt-3 flex-1">
            <AgentChatFeed />
          </div>
        </WorkspacePanel>
      </div>
    </div>
  );
}
