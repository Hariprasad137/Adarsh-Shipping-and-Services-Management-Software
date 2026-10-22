import { getSession } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { redirect, notFound } from "next/navigation";
import { getCampaignDetail } from "@/modules/biz-dev-agents/service";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { runProspectFinderAction, runMarketingAction, runSalesAction } from "@/modules/biz-dev-agents/actions";
import { AgentChatFeed } from "@/modules/biz-dev-agents/components/agent-chat-feed";

function trustTierVariant(tier: string) {
  if (tier === "VERIFIED") return "success" as const;
  if (tier === "AI_INFERRED") return "warning" as const;
  return "secondary" as const;
}

export default async function BizDevCampaignDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getSession();
  if (!session) redirect("/login");

  const canManage = await can(session.user.id, "biz_dev.campaign.manage");
  if (!(await can(session.user.id, "biz_dev.access")) && !canManage) redirect("/dashboard");

  const campaign = await getCampaignDetail(session.user.orgId!, id);
  if (!campaign) notFound();

  return (
    <div className="flex flex-col gap-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">{campaign.name}</h1>
          <p className="text-sm text-muted-foreground">
            Niche: {campaign.niche.name} · Status: {campaign.status}
          </p>
        </div>
        {canManage && (
          <div className="flex gap-2">
            <form action={runProspectFinderAction}>
              <Input type="hidden" name="campaignId" value={campaign.id} readOnly />
              <Button type="submit">Find prospects</Button>
            </form>
            <form action={runMarketingAction}>
              <Input type="hidden" name="campaignId" value={campaign.id} readOnly />
              <Button type="submit" variant="secondary">
                Draft marketing
              </Button>
            </form>
            <form action={runSalesAction}>
              <Input type="hidden" name="campaignId" value={campaign.id} readOnly />
              <Button type="submit" variant="secondary">
                Run sales pitch
              </Button>
            </form>
          </div>
        )}
      </div>

      <AgentChatFeed campaignId={campaign.id} />

      <Card variant="flat" className="p-4">
        <h2 className="mb-3 font-medium">Prospects ({campaign.prospects.length})</h2>
        {campaign.prospects.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No prospects found yet. Click &ldquo;Find prospects now&rdquo; to run Agent 4 (requires
            FIRECRAWL_API_KEY).
          </p>
        ) : (
          <div className="flex flex-col gap-2">
            {campaign.prospects.map((p) => (
              <div key={p.id} className="flex items-center justify-between gap-3 border-b pb-2 text-sm">
                <div>
                  <span className="font-medium">{p.companyName}</span>
                  {p.country && <span className="text-muted-foreground"> · {p.country}</span>}
                  {p.contactEmail && <span className="text-muted-foreground"> · {p.contactEmail}</span>}
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={trustTierVariant(p.dataTrustTier)}>{p.dataTrustTier}</Badge>
                  <a href={p.sourceUrl} target="_blank" rel="noreferrer" className="text-xs text-primary underline">
                    source
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card variant="flat" className="p-4">
        <h2 className="mb-3 font-medium">Sales threads ({campaign.threads.length})</h2>
        {campaign.threads.length === 0 ? (
          <p className="text-sm text-muted-foreground">No pitches sent yet — run &ldquo;Run sales pitch&rdquo; after marketing has drafted outreach.</p>
        ) : (
          <div className="flex flex-col gap-2 text-sm">
            {campaign.threads.map((t) => (
              <div key={t.id} className="border-b pb-2">
                <p>{t.pitchDraft}</p>
                <p className="text-xs text-muted-foreground">
                  Meeting requested {t.meetingRequestedAt ? new Date(t.meetingRequestedAt).toLocaleDateString() : "—"}
                  {t.crmDealId ? " · converted to deal" : " · CRM lead created"}
                </p>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card variant="flat" className="p-4">
        <h2 className="mb-3 font-medium">Strategy budgets</h2>
        <div className="flex flex-col gap-2 text-sm">
          {campaign.budgets.map((b) => (
            <div key={b.id} className="flex items-center justify-between border-b pb-2">
              <span>
                {b.agentRole} — {b.strategyLabel}
              </span>
              <div className="flex items-center gap-2">
                <span className="text-muted-foreground">
                  {b.tokensSpent}/{b.tokenBudget} tokens · ${b.usdCostEstimate.toFixed(4)}
                </span>
                <Badge variant={b.status === "ACTIVE" ? "success" : b.status === "EXHAUSTED_FIRED" ? "destructive" : "secondary"}>
                  {b.status}
                </Badge>
              </div>
            </div>
          ))}
          {campaign.budgets.length === 0 && <p className="text-muted-foreground">No agent activity yet.</p>}
        </div>
      </Card>
    </div>
  );
}
