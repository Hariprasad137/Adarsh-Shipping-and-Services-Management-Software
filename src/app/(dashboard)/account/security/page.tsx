import { redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { listActiveSessions } from "@/lib/session-service";
import {
  SESSION_ABSOLUTE_TIMEOUT_HOURS,
  SESSION_IDLE_TIMEOUT_MINUTES,
} from "@/lib/session-config";
import { SecuritySessionsClient } from "./sessions-client";
import { SecurityCenterClient } from "./security-center-client";
import { getSecurityOverview } from "./mfa-actions";
import { hasPasskey } from "./passkey-actions";

export const metadata = {
  title: "Security & Sessions | Adarsh Shipping",
};

export const dynamic = "force-dynamic";

export default async function AccountSecurityPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const [sessions, overview, user, googleLink, passkey] = await Promise.all([
    listActiveSessions(session.user.id),
    getSecurityOverview(),
    db.user.findUnique({
      where: { id: session.user.id },
      select: { passwordHash: true },
    }),
    db.identityLink.findFirst({
      where: { userId: session.user.id, provider: "google" },
      select: { id: true },
    }),
    hasPasskey(),
  ]);

  const rows = sessions.map((s) => ({
    id: s.id,
    isCurrent: s.token === session.user.sessionNonce,
    device: s.device ?? "Unknown device",
    ipAddress: s.ipAddress ?? "—",
    loginAt: s.loginAt.toISOString(),
    lastSeenAt: s.lastSeenAt.toISOString(),
    expiresAt: s.expiresAt?.toISOString() ?? null,
    rememberMe: s.rememberMe,
  }));

  return (
    <div className="space-y-6">
      <section className="space-y-1">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-(--frappe-primary-soft) text-(--frappe-primary) flex items-center justify-center border border-(--frappe-primary-soft-border)">
            <ShieldCheck size={16} aria-hidden="true" />
          </div>
          <span className="text-[11px] font-bold tracking-wider uppercase text-(--frappe-primary-strong) font-mono">
            Account protection
          </span>
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Security & Sessions
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xl">
          Review devices currently signed in to your account. Idle sessions
          expire after {SESSION_IDLE_TIMEOUT_MINUTES} minutes; every session
          expires after {SESSION_ABSOLUTE_TIMEOUT_HOURS} hours.
        </p>
      </section>
      <SecurityCenterClient
        overview={overview}
        hasGoogleIdentity={Boolean(googleLink)}
        passwordIsLocal={Boolean(user?.passwordHash?.startsWith("$2"))}
        hasPasskey={passkey}
      />
      <SecuritySessionsClient sessions={rows} />
    </div>
  );
}
