import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { ArrowRight, Link2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CommunicationWorkspaceFrame } from "@/modules/communication/components/workspace/communication-workspace";
import { ChatProvider } from "./_components/chat-provider";

export default async function CommunicationLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  if (!session?.user) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center shadow-sm">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-(--frappe-primary-soft) border border-(--frappe-primary-soft-border) text-(--frappe-primary)">
            <Link2 size={22} aria-hidden="true" />
          </div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-(--frappe-primary-strong)">
            Communication
          </span>
          <h1 className="mt-1 text-xl font-bold text-slate-900 dark:text-slate-100">
            Sign in required
          </h1>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            Please sign in to use the connected communication workspace.
          </p>
        </div>
      </div>
    );
  }

  const [connection, workspaceSettings] = await Promise.all([
    db.googleWorkspaceConnection.findUnique({
      where: { userId: session.user.id },
    }),
    session.user.orgId
      ? db.googleWorkspaceSetting.findUnique({
          where: { orgId: session.user.orgId },
          select: { enableGoogleChatLiveView: true },
        })
      : Promise.resolve(null),
  ]);

  if (!connection || connection.status !== "connected") {
    return (
      <div className="flex flex-col gap-6">
        <section className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-xl bg-(--frappe-primary-soft) border border-(--frappe-primary-soft-border) flex items-center justify-center text-(--frappe-primary) shrink-0">
            <Link2 size={22} aria-hidden="true" />
          </div>
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-(--frappe-primary-strong) bg-(--frappe-primary-soft) px-2 py-0.5 rounded-md border border-(--frappe-primary-soft-border)">
              Connected workspace
            </span>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight mt-1">
              Connect Google Workspace
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 max-w-3xl">
              Link the authorised organisation account to use Gmail, Google Chat, Drive, Calendar, and Meet from one operational workspace.
            </p>
          </div>
        </section>
        <div className="flex min-h-[40vh] items-center justify-center rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center shadow-sm">
          <div className="max-w-md">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-(--frappe-primary-soft) border border-(--frappe-primary-soft-border) text-(--frappe-primary)">
              <Link2 size={22} aria-hidden="true" />
            </div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-(--frappe-primary-strong)">
              Connection required
            </span>
            <h2 className="mt-1 text-lg font-bold text-slate-900 dark:text-slate-100">
              Authorise the communication workspace
            </h2>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              Standard connections require an authorised @adarshshipping.in account with the scopes needed for the enabled services.
            </p>
            <form
              className="mt-4"
              action={async () => {
                "use server";
                const { signIn } = await import("@/lib/auth");
                await signIn("google", { redirectTo: "/communication" });
              }}
            >
              <Button type="submit">
                <span>Connect Google Workspace</span>
                <ArrowRight size={16} aria-hidden="true" />
              </Button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  return (
    <CommunicationWorkspaceFrame
      showGoogleChatLiveView={
        workspaceSettings?.enableGoogleChatLiveView ?? false
      }
    >
      <ChatProvider>{children}</ChatProvider>
    </CommunicationWorkspaceFrame>
  );
}
