import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { AdminPermissionState } from "@/modules/admin/components/admin-workspace";
import { decidePasskeyResetAction, forcePasskeyResetAction } from "./actions";
import { requirePermission } from "@/lib/rbac";
import { redirect } from "next/navigation";
import { KeyRound, ShieldAlert } from "lucide-react";

function toTitleCase(value?: string | null): string {
  if (!value) return "";
  return value.replace(/\w\S*/g, (part) =>
    part.charAt(0).toUpperCase() + part.slice(1).toLowerCase(),
  );
}

function badgeToneClass(status: string) {
  if (status === "APPROVED") return "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400";
  if (status === "PENDING") return "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400";
  return "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-400";
}

const primaryButtonClass =
  "inline-flex items-center rounded-lg bg-(--frappe-primary) px-3 py-1.5 text-xs font-medium text-white shadow-sm hover:bg-(--frappe-primary-hover) disabled:opacity-50 disabled:cursor-not-allowed";
const destructiveButtonClass =
  "inline-flex items-center rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white shadow-sm hover:bg-red-700";
const secondaryButtonClass =
  "inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed";

export const metadata = {
  title: "Passkey Resets | Admin | Adarsh Shipping",
};

export default async function AdminPasskeysPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  await requirePermission(session.user.id, "admin.org.manage");
  const orgId = session.user.orgId;
  if (!orgId) {
    return (
      <AdminPermissionState description="Organisation configuration is required before passkey resets can be administered." />
    );
  }

  const [requests, users] = await Promise.all([
    db.passkeyResetRequest.findMany({
      where: { user: { orgId } },
      orderBy: { requestedAt: "desc" },
      take: 100,
      include: {
        user: { select: { id: true, name: true, email: true } },
        decidedBy: { select: { name: true } },
      },
    }),
    db.user.findMany({
      where: { active: true, orgId, isPlatformAdmin: false },
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        email: true,
        passkeySetupRequired: true,
      },
    }),
  ]);

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <header className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Reset requests</h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Approve or reject active passkey recovery requests.
            </p>
          </div>
          <KeyRound className="size-4 text-(--frappe-primary)" aria-hidden="true" />
        </header>
        {requests.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-8 text-center">
            <KeyRound className="size-5 text-slate-400" aria-hidden="true" />
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">No reset requests</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              There are no active passkey recovery requests for this organisation.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {requests.map((request) => (
              <article
                key={request.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-3"
              >
                <div>
                  <strong className="block text-sm text-slate-900 dark:text-slate-100">{toTitleCase(request.user.name)}</strong>
                  <small className="block text-xs text-slate-500 dark:text-slate-400">
                    {request.user.email} ·{" "}
                    {new Date(request.requestedAt).toLocaleString("en-IN")}
                  </small>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide ${badgeToneClass(request.status)}`}>
                    {request.status}
                  </span>
                  {request.status === "PENDING" ? (
                    <>
                      <form action={decidePasskeyResetAction}>
                        <input type="hidden" name="requestId" value={request.id} />
                        <input type="hidden" name="decision" value="APPROVED" />
                        <button type="submit" className={primaryButtonClass}>
                          Approve
                        </button>
                      </form>
                      <form action={decidePasskeyResetAction}>
                        <input type="hidden" name="requestId" value={request.id} />
                        <input type="hidden" name="decision" value="REJECTED" />
                        <button type="submit" className={destructiveButtonClass}>
                          Reject
                        </button>
                      </form>
                    </>
                  ) : null}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
        <header className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Force reset credentials</h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Require an active employee to register a new passkey at their next sign-in.
            </p>
          </div>
          <ShieldAlert className="size-4 text-(--frappe-primary)" aria-hidden="true" />
        </header>
        <div className="max-h-[28rem] space-y-2 overflow-y-auto pr-1">
          {users.map((user) => (
            <article
              key={user.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-3"
            >
              <div>
                <strong className="block text-sm text-slate-900 dark:text-slate-100">{toTitleCase(user.name)}</strong>
                <small className="block text-xs text-slate-500 dark:text-slate-400">{user.email}</small>
              </div>
              <form action={forcePasskeyResetAction}>
                <input type="hidden" name="userId" value={user.id} />
                <button
                  type="submit"
                  className={secondaryButtonClass}
                  disabled={Boolean(user.passkeySetupRequired)}
                >
                  {user.passkeySetupRequired ? "Reset pending" : "Force reset"}
                </button>
              </form>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
