import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { getOrgSecurityPolicy } from "./actions";
import { SecurityPolicyClient } from "./security-policy-client";

export const metadata = { title: "Organisation security policy" };
export const dynamic = "force-dynamic";

export default async function OrgSecurityPolicyPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (!(await can(session.user.id, "admin.settings.manage"))) redirect("/dashboard");

  const policy = await getOrgSecurityPolicy();

  return <SecurityPolicyClient requireMfa={policy.requireMfa} />;
}
