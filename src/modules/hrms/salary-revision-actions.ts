"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { requirePermission } from "@/lib/rbac";
import { db } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";
import { fireAutomation } from "@/modules/payroll/automation";

type ActionResponse = { ok: true } | { ok: false; error: string };

type RevisionComponents = {
  basic: number;
  hra: number;
  conveyance: number;
  transport: number;
  travelling: number;
  fixedAllowance: number;
  stipend: number;
};

// Phase 13-14: salary revision request + approval, layered on the existing
// payrollMeta.salaryRevisions history (docs/payroll/MONOLITH_PAYROLL_INTEGRATION_MAP.md).
// A revision never overwrites EmploymentRecord.ctc until approved — creation
// only logs a PENDING row so historical payroll stays intact.
export async function createSalaryRevisionAction(input: {
  employeeId: string;
  proposedCtcAnnual: number;
  effectiveFrom: string;
  payoutMonth?: string;
  reason: string;
  components?: RevisionComponents;
}): Promise<ActionResponse> {
  try {
    const session = await auth();
    if (!session?.user) return { ok: false, error: "Unauthorized" };
    const orgId = session.user.orgId;
    if (!orgId) return { ok: false, error: "Missing organisation config" };
    await requirePermission(session.user.id, "hrms.salary.manage");

    if (!(input.proposedCtcAnnual > 0)) {
      return { ok: false, error: "Proposed CTC must be greater than zero" };
    }
    const effectiveFrom = new Date(input.effectiveFrom);
    if (Number.isNaN(effectiveFrom.getTime())) {
      return { ok: false, error: "Invalid effective date" };
    }

    const employee = await db.user.findFirst({
      where: { id: input.employeeId, orgId },
      select: {
        employeeNumber: true,
        employmentRecord: {
          select: {
            ctc: true,
            payrollMeta: true,
            basic: true,
            hra: true,
            conveyance: true,
            transport: true,
            travelling: true,
            fixedAllowance: true,
            stipend: true,
          },
        },
      },
    });
    if (!employee?.employmentRecord) {
      return { ok: false, error: "Employee has no HRMS employment record yet" };
    }

    const record = employee.employmentRecord;
    const currentGrossMonthly =
      (record.basic ?? 0) +
      (record.hra ?? 0) +
      (record.conveyance ?? 0) +
      (record.transport ?? 0) +
      (record.travelling ?? 0) +
      (record.fixedAllowance ?? 0) +
      (record.stipend ?? 0);
    const revisedGrossMonthly = input.components
      ? input.components.basic +
        input.components.hra +
        input.components.conveyance +
        input.components.transport +
        input.components.travelling +
        input.components.fixedAllowance +
        input.components.stipend
      : null;
    const currentCtc = record.ctc ?? 0;
    const revisionPercent =
      currentCtc > 0 ? Number((((input.proposedCtcAnnual - currentCtc) / currentCtc) * 100).toFixed(2)) : null;

    const meta = (employee.employmentRecord.payrollMeta ?? {}) as Record<string, unknown>;
    const existingRevisions = Array.isArray(meta.salaryRevisions) ? meta.salaryRevisions : [];

    const newRevision = {
      Id: randomUUID(),
      "Employee Number": employee.employeeNumber != null ? String(employee.employeeNumber) : "",
      Status: "PENDING",
      "Effective From": input.effectiveFrom,
      "Payout Month": input.payoutMonth || input.effectiveFrom,
      "CTC (per annum)": currentCtc,
      "Revised CTC (per annum)": input.proposedCtcAnnual,
      "Gross Amount (per annum)": currentGrossMonthly * 12,
      ...(revisedGrossMonthly != null ? { "Revised Gross Amount (per annum)": revisedGrossMonthly * 12 } : {}),
      ...(revisionPercent != null ? { "Revision Percentage": revisionPercent } : {}),
      ...(input.components
        ? {
            Basic: input.components.basic,
            "House Rent Allowance": input.components.hra,
            "Conveyance Allowance": input.components.conveyance,
            "Transport Allowance": input.components.transport,
            "Travelling Allowance": input.components.travelling,
            "Fixed Allowance": input.components.fixedAllowance,
            Stipend: input.components.stipend,
          }
        : {}),
      Reason: input.reason.trim(),
    };

    await db.employmentRecord.update({
      where: { userId: input.employeeId },
      data: {
        payrollMeta: {
          ...meta,
          salaryRevisions: [...existingRevisions, newRevision],
          latestSalaryRevision: newRevision,
        } as Prisma.InputJsonValue,
      },
    });

    revalidatePath("/payroll/approvals");
    revalidatePath(`/payroll/employees/${input.employeeId}/salary-details`);
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Failed to submit salary revision" };
  }
}

