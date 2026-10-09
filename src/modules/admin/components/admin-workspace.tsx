"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AlertTriangle,
  Bell,
  Bug,
  Database,
  FlaskConical,
  Gauge,
  KeyRound,
  LoaderCircle,
  MessageSquareText,
  Monitor,
  Settings2,
  ShieldCheck,
  Users,
  type LucideIcon,
} from "lucide-react";
import * as React from "react";
import type {
  HTMLAttributes,
  ReactNode,
  TableHTMLAttributes,
} from "react";
import { cn } from "@/lib/utils";
import {
  WorkspaceAction,
  type WorkspaceActionProps,
  WorkspaceBadge,
  WorkspaceEmptyTableRow,
  WorkspaceField,
  WorkspaceMetric,
  WorkspacePanel,
  WorkspacePanelHeader,
  WorkspaceSelect,
  WorkspaceState,
  WorkspaceTable,
  WorkspaceTextarea,
} from "@/components/layout/workspace";

type AdminRouteMeta = {
  eyebrow: string;
  title: string;
  description: string;
  icon: LucideIcon;
};

const exactRouteMeta: Record<string, AdminRouteMeta> = {
  "/admin": {
    eyebrow: "Organisation control",
    title: "Admin",
    description: "Manage access, settings, and security.",
    icon: Gauge,
  },
  "/admin/data-tools": {
    eyebrow: "Controlled data operations",
    title: "Data tools",
    description: "Import and validate organisation data.",
    icon: Database,
  },
  "/admin/google-chat": {
    eyebrow: "Integration administration",
    title: "Google Chat administration",
    description: "Review Chat access, spaces, and delivery status.",
    icon: MessageSquareText,
  },
  "/admin/notifications": {
    eyebrow: "Notification operations",
    title: "Notification administration",
    description: "Review delivery issues and retry failures.",
    icon: Bell,
  },
  "/admin/passkeys": {
    eyebrow: "Access security",
    title: "Passkey resets",
    description: "Handle passkey reset requests.",
    icon: KeyRound,
  },
  "/admin/roles": {
    eyebrow: "Access control",
    title: "Roles and permissions",
    description: "Manage roles and permissions.",
    icon: Users,
  },
  "/admin/sessions": {
    eyebrow: "Session security",
    title: "Session monitor",
    description: "Review sessions and sign-in activity.",
    icon: Monitor,
  },
  "/admin/settings": {
    eyebrow: "Configuration",
    title: "Organisation settings",
    description: "Manage organisation-wide settings.",
    icon: Settings2,
  },
  "/admin/settings/security-policy": {
    eyebrow: "Administration",
    title: "Organisation security policy",
    description: "Authentication rules that apply to every member of this organisation. You cannot set these below the platform's hard minimums.",
    icon: ShieldCheck,
  },
  "/admin/work-pet": {
    eyebrow: "Assistant governance",
    title: "Work Pet governance",
    description: "Control Mona rollout, model policy, analytics, and feedback review.",
    icon: MessageSquareText,
  },
  "/admin/simulation": {
    eyebrow: "Controlled diagnostics",
    title: "Time simulation",
    description: "Test workflow timing safely.",
    icon: FlaskConical,
  },
  "/admin/alpha-testing": {
    eyebrow: "Quality & feedback",
    title: "Alpha Testing",
    description: "Bugs, workflow gaps, and improvement suggestions from human and virtual users.",
    icon: Bug,
  },
};

const navigationItems = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/roles", label: "Roles" },
  { href: "/admin/settings", label: "Settings" },
  { href: "/admin/work-pet", label: "Work Pet" },
  { href: "/admin/passkeys", label: "Passkeys" },
  { href: "/admin/sessions", label: "Sessions" },
  { href: "/admin/data-tools", label: "Data tools" },
  { href: "/admin/simulation", label: "Simulation" },
  { href: "/admin/alpha-testing", label: "Alpha Testing" },
  { href: "/admin/notifications", label: "Notifications" },
  { href: "/admin/google-chat", label: "Google Chat" },
] as const;

function normalizePathname(pathname: string | null) {
  if (!pathname) return "/";
  const normalized = pathname.replace(/\/+$/, "");
  return normalized || "/";
}

export function getAdminRouteMeta(pathname: string | null): AdminRouteMeta {
  return exactRouteMeta[normalizePathname(pathname)] ?? exactRouteMeta["/admin"];
}

