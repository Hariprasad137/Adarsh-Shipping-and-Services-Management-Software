import {
  Database,
  FolderX,
  Settings2,
  ShieldAlert,
} from "lucide-react";
import { WorkspacePermissionState } from "@/components/feedback/workspace-states";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getSession } from "@/lib/auth";
import { can } from "@/lib/rbac";
import {
  groupFreightBookingTransactions,
  listFreightBookingTransactions,
} from "@/modules/freight-forwarding/service";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { DeleteFreightForwardingDataAction } from "./delete-freight-forwarding-data-action";

function FfPageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow: string;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
      <div>
        <span className="text-[11px] font-bold uppercase tracking-wider text-(--frappe-primary-strong) bg-(--frappe-primary-soft) px-2 py-0.5 rounded-md border border-(--frappe-primary-soft-border)">
          {eyebrow}
        </span>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight mt-1">
          {title}
        </h1>
        {description ? (
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 max-w-3xl">
            {description}
          </p>
        ) : null}
      </div>
      {actions ? <div className="shrink-0 flex items-center gap-2">{actions}</div> : null}
    </header>
  );
}

function FfMetric({
  icon,
  label,
  value,
  detail,
}: {
  icon: ReactNode;
  label: ReactNode;
  value: ReactNode;
  detail?: ReactNode;
}) {
  return (
    <article className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm">
      <span className="flex items-center gap-2 text-[9px] font-bold uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
        <span className="text-(--frappe-primary)">{icon}</span>
        {label}
      </span>
      <strong className="mt-1 block text-lg font-bold text-slate-900 dark:text-slate-100">
        {value}
      </strong>
      {detail ? (
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{detail}</p>
      ) : null}
    </article>
  );
}

function FfSectionHeading({
  index,
  title,
  description,
  badge,
}: {
  index: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  badge?: ReactNode;
}) {
  return (
    <header className="flex flex-col gap-1">
      <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-slate-100">
        <span aria-hidden="true" className="text-(--frappe-primary-strong)">
          {index}
        </span>
        {title}
        {badge}
      </h2>
      {description ? (
        <p className="text-sm text-slate-500 dark:text-slate-400">{description}</p>
      ) : null}
    </header>
  );
}

function FfPanelHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 px-5 pt-5">
      <div>
        {eyebrow ? (
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {eyebrow}
          </p>
        ) : null}
        <h3 className="mt-0.5 text-base font-bold text-slate-900 dark:text-slate-100">
          {title}
        </h3>
        {description ? (
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{description}</p>
        ) : null}
      </div>
      {actions ? <div className="shrink-0 flex items-center gap-2">{actions}</div> : null}
    </header>
  );
}

function FfAlert({ children }: { children: ReactNode }) {
  return (
    <div
      role="alert"
      className="rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-sm leading-6 text-rose-700 dark:text-rose-400"
    >
      {children}
    </div>
  );
}

export const metadata = {
  title: "Freight Forwarding Data | Adarsh Shipping",
};

export default async function FreightForwardingDataSettingsPage() {
  const session = await getSession();
  if (!session?.user?.id) redirect("/login");
  if (!session.user.orgId) redirect("/login");

  const [transactions, canManageDelete] = await Promise.all([
    listFreightBookingTransactions(session.user.orgId),
    can(session.user.id, "admin.org.manage"),
  ]);
  const bookingGroups = groupFreightBookingTransactions(transactions);
  const mblCount = transactions.filter(
    (transaction) => transaction.transactionType === "MBL",
  ).length;
  const hblCount = transactions.length - mblCount;

  return (
    <div className="flex flex-col gap-6" data-workspace-surface="single">
      <FfPageHeader
        eyebrow="Freight forwarding data"
        title="Data management"
        description="Review the current Freight Forwarding record volume and use the guarded cleanup action only when a full module reset is required."
        actions={
          <ButtonLink href="/freight-forwarding/settings" variant="inverse">
            Back to settings
          </ButtonLink>
        }
      />

      <section
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
        aria-label="Freight forwarding data summary"
      >
        <FfMetric
          icon={<Database size={17} aria-hidden="true" />}
          label="Transactions"
          value={transactions.length}
          detail="All stored Freight Forwarding booking transactions"
        />
        <FfMetric
          icon={<FolderX size={17} aria-hidden="true" />}
          label="Booking groups"
          value={bookingGroups.length}
          detail="Linked MBL and HBL booking sets"
        />
        <FfMetric
          icon={<Settings2 size={17} aria-hidden="true" />}
          label="Bill split"
          value={`${mblCount} MBL / ${hblCount} HBL`}
          detail="Current register distribution"
        />
      </section>

      <FfSectionHeading
        index="01"
        title="Danger zone"
        description="This action permanently removes Freight Forwarding transactions, linked booking groups, and the associated CRM approval log entries."
        badge={<Badge variant="destructive">Irreversible</Badge>}
      />

      <Card>
        <FfPanelHeader
          eyebrow="Admin-only cleanup"
          title="Delete all Freight Forwarding data"
          description="Use this only for controlled local reset scenarios when the module needs to be cleared completely."
          actions={<ShieldAlert aria-hidden="true" />}
        />
        <div className="space-y-4 px-5 pb-5">
          <FfAlert>
            This permanently deletes all Freight Forwarding transactions,
            booking links, and audit records for this organisation. There is no
            undo.
          </FfAlert>

          {canManageDelete ? (
            <div className="space-y-3">
              <p className="text-slate-500 dark:text-slate-400 text-sm leading-6">
                You will be asked to type{" "}
                <strong>DELETE ALL FREIGHT DATA</strong> before the purge runs.
              </p>
              <DeleteFreightForwardingDataAction
                disabled={transactions.length === 0}
              />
            </div>
          ) : (
            <WorkspacePermissionState
              title="Administrator approval required"
              description="Only organisation administrators can run the Freight Forwarding full-data deletion action."
            />
          )}
        </div>
      </Card>
    </div>
  );
}
