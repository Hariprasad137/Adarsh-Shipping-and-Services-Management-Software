/**
 * Reusable rate-request email templates. Org-wide, not per-owner — any user
 * in the org can list and use any template regardless of who created it;
 * `createdById` is attribution only, never an access filter.
 */

import { db } from "@/lib/db";

export class RateRequestTemplateError extends Error {}

export async function listRateRequestTemplates(orgId: string) {
  return db.crmRateRequestTemplate.findMany({
    where: { orgId },
    orderBy: { name: "asc" },
    include: { createdBy: { select: { name: true } } },
  });
}

export async function createRateRequestTemplate(params: {
  orgId: string;
  createdById: string;
  name: string;
  subject: string;
  body: string;
}) {
  const name = params.name.trim();
  const subject = params.subject.trim();
  const body = params.body;
  if (!name) throw new RateRequestTemplateError("Template name is required.");
  if (!subject) throw new RateRequestTemplateError("Template subject is required.");
  if (!body.trim()) throw new RateRequestTemplateError("Template body is required.");

  const clash = await db.crmRateRequestTemplate.findFirst({
    where: { orgId: params.orgId, name },
    select: { id: true },
  });
  if (clash) throw new RateRequestTemplateError(`A template named "${name}" already exists.`);

  return db.crmRateRequestTemplate.create({
    data: { orgId: params.orgId, createdById: params.createdById, name, subject, body },
  });
}

export async function deleteRateRequestTemplate(orgId: string, id: string) {
  const existing = await db.crmRateRequestTemplate.findFirst({ where: { id, orgId }, select: { id: true } });
  if (!existing) throw new RateRequestTemplateError("Template not found.");
  return db.crmRateRequestTemplate.delete({ where: { id } });
}
