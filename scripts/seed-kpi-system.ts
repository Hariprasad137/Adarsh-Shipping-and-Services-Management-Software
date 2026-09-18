/**
 * Non-destructive KPI system seed.
 *
 *   npx tsx scripts/seed-kpi-system.ts [orgSlug]
 *
 * Seeds the default policy + department KPI catalogue for one organisation
 * without touching any other data. Safe to run repeatedly. Defaults to the
 * "adarsh-shipping" org, or the only org if there is exactly one.
 */
import "dotenv/config";
import { db } from "../src/lib/db";
import { seedKpiPermissions, seedKpiSystem } from "../src/modules/kpi/seed-system";

async function main() {
  const slug = process.argv[2];
  const org = slug
    ? await db.organisation.findFirst({ where: { slug } })
    : (await db.organisation.findMany({ take: 2 })).length === 1
      ? await db.organisation.findFirst()
      : await db.organisation.findFirst({ where: { slug: "adarsh-shipping" } });

  if (!org) {
    throw new Error(
      "Could not resolve an organisation. Pass the slug: tsx scripts/seed-kpi-system.ts <slug>",
    );
  }

  console.log(`Seeding KPI system for "${org.name}" (${org.id})...`);
  await seedKpiPermissions(db, org.id, { log: (m) => console.log(`  ${m}`) });
  const result = await seedKpiSystem(db, org.id, { log: (m) => console.log(`  ${m}`) });
  console.log(
    `Done — ${result.definitions} KPI definitions, policy ${result.policyCreated ? "created" : "unchanged"}.`,
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
