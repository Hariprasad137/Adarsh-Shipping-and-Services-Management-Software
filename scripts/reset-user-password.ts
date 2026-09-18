/**
 * Non-destructive single-user password reset.
 *
 *   npx tsx scripts/reset-user-password.ts <email> <password>
 *
 * Used to restore login access after the 2026-09-10 dev-DB PITR recovery
 * without re-running the destructive `prisma/seed.ts`.
 */
import "dotenv/config";
import { hash } from "bcryptjs";
import { db } from "../src/lib/db";

async function main() {
  const [email, password] = process.argv.slice(2);
  if (!email || !password || password.length < 8) {
    throw new Error("Usage: tsx scripts/reset-user-password.ts <email> <password(>=8)>");
  }
  const user = await db.user.findUnique({ where: { email: email.toLowerCase() } });
  if (!user) throw new Error(`No user with email ${email}`);
  await db.user.update({
    where: { id: user.id },
    data: { passwordHash: await hash(password, 12), active: true },
  });
  console.log(`Reset password for ${user.email} (${user.name}).`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
