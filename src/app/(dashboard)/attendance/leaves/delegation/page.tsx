import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { DelegationClient } from "./delegation-client";

export default async function LeaveDelegationPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const employees = await db.user.findMany({
    where: { orgId: session.user.orgId!, active: true, id: { not: session.user.id } },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });

  return <DelegationClient currentUserId={session.user.id} employees={employees} />;
}