async function decideSalaryRevision(
  employeeId: string,
  revisionId: string,
  decision: "APPROVED" | "REJECTED",
): Promise<ActionResponse> {
  try {
    const session = await auth();
    if (!session?.user) return { ok: false, error: "Unauthorized" };
    const orgId = session.user.orgId;
    if (!orgId) return { ok: false, error: "Missing organisation config" };
    await requirePermission(session.user.id, "hrms.salary.manage");

    const employee = await db.user.findFirst({
      where: { id: employeeId, orgId },
      select: { employmentRecord: { select: { payrollMeta: true } } },
    });
    if (!employee?.employmentRecord) return { ok: false, error: "Employee not found" };

    const meta = (employee.employmentRecord.payrollMeta ?? {}) as Record<string, unknown>;
    const revisions = Array.isArray(meta.salaryRevisions) ? meta.salaryRevisions : [];
    const index = revisions.findIndex((row) => (row as Record<string, unknown>)?.Id === revisionId);
    if (index === -1) return { ok: false, error: "Revision not found" };

    const revision = revisions[index] as Record<string, unknown>;
    if (revision.Status !== "PENDING") return { ok: false, error: "Revision already decided" };

    const updatedRevision = { ...revision, Status: decision };
    const updatedRevisions = [...revisions];
    updatedRevisions[index] = updatedRevision;

    const updates: Prisma.EmploymentRecordUpdateInput = {
      payrollMeta: {
        ...meta,
        salaryRevisions: updatedRevisions,
        latestSalaryRevision: updatedRevision,
      } as Prisma.InputJsonValue,
    };
    if (decision === "APPROVED") {
      const revisedCtc = Number(revision["Revised CTC (per annum)"]);
      if (Number.isFinite(revisedCtc) && revisedCtc > 0) {
        updates.ctc = revisedCtc;
      }
      const componentKeys: Array<[keyof Prisma.EmploymentRecordUpdateInput, string]> = [
        ["basic", "Basic"],
        ["hra", "House Rent Allowance"],
        ["conveyance", "Conveyance Allowance"],
        ["transport", "Transport Allowance"],
        ["travelling", "Travelling Allowance"],
        ["fixedAllowance", "Fixed Allowance"],
        ["stipend", "Stipend"],
      ];
      for (const [field, key] of componentKeys) {
        const value = Number(revision[key]);
        if (Number.isFinite(value)) {
          (updates as Record<string, unknown>)[field] = value;
        }
      }
    }

    await db.employmentRecord.update({ where: { userId: employeeId }, data: updates });

    if (decision === "APPROVED") {
      await fireAutomation(orgId, "SALARY_REVISION_APPROVED", {
        type: "SALARY_REVISION",
        id: revisionId,
        employeeId,
        summary: "A salary revision has been approved.",
        link: `/payroll/employees/${employeeId}/salary-details`,
      });
    }

    revalidatePath("/payroll/approvals");
    revalidatePath(`/payroll/employees/${employeeId}/salary-details`);
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Failed to decide salary revision" };
  }
}

export async function approveSalaryRevisionAction(employeeId: string, revisionId: string) {
  return decideSalaryRevision(employeeId, revisionId, "APPROVED");
}

export async function rejectSalaryRevisionAction(employeeId: string, revisionId: string) {
  return decideSalaryRevision(employeeId, revisionId, "REJECTED");
}
