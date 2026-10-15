import type { ReactNode } from "react";
import Link from "next/link";
import {
  Bell,
  ArrowUpRight,
  BriefcaseBusiness,
  ExternalLink,
  FileSearch,
  MessagesSquare,
  PackageCheck,
  Star,
  TriangleAlert,
} from "lucide-react";
import type { BadgeVariant } from "@/components/ui/badge";
import {
  CustomerPortalMetrics,
  CustomerPortalPage,
  CustomerPortalPageHeader,
  CustomerPortalSectionHeading,
} from "@/components/monolith";
import { WorkspaceMetric } from "@/components/layout/workspace";
import {
  OperationalDataTable,
  OperationalDataTableHeader,
  OperationalDataTableWrap,
  OperationalTable,
  OperationalTableCell,
  OperationalTableEmpty,
  OperationalTableHead,
} from "@/components/data-display/operational-data-table";
import { requirePortalSession } from "@/modules/customer-portal/auth";
import { getCustomerPortalDashboardData } from "@/modules/customer-portal/dashboard";

const BADGE_TONE_CLASSES: Record<BadgeVariant, string> = {
  default: "bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 border-indigo-200 dark:border-indigo-900",
  warning: "bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-900",
  success: "bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900",
  secondary: "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-transparent",
  destructive: "bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-900",
};

