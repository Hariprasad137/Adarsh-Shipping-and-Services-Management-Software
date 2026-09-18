/**
 * Non-destructive dev-only demo seed: gives hr@adarshshipping.in an active
 * shift assignment and a couple of reportees, purely to visually verify the
 * dashboard's Shift Log card / Team tab badge. Additive only, no deletes.
 *
 *   npx tsx scripts/dev-seed-shift-demo.ts
 */
import "dotenv/config";
import { db } from "../src/lib/db";

async function main() {
  const user = await db.user.findUnique({ where: { email: "hr@adarshshipping.in" } });
  if (!user) throw new Error("hr@adarshshipping.in not found");

  let shift = await db.shift.findFirst({ where: { orgId: user.orgId!, isDefault: true } });
  if (!shift) {
    shift = await db.shift.create({
      data: {
        orgId: user.orgId!,
        name: "General HQ Day Shift",
        startTime: "07:00",
        endTime: "18:30",
        graceBeforeStartMins: 10,
        graceAfterEndMins: 15,
        isDefault: true,
      },
    });
    console.log("Created shift", shift.id);
  }

  const existingAssignment = await db.shiftAssignment.findFirst({
    where: { userId: user.id, endDate: null },
  });
  if (!existingAssignment) {
    await db.shiftAssignment.create({
      data: { userId: user.id, shiftId: shift.id, startDate: new Date() },
    });
    console.log("Assigned shift to", user.email);
  } else {
    console.log("Shift assignment already exists for", user.email);
  }

  const reporteeCandidates = await db.user.findMany({
    where: { orgId: user.orgId!, id: { not: user.id }, managerId: null },
    take: 3,
    select: { id: true, name: true },
  });
  for (const candidate of reporteeCandidates) {
    await db.user.update({ where: { id: candidate.id }, data: { managerId: user.id } });
    console.log("Set manager for", candidate.name);
  }

  console.log(`Done. ${reporteeCandidates.length} reportee(s) assigned.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
