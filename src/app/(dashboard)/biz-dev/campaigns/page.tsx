import { getSession } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { redirect } from "next/navigation";
import Link from "next/link";
import { listCampaigns } from "@/modules/biz-dev-agents/service";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default async function BizDevCampaignsPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!(await can(session.user.id, "biz_dev.access"))) redirect("/dashboard");

  const campaigns = await listCampaigns(session.user.orgId!);

  return (
    <div className="flex flex-col gap-6 p-6">
      <h1 className="text-xl font-semibold">Biz-Dev Campaigns</h1>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {campaigns.map((c) => (
          <Link key={c.id} href={`/biz-dev/campaigns/${c.id}`}>
            <Card variant="interactive" className="flex flex-col gap-2 p-4">
              <div className="flex items-center justify-between">
                <h2 className="font-medium">{c.name}</h2>
                <Badge variant={c.status === "ACTIVE" ? "success" : "secondary"}>{c.status}</Badge>
              </div>
              <p className="text-sm text-muted-foreground">Niche: {c.niche.name}</p>
            </Card>
          </Link>
        ))}
        {campaigns.length === 0 && (
          <Card variant="plain" className="p-6 text-sm text-muted-foreground">
            No campaigns yet — pick a niche from Niche Discovery first.
          </Card>
        )}
      </div>
    </div>
  );
}