function Pill({ variant, children }: { variant: BadgeVariant; children: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold border ${BADGE_TONE_CLASSES[variant]}`}
    >
      {children}
    </span>
  );
}

function SecondaryLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-1.5 py-1.5 px-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-xs rounded-lg transition-all"
    >
      {children}
    </Link>
  );
}

function PrimaryLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-1.5 py-1.5 px-3 bg-gradient-to-r from-indigo-600 via-indigo-700 to-indigo-600 hover:from-indigo-700 hover:to-indigo-800 text-white font-semibold text-xs rounded-lg shadow-lg shadow-indigo-600/25 transition-all active:scale-[0.99]"
    >
      {children}
    </Link>
  );
}

function PanelHeader({ icon, title, description }: { icon: ReactNode; title: string; description: string }) {
  return (
    <div className="flex items-center gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
      <span className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 border border-indigo-100 dark:border-indigo-900 bg-indigo-50/60 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
        {icon}
      </span>
      <div>
        <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">{title}</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">{description}</p>
      </div>
    </div>
  );
}

export default async function CustomerPortalDashboardPage() {
  const session = await requirePortalSession();
  const dashboard = await getCustomerPortalDashboardData(session);

  return (
    <CustomerPortalPage>
      <CustomerPortalPageHeader
        eyebrow="CHA customer dashboard"
        title="Account Shipment Overview"
        description={
          <>
            Track active CHA jobs, customer-facing updates, checklist decisions,
            queries, notifications, and documents shared for{" "}
            {session.portalUser.customer.name}.
          </>
        }
        icon={<BriefcaseBusiness size={22} />}
        actions={
          <>
            <SecondaryLink href="/customer-portal/shipments">
              Shipments
              <ExternalLink className="size-3.5" />
            </SecondaryLink>
            <PrimaryLink href="/customer-portal/notifications">
              Notifications
              <Bell className="size-3.5" />
            </PrimaryLink>
          </>
        }
      />

      <CustomerPortalMetrics>
        <StatCard
          title="Active Jobs"
          value={dashboard.topStats.activeJobs}
          helper="Shipments currently moving through CHA operations"
          href="/customer-portal/shipments"
          icon={<BriefcaseBusiness size={16} />}
        />
        <StatCard
          title="Awaiting Your Action"
          value={dashboard.topStats.awaitingCustomerAction}
          helper="Jobs with checklist or query follow-up"
          href="/customer-portal/shipments"
          icon={<TriangleAlert size={16} />}
          tone={
            dashboard.topStats.awaitingCustomerAction > 0
              ? "warning"
              : "primary"
          }
        />
        <StatCard
          title="Open Queries"
          value={dashboard.topStats.openQueries}
          helper="Customer-visible query threads still in progress"
          href="/customer-portal/shipments"
          icon={<MessagesSquare size={16} />}
        />
        <StatCard
          title="Unread Notifications"
          value={dashboard.topStats.unreadNotifications}
          helper="Portal alerts that have not been read yet"
          href="/customer-portal/notifications"
          icon={<Bell size={16} />}
          tone={
            dashboard.topStats.unreadNotifications > 0 ? "warning" : "primary"
          }
        />
      </CustomerPortalMetrics>

      <CustomerPortalSectionHeading
        index="01"
        title="Operational priorities"
        description="Customer actions, recent workflow updates, document states, and query deadlines in one production workspace."
      />
      <section className="grid min-w-0 grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="space-y-6 xl:col-span-7">
          <ActionRequiredTable data={dashboard} />
          <RecentUpdatesPanel data={dashboard} />
          <OutstandingQueriesTable data={dashboard} />
        </div>

        <div className="space-y-6 xl:col-span-5">
          <DocumentStatusCard data={dashboard} />
          <NotificationSummaryCard data={dashboard} />
        </div>
      </section>

      <section>
        <ServiceFeedbackCard data={dashboard} />
      </section>
    </CustomerPortalPage>
  );
}

function StatCard({
  title,
  value,
  helper,
  href,
  icon,
  tone = "primary",
}: {
  title: string;
  value: number;
  helper: string;
  href: string;
  icon: ReactNode;
  tone?: "primary" | "warning";
}) {
  return (
    <WorkspaceMetric
      href={href}
      actionLabel={`Open ${title}`}
      actionIcon={<ArrowUpRight size={15} />}
      icon={icon}
      label={title}
      value={value}
      detail={helper}
      className={
        tone === "warning" && value > 0
          ? "border-amber-200/80 dark:border-amber-900 border-l-[3.5px] border-l-amber-500 bg-amber-50/40 dark:bg-amber-500/10"
          : undefined
      }
    />
  );
}

function ActionRequiredTable({
  data,
}: {
  data: Awaited<ReturnType<typeof getCustomerPortalDashboardData>>;
}) {
  const error = data.sectionErrors.actionRequired;

  return (
    <OperationalDataTable>
      <OperationalDataTableHeader
        eyebrow="Needs attention"
        title="Action Required"
        actions={<SecondaryLink href="/customer-portal/shipments">Open Shipments</SecondaryLink>}
      />
      {error ? (
        <OperationalDataTableWrap>
          <OperationalTable>
            <thead>
              <tr>
                <OperationalTableHead>Section Status</OperationalTableHead>
              </tr>
            </thead>
            <tbody>
              <OperationalTableEmpty colSpan={4}>{error}</OperationalTableEmpty>
            </tbody>
          </OperationalTable>
        </OperationalDataTableWrap>
      ) : (
        <OperationalDataTableWrap>
          <OperationalTable>
            <thead>
              <tr>
                <OperationalTableHead>Shipment</OperationalTableHead>
                <OperationalTableHead>Task</OperationalTableHead>
                <OperationalTableHead>Status</OperationalTableHead>
                <OperationalTableHead>Updated</OperationalTableHead>
              </tr>
            </thead>
            <tbody>
              {data.actionRequired.length === 0 ? (
                <OperationalTableEmpty colSpan={4}>
                  No customer action is pending right now.
                </OperationalTableEmpty>
              ) : (
                data.actionRequired.map((item) => (
                  <tr key={item.id}>
                    <OperationalTableCell className="font-medium">
                      <Link
                        href={item.href}
                        className="text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors"
                      >
                        {item.jobNumber}
                      </Link>
                    </OperationalTableCell>
                    <OperationalTableCell>
                      <div className="font-medium text-slate-900 dark:text-slate-100">
                        {item.title}
                      </div>
                      <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {truncate(item.detail, 52)}
                      </div>
                    </OperationalTableCell>
                    <OperationalTableCell>
                      <Pill
                        variant={badgeVariantForStatus(
                          item.status,
                          item.tone === "warning",
                        )}
                      >
                        {item.status}
                      </Pill>
                    </OperationalTableCell>
                    <OperationalTableCell className="text-slate-500 dark:text-slate-400">
                      <div>{formatDateTime(item.updatedAt)}</div>
                    </OperationalTableCell>
                  </tr>
                ))
              )}
            </tbody>
          </OperationalTable>
        </OperationalDataTableWrap>
      )}
    </OperationalDataTable>
  );
}

function RecentUpdatesPanel({
  data,
}: {
  data: Awaited<ReturnType<typeof getCustomerPortalDashboardData>>;
}) {
  const error = data.sectionErrors.recentUpdates;

  return (
    <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs">
      <PanelHeader
        icon={<PackageCheck size={16} />}
        title="Recent Shipment Updates"
        description="Latest customer-safe activity from your CHA workflow."
      />
      <div className="space-y-3 pt-4">
        {error ? (
          <SectionFallback message={error} />
        ) : data.recentUpdates.length === 0 ? (
          <SectionFallback message="No recent customer-facing shipment updates are available yet." />
        ) : (
          data.recentUpdates.map((item) => (
            <Link
              key={item.id}
              href={item.href}
              className="block rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 p-4 transition-all hover:-translate-y-0.5 hover:border-indigo-300 dark:hover:border-indigo-700 hover:shadow-sm"
            >
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1">
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    {item.title}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {item.jobNumber} • {item.stageLabel}
                  </p>
                  <p className="text-sm text-slate-500 dark:text-slate-400">{item.detail}</p>
                </div>
                <span className="text-[11px] uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
                  {formatDateTime(item.occurredAt)}
                </span>
              </div>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}

function OutstandingQueriesTable({
  data,
}: {
  data: Awaited<ReturnType<typeof getCustomerPortalDashboardData>>;
}) {
  const error = data.sectionErrors.outstandingQueries;

  return (
    <OperationalDataTable>
      <OperationalDataTableHeader eyebrow="Query threads" title="Outstanding Queries">
        <p>Open threads and customer-response deadlines across your jobs.</p>
      </OperationalDataTableHeader>
      {error ? (
        <OperationalDataTableWrap>
          <OperationalTable>
            <thead>
              <tr>
                <OperationalTableHead>Section Status</OperationalTableHead>
              </tr>
            </thead>
            <tbody>
              <OperationalTableEmpty colSpan={4}>{error}</OperationalTableEmpty>
            </tbody>
          </OperationalTable>
        </OperationalDataTableWrap>
      ) : (
        <OperationalDataTableWrap>
          <OperationalTable>
            <thead>
              <tr>
                <OperationalTableHead>Shipment</OperationalTableHead>
                <OperationalTableHead>Query</OperationalTableHead>
                <OperationalTableHead>Status</OperationalTableHead>
                <OperationalTableHead>Last Activity</OperationalTableHead>
              </tr>
            </thead>
            <tbody>
              {data.outstandingQueries.length === 0 ? (
                <OperationalTableEmpty colSpan={4}>
                  No open customer query threads are pending.
                </OperationalTableEmpty>
              ) : (
                data.outstandingQueries.map((query) => (
                  <tr key={query.id}>
                    <OperationalTableCell className="font-medium">
                      <Link
                        href={query.href}
                        className="text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors"
                      >
                        {query.jobNumber}
                      </Link>
                      <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {query.jobTitle}
                      </div>
                    </OperationalTableCell>
                    <OperationalTableCell>
                      <div className="font-medium text-slate-900 dark:text-slate-100">
                        {query.title}
                      </div>
                      <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {query.detail}
                      </div>
                      {query.lastMessagePreview ? (
                        <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                          Latest: {truncate(query.lastMessagePreview, 88)}
                        </div>
                      ) : null}
                    </OperationalTableCell>
                    <OperationalTableCell>
                      <div className="flex flex-col gap-2">
                        <Pill
                          variant={badgeVariantForStatus(
                            query.status,
                            query.requiresCustomerAction,
                          )}
                        >
                          {query.status}
                        </Pill>
                        <span className="text-[11px] uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
                          {query.priority} • {query.stageLabel}
                        </span>
                        {query.requiredResponseBy ? (
                          <span className="text-xs text-slate-500 dark:text-slate-400">
                            Due {formatDate(query.requiredResponseBy)}
                          </span>
                        ) : null}
                      </div>
                    </OperationalTableCell>
                    <OperationalTableCell className="text-slate-500 dark:text-slate-400">
                      {query.lastMessageAt
                        ? formatDateTime(query.lastMessageAt)
                        : query.requiredResponseBy
                          ? `Due ${formatDate(query.requiredResponseBy)}`
                          : "—"}
                    </OperationalTableCell>
                  </tr>
                ))
              )}
            </tbody>
          </OperationalTable>
        </OperationalDataTableWrap>
      )}
    </OperationalDataTable>
  );
}

function DocumentStatusCard({
  data,
}: {
  data: Awaited<ReturnType<typeof getCustomerPortalDashboardData>>;
}) {
  const error = data.sectionErrors.documentStatus;
  const counts = data.documentStatus.counts;

  return (
    <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs">
      <PanelHeader
        icon={<FileSearch size={16} />}
        title="Additional Documents Shared"
        description="Status of extra customer files that were shared from the portal."
      />
      <div className="space-y-4 pt-4">
        {error ? (
          <SectionFallback message={error} />
        ) : (
          <>
            <div className="flex flex-wrap gap-2">
              <StatusCount label="Uploaded" count={counts.uploaded} variant="default" />
              <StatusCount label="Under Review" count={counts.underReview} variant="secondary" />
              <StatusCount label="Accepted" count={counts.accepted} variant="success" />
              <StatusCount label="Rejected" count={counts.rejected} variant="destructive" />
              <StatusCount label="Clarification" count={counts.clarificationRequired} variant="warning" />
              <StatusCount label="Re-upload" count={counts.reuploadRequired} variant="warning" />
            </div>

            <OperationalDataTableWrap>
              <OperationalTable>
                <thead>
                  <tr>
                    <OperationalTableHead>Shipment</OperationalTableHead>
                    <OperationalTableHead>Requirement</OperationalTableHead>
                    <OperationalTableHead>Status</OperationalTableHead>
                  </tr>
                </thead>
                <tbody>
                  {data.documentStatus.recentItems.length === 0 ? (
                    <OperationalTableEmpty colSpan={3}>
                      No additional customer documents have been shared yet.
                    </OperationalTableEmpty>
                  ) : (
                    data.documentStatus.recentItems.map((item) => (
                      <tr key={item.id}>
                        <OperationalTableCell className="font-medium">
                          <Link
                            href={item.href}
                            className="text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors"
                          >
                            {item.jobNumber}
                          </Link>
                          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                            {formatDateTime(item.updatedAt)}
                          </div>
                        </OperationalTableCell>
                        <OperationalTableCell>
                          <div className="font-medium text-slate-900 dark:text-slate-100">
                            {item.requirementName}
                          </div>
                          {item.reviewerComment ? (
                            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                              {truncate(item.reviewerComment, 88)}
                            </div>
                          ) : null}
                        </OperationalTableCell>
                        <OperationalTableCell>
                          <Pill variant={badgeVariantForStatus(item.status, true)}>
                            {item.status}
                          </Pill>
                        </OperationalTableCell>
                      </tr>
                    ))
                  )}
                </tbody>
              </OperationalTable>
            </OperationalDataTableWrap>
          </>
        )}
      </div>
    </div>
  );
}

function NotificationSummaryCard({
  data,
}: {
  data: Awaited<ReturnType<typeof getCustomerPortalDashboardData>>;
}) {
  const error = data.sectionErrors.notificationSummary;

  return (
    <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs">
      <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 border border-indigo-100 dark:border-indigo-900 bg-indigo-50/60 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
            <Bell size={16} />
          </span>
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Notifications Summary
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Recent portal alerts for this signed-in customer contact.
            </p>
          </div>
        </div>
        <SecondaryLink href="/customer-portal/notifications">Open</SecondaryLink>
      </div>
      <div className="space-y-4 pt-4">
        {error ? (
          <SectionFallback message={error} />
        ) : (
          <>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 px-4 py-3">
              <p className="text-[11px] font-bold tracking-widest text-slate-500 dark:text-slate-400 uppercase">
                Unread Alerts
              </p>
              <p
                className={`mt-2 text-3xl font-mono font-bold ${data.notificationSummary.unreadCount > 0 ? "text-amber-600 dark:text-amber-400" : "text-slate-900 dark:text-slate-100"}`}
              >
                {data.notificationSummary.unreadCount}
              </p>
            </div>
            {data.notificationSummary.recent.length === 0 ? (
              <SectionFallback message="No customer portal notifications have been generated yet." />
            ) : (
              <div className="space-y-3">
                {data.notificationSummary.recent.map((notification) => (
                  <Link
                    key={notification.id}
                    href={notification.href || "/customer-portal/notifications"}
                    className={`block rounded-xl border px-4 py-3 transition-all hover:-translate-y-0.5 hover:shadow-sm ${
                      notification.readAt
                        ? "border-slate-200/90 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40"
                        : "border-amber-200/80 dark:border-amber-900 border-l-[3.5px] border-l-amber-500 bg-amber-50/40 dark:bg-amber-500/10"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                          {notification.title}
                        </p>
                        {notification.body ? (
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {truncate(notification.body, 96)}
                          </p>
                        ) : null}
                      </div>
                      <Pill variant={notification.readAt ? "secondary" : "warning"}>
                        {notification.readAt ? "Read" : "Unread"}
                      </Pill>
                    </div>
                    <div className="mt-2 text-[11px] uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
                      {notification.kind.replaceAll("_", " ")} •{" "}
                      {formatDateTime(notification.createdAt)}
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function ServiceFeedbackCard({
  data,
}: {
  data: Awaited<ReturnType<typeof getCustomerPortalDashboardData>>;
}) {
  const error = data.sectionErrors.serviceFeedback;
  const hasNoFeedback =
    data.serviceFeedback.pending.length === 0 &&
    data.serviceFeedback.recentSubmitted.length === 0;

  return (
    <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs">
      <PanelHeader
        icon={<Star size={16} />}
        title="Service Feedback"
        description="Completed shipments waiting for rating, plus recent submitted feedback."
      />
      <div className="space-y-5 pt-4">
        {error ? (
          <SectionFallback message={error} />
        ) : hasNoFeedback ? (
          <SectionFallback message="No feedback prompts or recent shipment ratings are available yet." />
        ) : (
          <>
            <div className="space-y-3">
              <p className="text-[11px] font-bold tracking-widest text-slate-500 dark:text-slate-400 uppercase">
                Awaiting Rating
              </p>
              {data.serviceFeedback.pending.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  No completed shipments are waiting for a rating.
                </p>
              ) : (
                data.serviceFeedback.pending.map((item) => (
                  <Link
                    key={item.id}
                    href={item.href}
                    className="block rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3 transition-all hover:-translate-y-0.5 hover:border-indigo-300 dark:hover:border-indigo-700 hover:shadow-sm"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                          {item.jobNumber}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {item.jobTitle} • {item.stageLabel}
                        </p>
                      </div>
                      <Pill variant="warning">Pending Rating</Pill>
                    </div>
                  </Link>
                ))
              )}
            </div>

            <div className="space-y-3">
              <p className="text-[11px] font-bold tracking-widest text-slate-500 dark:text-slate-400 uppercase">
                Recently Submitted
              </p>
              {data.serviceFeedback.recentSubmitted.length === 0 ? (
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  No shipment ratings have been submitted by this contact yet.
                </p>
              ) : (
                data.serviceFeedback.recentSubmitted.map((item) => (
                  <Link
                    key={item.id}
                    href={item.href}
                    className="block rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 px-4 py-3 transition-all hover:-translate-y-0.5 hover:border-indigo-300 dark:hover:border-indigo-700 hover:shadow-sm"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                          {item.jobNumber}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {item.overallRating
                            ? `${item.overallRating}/5 rating`
                            : "Rating submitted"}
                          {item.categoryLabel ? ` • ${item.categoryLabel}` : ""}
                          {item.submittedAt
                            ? ` • ${formatDate(item.submittedAt)}`
                            : ""}
                        </p>
                      </div>
                      <Pill
                        variant={
                          item.followUpStatus === "CLOSED" ? "success" : "secondary"
                        }
                      >
                        {item.followUpStatus || "Submitted"}
                      </Pill>
                    </div>
                  </Link>
                ))
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function StatusCount({
  label,
  count,
  variant,
}: {
  label: string;
  count: number;
  variant: BadgeVariant;
}) {
  return (
    <Pill variant={variant}>
      {label}: <span className="ml-1 font-mono font-bold">{count}</span>
    </Pill>
  );
}

function SectionFallback({ message }: { message: string }) {
  return (
    <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 px-4 py-6 text-sm text-slate-500 dark:text-slate-400">
      {message}
    </div>
  );
}

function badgeVariantForStatus(
  status: string,
  emphasizeWarning = false,
): BadgeVariant {
  const normalized = status.toUpperCase();
  if (normalized.includes("REJECT") || normalized.includes("FAILED"))
    return "destructive";
  if (
    normalized.includes("ACCEPT") ||
    normalized.includes("FILED") ||
    normalized.includes("READ") ||
    normalized.includes("CLOSED")
  )
    return "success";
  if (
    emphasizeWarning ||
    normalized.includes("PENDING") ||
    normalized.includes("REUPLOAD") ||
    normalized.includes("CLARIFICATION") ||
    normalized.includes("AWAITING")
  ) {
    return "warning";
  }
  return "secondary";
}

function formatDateTime(value: string) {
  return new Date(value).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function truncate(value: string, limit: number) {
  return value.length > limit ? `${value.slice(0, limit - 1)}…` : value;
}