export function AdminWorkspaceFrame({ children }: { children: ReactNode }) {
  const pathname = normalizePathname(usePathname());

  if (pathname === "/admin/design-system" || pathname.startsWith("/admin/design-system/")) {
    return <>{children}</>;
  }

  const meta = getAdminRouteMeta(pathname);
  const Icon = meta.icon;

  return (
    <div className="flex flex-col gap-6" data-admin-workspace="true">
      <section className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-xl bg-(--frappe-primary-soft) border border-(--frappe-primary-soft-border) flex items-center justify-center text-(--frappe-primary) shrink-0">
            <Icon size={22} aria-hidden="true" />
          </div>
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-(--frappe-primary-strong) bg-(--frappe-primary-soft) px-2 py-0.5 rounded-md border border-(--frappe-primary-soft-border)">
              {meta.eyebrow}
            </span>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight mt-1">
              {meta.title}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 max-w-3xl">
              {meta.description}
            </p>
          </div>
        </div>
      </section>
      <nav
        className="flex min-w-0 gap-2 overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-2 shadow-sm"
        aria-label="Administration workspace"
      >
        {navigationItems.map((item) => {
          const active =
            item.href === "/admin"
              ? pathname === item.href
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "inline-flex min-h-10 flex-none items-center justify-center rounded-lg px-4 text-xs font-bold uppercase tracking-wider transition-colors",
                active
                  ? "text-(--frappe-primary-strong) bg-(--frappe-primary-soft) border border-(--frappe-primary-soft-border)"
                  : "text-slate-500 dark:text-slate-400 border border-transparent hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800",
              )}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div>{children}</div>
    </div>
  );
}

export const AdminButton = React.forwardRef<
  HTMLButtonElement,
  WorkspaceActionProps
>(({ variant = "secondary", ...props }, ref) => (
  <WorkspaceAction ref={ref} variant={variant} {...props} />
));

AdminButton.displayName = "AdminButton";

export const AdminInput = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, type, ...props }, ref) => {
  const isChoice = type === "checkbox" || type === "radio";
  const isManaged = type === "file" || type === "hidden";
  return (
    // eslint-disable-next-line no-restricted-syntax -- AdminInput is the design-system primitive itself: it wraps the raw <input> to normalize checkbox/radio/file/hidden variants, and is imported as <AdminInput> by other admin files instead of raw <input>.
    <input
      ref={ref}
      type={type}
      className={cn(
        isChoice
          ? "mnx-choice-control"
          : isManaged
            ? "mnx-managed-input"
            : "mnx-field-control",
        className,
      )}
      {...props}
    />
  );
});

AdminInput.displayName = "AdminInput";

export const AdminTextarea = WorkspaceTextarea;
export const AdminSelect = WorkspaceSelect;
export const AdminField = WorkspaceField;
export const AdminBadge = WorkspaceBadge;

export function AdminPanel({
  className,
  ...props
}: HTMLAttributes<HTMLElement>) {
  return <WorkspacePanel className={cn("mnx-admin-panel", className)} {...props} />;
}

export const AdminPanelHeader = WorkspacePanelHeader;
export const AdminMetric = WorkspaceMetric;

export function AdminTable({
  className,
  ...props
}: TableHTMLAttributes<HTMLTableElement>) {
  return (
    <WorkspaceTable className={cn("mnx-admin-table", className)} {...props} />
  );
}

export const AdminEmptyTableRow = WorkspaceEmptyTableRow;

export function AdminLoadingState({
  description = "Loading administration data.",
}: {
  description?: string;
}) {
  return (
    <WorkspaceState
      variant="loading"
      eyebrow="Administration"
      title="Loading workspace"
      description={description}
      icon={<LoaderCircle className="mnx-state-spinner" aria-hidden="true" />}
    />
  );
}

export function AdminErrorState({
  description,
  onRetry,
}: {
  description: string;
  onRetry?: () => void;
}) {
  return (
    <WorkspaceState
      variant="danger"
      eyebrow="Administration"
      title="This workspace could not be loaded"
      description={description}
      icon={<AlertTriangle aria-hidden="true" />}
      action={
        onRetry ? <WorkspaceAction onClick={onRetry}>Try again</WorkspaceAction> : null
      }
    />
  );
}

export function AdminPermissionState({ description }: { description: string }) {
  return (
    <WorkspaceState
      variant="permission"
      eyebrow="Administration"
      title="Access restricted"
      description={description}
      icon={<ShieldCheck aria-hidden="true" />}
    />
  );
}
