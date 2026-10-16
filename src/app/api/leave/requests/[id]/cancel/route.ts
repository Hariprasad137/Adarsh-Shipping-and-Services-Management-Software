import { NextRequest } from "next/server";
import { z } from "zod";
import { getSessionOrUnauth, ok, err } from "@/lib/api-helpers";
import { requirePermission, can } from "@/lib/rbac";
import { db } from "@/lib/db";
import { cancelLeaveRequest } from "@/modules/leave/request";
import { getLeaveModuleSettings, canCancelLeaveRequest, type CancellationActorRole } from "@/modules/leave/leave-settings";

const BodySchema = z.object({ reason: z.string().optional().default("") });

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await getSessionOrUnauth();
  if (error) return error;

  const { id } = await params;
  const parsed = BodySchema.safeParse(await req.json());
  if (!parsed.success) return err("Invalid input");

  const request = await db.leaveRequest.findUnique({
    where: { id },
    select: { userId: true, fromDate: true, user: { select: { orgId: true, managerId: true } } },
  });
  if (!request) return err("Leave request not found", 404);
  if (request.user.orgId !== session!.user.orgId) {
    return err("Leave request not found", 404); // 404, not 403 — don't reveal cross-org existence
  }

  const isOwner = request.userId === session!.user.id;
  const isAdmin = await can(session!.user.id, "attendance.leave.manage");
  const isManager = request.user.managerId === session!.user.id;
  if (!isOwner && !isAdmin && !isManager) {
    await requirePermission(session!.user.id, "attendance.leave.manage");
  }

  // The org's configured cancellation-permission matrix (Settings → Leave
  // Request) gates WHEN each actor role may cancel, on top of the WHO
  // check above. Admins (attendance.leave.manage) always act as APPROVER;
  // a manager cancelling their own request is still EMPLOYEE for this
  // check, matching Zoho's own role precedence.
  const role: CancellationActorRole = isAdmin ? "APPROVER" : isOwner ? "EMPLOYEE" : "MANAGER";
  const settings = await getLeaveModuleSettings(session!.user.orgId!);
  if (!canCancelLeaveRequest(settings, role, request.fromDate)) {
    return err("Cancellation isn't allowed for this request's dates under your role's permissions", 403);
  }
  if (settings.requireCancellationReason && !parsed.data.reason.trim()) {
    return err("A reason is required to cancel this request");
  }

  const result = await cancelLeaveRequest(
    { requestId: id, actorId: session!.user.id, reason: parsed.data.reason },
    isAdmin,
  );
  return ok(result);
}
