import { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import {
  getMasterDefinition,
  MASTER_KEYS,
  type MasterColumn,
  type MasterDefinition,
  type MasterKey,
} from "./definitions";

export class MasterValidationError extends Error {}

type RawRecord = Record<string, unknown>;
type SanitizedValue = string | boolean | number | Date | null;
type SanitizedRecord = Record<string, SanitizedValue>;

/** Every CrmXMaster Prisma delegate shares this shape. */
interface MasterDelegate {
  findMany(args: unknown): Promise<RawRecord[]>;
  count(args: unknown): Promise<number>;
  findFirst(args: unknown): Promise<RawRecord | null>;
  create(args: unknown): Promise<RawRecord>;
  update(args: unknown): Promise<RawRecord>;
  upsert(args: unknown): Promise<RawRecord>;
  delete(args: unknown): Promise<RawRecord>;
}

function getDelegate(key: MasterKey): MasterDelegate {
  const delegates: Record<MasterKey, unknown> = {
    "agent-master": db.crmAgentMaster,
    "charge-master": db.crmChargeMaster,
    "port-master": db.crmPortMaster,
    "state-master": db.crmStateMaster,
    "terminal-master": db.crmTerminalMaster,
    "vessel-master": db.crmVesselMaster,
  };
  return delegates[key] as MasterDelegate;
}

function requireDefinition(masterKey: string): MasterDefinition {
  const definition = getMasterDefinition(masterKey);
  if (!definition) throw new MasterValidationError(`Unknown master: ${masterKey}`);
  return definition;
}

function coerceValue(column: MasterColumn, raw: unknown): SanitizedValue {
  if (column.kind === "flag") {
    if (typeof raw === "boolean") return raw;
    const normalized = String(raw ?? "").trim().toLowerCase();
    return ["yes", "true", "y", "1"].includes(normalized);
  }

  const text = String(raw ?? "").trim();

  if (column.kind === "status") {
    if (!text) return "Active";
    return /^inactive$/i.test(text) ? "Inactive" : "Active";
  }

  if (column.kind === "date") {
    if (!text) return null;
    const parsed = new Date(text);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  if (column.kind === "number") {
    if (!text) return null;
    const parsed = Number(text);
    return Number.isFinite(parsed) ? parsed : null;
  }

  return text || null;
}

/** Validates + coerces a raw record into typed column values. Throws on missing required fields. */
function sanitizeRecord(
  definition: MasterDefinition,
  raw: RawRecord,
  { requireAll }: { requireAll: boolean },
): SanitizedRecord {
  const result: SanitizedRecord = {};
  const missing: string[] = [];

  for (const column of definition.columns) {
    const hasValue = Object.prototype.hasOwnProperty.call(raw, column.field);
    if (!hasValue) {
      if (requireAll && column.required) missing.push(column.heading);
      continue;
    }
    const value = coerceValue(column, raw[column.field]);
    if (column.required && (value === null || value === "")) {
      missing.push(column.heading);
    }
    result[column.field] = value;
  }

  if (missing.length > 0) {
    throw new MasterValidationError(`Missing required field(s): ${missing.join(", ")}`);
  }

  return result;
}

export type MasterStatusFilter = "all" | "Active" | "Inactive";

export async function listMasterRecords(
  orgId: string,
  masterKey: string,
  options: {
    search?: string;
    status?: MasterStatusFilter;
    page?: number;
    rowsPerPage?: number;
  } = {},
) {
  const definition = requireDefinition(masterKey);
  const delegate = getDelegate(definition.key);
  const page = Math.max(options.page ?? 1, 1);
  const rowsPerPage = Math.min(Math.max(options.rowsPerPage ?? 25, 1), 200);
  const search = options.search?.trim();
  const status = options.status && options.status !== "all" ? options.status : undefined;

  const textColumns = definition.columns.filter(
    (c) => c.kind === "text" || c.kind === "textarea",
  );

  const where: Record<string, unknown> = { orgId };
  if (status) where.status = status;
  if (search) {
    where.OR = textColumns.map((c) => ({
      [c.field]: { contains: search, mode: "insensitive" as const },
    }));
  }

  const [total, records] = await Promise.all([
    delegate.count({ where }),
    delegate.findMany({
      where,
      orderBy: { [definition.businessKeyField]: "asc" },
      skip: (page - 1) * rowsPerPage,
      take: rowsPerPage,
    }),
  ]);

  return { records, total, page, rowsPerPage };
}

export async function getMasterCounts(orgId: string): Promise<Record<MasterKey, number>> {
  const entries = await Promise.all(
    MASTER_KEYS.map(async (key) => [key, await getDelegate(key).count({ where: { orgId } })] as const),
  );
  return Object.fromEntries(entries) as Record<MasterKey, number>;
}

export async function createMasterRecord(
  orgId: string,
  masterKey: string,
  actorId: string,
  raw: RawRecord,
) {
  const definition = requireDefinition(masterKey);
  const delegate = getDelegate(definition.key);
  const sanitized = sanitizeRecord(definition, raw, { requireAll: true });

  try {
    return await delegate.create({
      data: { ...sanitized, orgId, createdById: actorId, updatedById: actorId },
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new MasterValidationError(
        `A record with this ${definition.columns.find((c) => c.field === definition.businessKeyField)?.heading ?? "identifier"} already exists.`,
      );
    }
    throw error;
  }
}

export async function updateMasterRecord(
  orgId: string,
  masterKey: string,
  actorId: string,
  id: string,
  raw: RawRecord,
) {
  const definition = requireDefinition(masterKey);
  const delegate = getDelegate(definition.key);

  const existing = await delegate.findFirst({ where: { id, orgId } });
  if (!existing) throw new MasterValidationError("Record not found.");

  const sanitized = sanitizeRecord(definition, raw, { requireAll: true });

  try {
    return await delegate.update({
      where: { id },
      data: { ...sanitized, updatedById: actorId },
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new MasterValidationError(
        `A record with this ${definition.columns.find((c) => c.field === definition.businessKeyField)?.heading ?? "identifier"} already exists.`,
      );
    }
    throw error;
  }
}

export async function deleteMasterRecord(orgId: string, masterKey: string, id: string) {
  const definition = requireDefinition(masterKey);
  const delegate = getDelegate(definition.key);

  const existing = await delegate.findFirst({ where: { id, orgId } });
  if (!existing) throw new MasterValidationError("Record not found.");

  await delegate.delete({ where: { id } });
}

export type ImportRowStatus = "insert" | "update" | "reject";

export interface ImportRowResult {
  rowNumber: number;
  status: ImportRowStatus;
  reason?: string;
  data: SanitizedRecord;
}

export interface ImportPreview {
  insertCount: number;
  updateCount: number;
  rejectCount: number;
  rows: ImportRowResult[];
}

/** rows are already column-mapped by the client (heading -> field already resolved to `field` keys). */
export async function previewMasterImport(
  orgId: string,
  masterKey: string,
  rows: RawRecord[],
): Promise<ImportPreview> {
  const definition = requireDefinition(masterKey);
  const delegate = getDelegate(definition.key);

  const existingKeys = new Set(
    (
      await delegate.findMany({
        where: { orgId },
        select: { [definition.businessKeyField]: true },
      })
    ).map((record) =>
      String(record[definition.businessKeyField] ?? "").trim().toLowerCase(),
    ),
  );

  const seenThisImport = new Set<string>();
  const results: ImportRowResult[] = [];

  rows.forEach((row, index) => {
    const rowNumber = index + 2; // header row is row 1
    try {
      const sanitized = sanitizeRecord(definition, row, { requireAll: true });
      const keyValue = String(sanitized[definition.businessKeyField] ?? "")
        .trim()
        .toLowerCase();

      if (seenThisImport.has(keyValue)) {
        results.push({ rowNumber, status: "reject", reason: "Duplicate within this file.", data: sanitized });
        return;
      }
      seenThisImport.add(keyValue);

      results.push({
        rowNumber,
        status: existingKeys.has(keyValue) ? "update" : "insert",
        data: sanitized,
      });
    } catch (error) {
      results.push({
        rowNumber,
        status: "reject",
        reason: error instanceof MasterValidationError ? error.message : "Invalid row.",
        data: {},
      });
    }
  });

  return {
    insertCount: results.filter((r) => r.status === "insert").length,
    updateCount: results.filter((r) => r.status === "update").length,
    rejectCount: results.filter((r) => r.status === "reject").length,
    rows: results,
  };
}

export async function applyMasterImport(
  orgId: string,
  masterKey: string,
  actorId: string,
  rows: ImportRowResult[],
) {
  const definition = requireDefinition(masterKey);
  const delegate = getDelegate(definition.key);
  const uniqueKeyName = `orgId_${definition.businessKeyField}`;

  const acceptedRows = rows.filter((r) => r.status !== "reject");

  let applied = 0;
  await db.$transaction(async () => {
    for (const row of acceptedRows) {
      await delegate.upsert({
        where: { [uniqueKeyName]: { orgId, [definition.businessKeyField]: row.data[definition.businessKeyField] } },
        create: { ...row.data, orgId, createdById: actorId, updatedById: actorId },
        update: { ...row.data, updatedById: actorId },
      });
      applied += 1;
    }
  });

  return { applied };
}
