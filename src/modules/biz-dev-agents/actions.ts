"use server";

import { getSession } from "@/lib/auth";
import { requirePermission } from "@/lib/rbac";
import { revalidatePath } from "next/cache";
import { runDiscoveryOnce } from "./agent-runtime/run-discovery";
import { runProspectFinder } from "./agent-runtime/run-prospect-finder";
import { runMarketing } from "./agent-runtime/run-marketing";
import { runSales } from "./agent-runtime/run-sales";
import { createCampaignFromNiche, getDashboardOverview } from "./service";

export async function getBizDevLiveMetricsAction() {
  const session = await getSession();
  if (!session) throw new Error("Not authenticated");
  await requirePermission(session.user.id, "biz_dev.access");
  return getDashboardOverview(session.user.orgId!);
}

export async function runDiscoveryAction(): Promise<void> {
  const session = await getSession();
  if (!session) throw new Error("Not authenticated");
  await requirePermission(session.user.id, "biz_dev.niche.manage");

  await runDiscoveryOnce(session.user.orgId!);
  revalidatePath("/biz-dev/niches");
}

export async function focusOnNicheAction(formData: FormData) {
  const session = await getSession();
  if (!session) throw new Error("Not authenticated");
  await requirePermission(session.user.id, "biz_dev.niche.manage");

  const nicheId = String(formData.get("nicheId"));
  const name = String(formData.get("campaignName") ?? "").trim();
  const startMonthRaw = String(formData.get("startMonth") ?? "");
  if (!nicheId || !name || !startMonthRaw) {
    throw new Error("Niche, campaign name, and start month are required");
  }

  await createCampaignFromNiche({
    orgId: session.user.orgId!,
    nicheId,
    name,
    startMonth: new Date(`${startMonthRaw}-01`),
    createdById: session.user.id,
  });

  revalidatePath("/biz-dev/niches");
  revalidatePath("/biz-dev");
}

export async function runProspectFinderAction(formData: FormData): Promise<void> {
  const session = await getSession();
  if (!session) throw new Error("Not authenticated");
  await requirePermission(session.user.id, "biz_dev.campaign.manage");

  const campaignId = String(formData.get("campaignId"));
  if (!campaignId) throw new Error("campaignId is required");

  await runProspectFinder(session.user.orgId!, campaignId);
  revalidatePath(`/biz-dev/campaigns/${campaignId}`);
}

export async function runMarketingAction(formData: FormData): Promise<void> {
  const session = await getSession();
  if (!session) throw new Error("Not authenticated");
  await requirePermission(session.user.id, "biz_dev.campaign.manage");

  const campaignId = String(formData.get("campaignId"));
  if (!campaignId) throw new Error("campaignId is required");

  await runMarketing(session.user.orgId!, campaignId);
  revalidatePath(`/biz-dev/campaigns/${campaignId}`);
}

export async function runSalesAction(formData: FormData): Promise<void> {
  const session = await getSession();
  if (!session) throw new Error("Not authenticated");
  await requirePermission(session.user.id, "biz_dev.campaign.manage");

  const campaignId = String(formData.get("campaignId"));
  if (!campaignId) throw new Error("campaignId is required");

  await runSales(session.user.orgId!, campaignId);
  revalidatePath(`/biz-dev/campaigns/${campaignId}`);
}
