import { NextRequest } from "next/server";
import { getSessionOrUnauth, ok, err } from "@/lib/api-helpers";
import { requirePermission } from "@/lib/rbac";
import { db } from "@/lib/db";
import { Prisma } from "@/generated/prisma/client";
import { z } from "zod";

const salaryInputsSchema = z.object({
  annualCTC: z.number().positive(),
  pfType: z.enum(["CAPPED", "UNCAPPED"]),
  city: z.enum(["CHENNAI", "MUMBAI", "DELHI", "KOLKATA", "MUNDRA"]),
  monthlyIncentive: z.number().min(0),
  insurance: z.enum(["NIL", "SELF", "SELF_SPOUSE", "FAMILY", "FAMILY_PARENTS"]),
  taxRegime: z.enum(["NEW", "OLD"]),
});

const bodySchema = z.object({
  annualCTC: z.number().positive(),
  monthlyGross: z.number().positive(),
  breakup: z.record(z.string(), z.number()),
  inputs: salaryInputsSchema,
  dateOfJoining: z.string().optional(),
});

async function loadTargetEmployee(userId: string, orgId: string) {
  // Tenant scope: the target employee must belong to the caller's org.
  // EmploymentRecord has no orgId column, so it is checked via the user.
  return db.user.findFirst({
    where: { id: userId, orgId },
    select: { id: true },
  });
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { session, error } = await getSessionOrUnauth();
  if (error) return error;
  await requirePermission(session!.user.id, "hrms.salary.manage");
  const orgId = session!.user.orgId;
  if (!orgId) return err("No active organisation", 403);

  const { id: userId } = await params;
  const targetEmployee = await loadTargetEmployee(userId, orgId);
  if (!targetEmployee) return err("Employee not found", 404);

  const record = await db.employmentRecord.findUnique({
    where: { userId },
    select: { ctc: true, joinDate: true, payrollMeta: true },
  });
  if (!record) return ok(null);

  const meta =
    record.payrollMeta && typeof record.payrollMeta === "object" && !Array.isArray(record.payrollMeta)
      ? (record.payrollMeta as Record<string, unknown>)
      : {};
  const storedInputs = salaryInputsSchema.safeParse(meta.inputs);

  return ok({
    annualCTC: record.ctc,
    joinDate: record.joinDate ? record.joinDate.toISOString().slice(0, 10) : null,
    inputs: storedInputs.success ? storedInputs.data : null,
  });
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { session, error } = await getSessionOrUnauth();
  if (error) return error;
  await requirePermission(session!.user.id, "hrms.salary.manage");
  const orgId = session!.user.orgId;
  if (!orgId) return err("No active organisation", 403);

  const { id: userId } = await params;
  const targetEmployee = await loadTargetEmployee(userId, orgId);
  if (!targetEmployee) return err("Employee not found", 404);

  const parsed = bodySchema.safeParse(await req.json());
  if (!parsed.success) return err("Invalid input");

  const { annualCTC, monthlyGross, breakup, inputs, dateOfJoining } = parsed.data;
  const existing = await db.employmentRecord.findUnique({
    where: { userId },
    select: { payrollMeta: true },
  });
  const currentMeta =
    existing?.payrollMeta && typeof existing.payrollMeta === "object" && !Array.isArray(existing.payrollMeta)
      ? (existing.payrollMeta as Record<string, unknown>)
      : {};
  const nextMeta = {
    ...currentMeta,
    monthlyGross,
    breakup,
    inputs,
  } satisfies Prisma.InputJsonValue;
  const joinDate = dateOfJoining ? new Date(dateOfJoining) : undefined;

  // Upsert employment record, setting ctc + payrollMeta
  await db.employmentRecord.upsert({
    where: { userId },
    update: {
      ctc: annualCTC,
      payrollMeta: nextMeta,
      ...(joinDate ? { joinDate } : {}),
    },
    create: {
      userId,
      orgId,
      joinDate: joinDate ?? new Date(),
      ctc: annualCTC,
      payrollMeta: nextMeta,
    },
  });

  return ok({ updated: true, monthlyGross });
}
