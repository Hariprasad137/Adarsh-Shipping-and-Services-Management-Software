/**
 * One-off backfill: renumber existing CrmServiceEnquiry department/enquiry
 * refs so the shared serial is continuous per org (0001, 0002, 0003...)
 * instead of the old per-date-reset numbering.
 *
 * Rebuilds `departmentRef` / `enquiryRef` / `sharedSequence` on every
 * CrmServiceEnquiry row that has a sharedSequence, plus the mirrored fields
 * on the parent CrmLead (enquiryRef, enquiryDetails.departmentRefs /
 * .sharedSequence). The real calendar date embedded in each ref (and the
 * `sequenceDate` column) is left untouched — only the trailing serial moves.
 *
 * Does NOT touch sourceSnapshot/pricingSnapshot JSON (historical point-in-time
 * snapshots) or anything already sent externally (emails, PDFs) — those keep
 * whatever ref they already showed.
 *
 * Usage:
 *   npx tsx scripts/backfill-crm-enquiry-numbering.ts            # dry run, prints the plan
 *   npx tsx scripts/backfill-crm-enquiry-numbering.ts --apply    # actually writes
 */
import { resolve } from "node:path";
import { config } from "dotenv";

config({ path: resolve(process.cwd(), ".env"), override: false, quiet: true });
config({ path: resolve(process.cwd(), ".env.local"), override: false, quiet: true });

function formatSequenceDate(date: Date) {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${year}${month}${day}`;
}

function buildRef(
  prefix: string,
  movementDirection: string,
  serviceCode: string,
  sequenceDate: Date,
  serial: number,
  numberPadding: number,
) {
  return `${prefix}-${movementDirection}-${serviceCode}-${formatSequenceDate(sequenceDate)}-${String(serial).padStart(numberPadding, "0")}`;
}

async function main() {
  const { db } = await import("@/lib/db");
  const { getCrmEnquiryNumberingSettings } = await import(
    "@/modules/crm/enquiry-numbering-settings"
  );
  const apply = process.argv.includes("--apply");

  const orgs = await db.organisation.findMany({ select: { id: true, name: true } });

  for (const org of orgs) {
    const settings = await getCrmEnquiryNumberingSettings(org.id);

    const rows = await db.crmServiceEnquiry.findMany({
      where: { orgId: org.id, sharedSequence: { not: null }, sequenceDate: { not: null } },
      select: {
        id: true,
        leadId: true,
        serviceType: true,
        sequenceDate: true,
        sharedSequence: true,
        movementDirection: true,
        serviceCode: true,
        departmentRef: true,
      },
      orderBy: [{ sequenceDate: "asc" }, { sharedSequence: "asc" }, { createdAt: "asc" }],
    });

    if (rows.length === 0) continue;

    // Group by (sequenceDate, old sharedSequence) — that's the original
    // allocation unit: FF + Clearance for the same lead share one serial.
    const groups = new Map<string, typeof rows>();
    for (const row of rows) {
      const key = `${row.sequenceDate!.toISOString()}::${row.sharedSequence}`;
      const bucket = groups.get(key);
      if (bucket) bucket.push(row);
      else groups.set(key, [row]);
    }

    // Map order already matches sorted row order (sequenceDate, sharedSequence asc).
    const orderedGroups = [...groups.values()];

    type Plan = {
      serviceEnquiryId: string;
      leadId: string;
      newRef: string;
      oldRef: string | null;
      serviceType: string;
    };
    const plan: Plan[] = [];
    const leadNewSerial = new Map<string, number>();
    const leadRefs = new Map<string, Record<string, string>>();

    let newSerial = 0;
    for (const group of orderedGroups) {
      newSerial += 1;
      for (const row of group) {
        const newRef = buildRef(
          settings.prefix,
          row.movementDirection ?? "IMP",
          row.serviceCode ?? "SF",
          row.sequenceDate!,
          newSerial,
          settings.numberPadding,
        );
        plan.push({
          serviceEnquiryId: row.id,
          leadId: row.leadId,
          newRef,
          oldRef: row.departmentRef,
          serviceType: row.serviceType,
        });
        leadNewSerial.set(row.leadId, newSerial);
        const refs = leadRefs.get(row.leadId) ?? {};
        refs[row.serviceType] = newRef;
        leadRefs.set(row.leadId, refs);
      }
    }

    const changed = plan.filter((p) => p.oldRef !== p.newRef);
    console.log(
      `[${org.name}] ${rows.length} service enquiries, ${orderedGroups.length} groups, ${changed.length} refs changing (prefix="${settings.prefix}", padding=${settings.numberPadding}).`,
    );
    for (const p of changed.slice(0, 10)) {
      console.log(`  ${p.oldRef ?? "(none)"} -> ${p.newRef}`);
    }
    if (changed.length > 10) console.log(`  ...and ${changed.length - 10} more`);

    if (!apply || changed.length === 0) continue;

    await db.$transaction(async (tx) => {
      // Phase 1: clear to collision-free placeholders (ref is unique per org).
      for (const p of changed) {
        await tx.crmServiceEnquiry.update({
          where: { id: p.serviceEnquiryId },
          data: { departmentRef: `TMP-${p.serviceEnquiryId}` },
        });
      }
      // Phase 2: write the real new refs.
      for (const p of changed) {
        await tx.crmServiceEnquiry.update({
          where: { id: p.serviceEnquiryId },
          data: { departmentRef: p.newRef, enquiryRef: p.newRef, sharedSequence: leadNewSerial.get(p.leadId) },
        });
      }

      // Mirror onto the parent leads.
      for (const [leadId, refs] of leadRefs) {
        const lead = await tx.crmLead.findUnique({
          where: { id: leadId },
          select: { enquiryDetails: true },
        });
        const details =
          lead?.enquiryDetails && typeof lead.enquiryDetails === "object"
            ? (lead.enquiryDetails as Record<string, unknown>)
            : {};
        const legacyRef = refs.FREIGHT_FORWARDING || refs.CUSTOMS_CLEARANCE || null;
        await tx.crmLead.update({
          where: { id: leadId },
          data: {
            enquiryRef: legacyRef,
            enquiryDetails: {
              ...details,
              enquiryRef: legacyRef,
              departmentRefs: refs,
              sharedSequence: leadNewSerial.get(leadId),
            },
          },
        });
      }

      // Keep the org's continuous counter in sync so the next NEW enquiry
      // allocates newSerial+1, not a colliding/duplicate number.
      const bucketDate = new Date(Date.UTC(1970, 0, 1));
      await tx.crmEnquirySequence.upsert({
        where: { orgId_sequenceDate: { orgId: org.id, sequenceDate: bucketDate } },
        create: { orgId: org.id, sequenceDate: bucketDate, nextSerial: newSerial + 1 },
        update: { nextSerial: newSerial + 1 },
      });
    });

    console.log(`[${org.name}] applied.`);
  }

  if (!apply) {
    console.log("\nDry run only — rerun with --apply to write these changes.");
  }
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
