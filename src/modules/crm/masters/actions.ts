"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth";
import { requirePermission } from "@/lib/rbac";
import {
  applyMasterImport,
  createMasterRecord,
  deleteMasterRecord,
  listMasterRecords,
  previewMasterImport,
  updateMasterRecord,
  type ImportRowResult,
  type MasterStatusFilter,
} from "./service";

async function requireActor() {
  const session = await getSession();
  if (!session?.user?.orgId) throw new Error("Not authenticated.");
  await requirePermission(session.user.id, "crm.settings.manage");
  return { orgId: session.user.orgId, userId: session.user.id };
}

export async function listMasterRecordsAction(
  masterKey: string,
  options: { search?: string; status?: MasterStatusFilter; page?: number; rowsPerPage?: number },
) {
  const { orgId } = await requireActor();
  return listMasterRecords(orgId, masterKey, options);
}

export async function createMasterRecordAction(masterKey: string, data: Record<string, unknown>) {
  const { orgId, userId } = await requireActor();
  const record = await createMasterRecord(orgId, masterKey, userId, data);
  revalidatePath("/crm/masters");
  return record;
}

export async function updateMasterRecordAction(
  masterKey: string,
  id: string,
  data: Record<string, unknown>,
) {
  const { orgId, userId } = await requireActor();
  const record = await updateMasterRecord(orgId, masterKey, userId, id, data);
  revalidatePath("/crm/masters");
  return record;
}

export async function deleteMasterRecordAction(masterKey: string, id: string) {
  const { orgId } = await requireActor();
  await deleteMasterRecord(orgId, masterKey, id);
  revalidatePath("/crm/masters");
}

export async function previewMasterImportAction(masterKey: string, rows: Record<string, unknown>[]) {
  const { orgId } = await requireActor();
  return previewMasterImport(orgId, masterKey, rows);
}

export async function applyMasterImportAction(masterKey: string, rows: ImportRowResult[]) {
  const { orgId, userId } = await requireActor();
  const result = await applyMasterImport(orgId, masterKey, userId, rows);
  revalidatePath("/crm/masters");
  return result;
}
