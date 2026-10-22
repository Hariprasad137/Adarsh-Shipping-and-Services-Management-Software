import { getSession } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { redirect } from "next/navigation";
import { listNiches } from "@/modules/biz-dev-agents/service";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { runDiscoveryAction, focusOnNicheAction } from "@/modules/biz-dev-agents/actions";

function trustTierVariant(tier?: string) {
  if (tier === "VERIFIED") return "success" as const;
  if (tier === "AI_INFERRED") return "warning" as const;
  return "secondary" as const;
}

export default async function BizDevNichesPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const canManage = await can(session.user.id, "biz_dev.niche.manage");
  if (!(await can(session.user.id, "biz_dev.access")) && !canManage) redirect("/dashboard");

  const niches = await listNiches(session.user.orgId!);

  return (
    <div className="flex flex-col gap-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Biz-Dev Niche Discovery</h1>
          <p className="text-sm text-muted-foreground">
            Agents 1-3 (Market Niche Scout → Compliance &amp; Risk Researcher → Niche Rater). Pick a niche below to
            start a campaign — everything downstream of that is autonomous.
          </p>
        </div>
        {canManage && (
          <form action={runDiscoveryAction}>
            <Button type="submit">Run discovery now</Button>
          </form>
        )}
      </div>

      {niches.length === 0 && (
        <Card variant="plain" className="p-6 text-sm text-muted-foreground">
          No niches discovered yet. Click &ldquo;Run discovery now&rdquo; to scout the market (requires FIRECRAWL_API_KEY;
          degrades to a logged BLOCKED action if it is not configured).
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {niches.map((niche) => {
          const latestReport = niche.complianceReports[0];
          const latestRating = niche.ratings[0];
          return (
            <Card key={niche.id} variant="flat" className="flex flex-col gap-3 p-4">
              <div className="flex items-start justify-between gap-2">
                <h2 className="font-medium">{niche.name}</h2>
                {latestRating && (
                  <Badge variant="default">{"★".repeat(latestRating.stars)}{"☆".repeat(5 - latestRating.stars)}</Badge>
                )}
              </div>

              {latestReport && (
                <Badge variant={trustTierVariant(latestReport.trustTier)} className="w-fit">
                  {latestReport.trustTier}
                </Badge>
              )}

              {latestRating && <p className="text-sm text-muted-foreground">{latestRating.rationale}</p>}

              <div className="flex flex-wrap gap-1">
                {niche.sourceUrls.slice(0, 3).map((url) => (
                  <a
                    key={url}
                    href={url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs text-primary underline truncate max-w-45"
                  >
                    {url}
                  </a>
                ))}
              </div>

              {canManage && latestRating && (
                <form action={focusOnNicheAction} className="flex flex-col gap-2 border-t pt-3 mt-auto">
                  <Input type="hidden" name="nicheId" value={niche.id} readOnly />
                  <Input
                    name="campaignName"
                    placeholder={`${niche.name} — campaign name`}
                    required
                  />
                  <Input type="month" name="startMonth" required />
                  <Button type="submit" size="sm" variant="secondary">
                    Focus on this niche
                  </Button>
                </form>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}
