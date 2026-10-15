"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { useState, useTransition } from "react";
import {
  Bell,
  CheckSquare,
  Clock,
  FileText,
  LayoutDashboard,
  LogOut,
  Mail,
  Phone,
  Settings,
  ShieldAlert,
  Ship,
} from "lucide-react";
import { toast } from "@/modules/notifications/client";
import {
  MonolithThemePicker,
  MonolithThemeProvider,
} from "@/components/monolith";
import { WorkspaceDialog } from "@/components/layout/workspace-dialog";
import type { PortalCoordinator } from "@/modules/customer-portal/types";

const FIELD_CLASSES =
  "w-full px-3 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-900/40 focus:border-indigo-300 dark:focus:border-indigo-700 disabled:opacity-60 disabled:cursor-not-allowed";

const LABEL_CLASSES =
  "block text-[11px] font-bold tracking-widest text-slate-500 dark:text-slate-400 uppercase";

const PRIMARY_BUTTON_CLASSES =
  "w-full py-3.5 px-4 bg-gradient-to-r from-indigo-600 via-indigo-700 to-indigo-600 hover:from-indigo-700 hover:to-indigo-800 text-white font-semibold text-sm rounded-xl shadow-lg shadow-indigo-600/25 transition-all active:scale-[0.99] disabled:opacity-60";

export function PortalLoginForm() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        startTransition(async () => {
          const response = await fetch("/api/customer-portal/auth/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, password }),
          });
          const json = await response.json();
          if (!json.ok) {
            toast.error(json.error || "Login failed");
            return;
          }
          router.push("/customer-portal/dashboard");
          router.refresh();
        });
      }}
    >
      <div className="space-y-2">
        <label className={LABEL_CLASSES}>Email</label>
        <input
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          type="email"
          required
          className={FIELD_CLASSES}
        />
      </div>
      <div className="space-y-2">
        <label className={LABEL_CLASSES}>Password</label>
        <input
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          type="password"
          required
          className={FIELD_CLASSES}
        />
      </div>
      <button type="submit" className={PRIMARY_BUTTON_CLASSES} disabled={pending}>
        {pending ? "Signing In..." : "Sign In"}
      </button>
    </form>
  );
}

export function PortalActivationForm({
  token,
  reset = false,
}: {
  token: string;
  reset?: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [password, setPassword] = useState("");

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        startTransition(async () => {
          const response = await fetch(
            reset
              ? "/api/customer-portal/auth/forgot-password"
              : "/api/customer-portal/auth/activate",
            {
              method: reset ? "PATCH" : "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ token, password }),
            },
          );
          const json = await response.json();
          if (!json.ok) {
            toast.error(json.error || "Request failed");
            return;
          }
          toast.success(
            reset ? "Password reset successful" : "Account activated",
          );
          router.push("/customer-portal/login");
        });
      }}
    >
      <div className="space-y-2">
        <label className={LABEL_CLASSES}>
          {reset ? "New Password" : "Create Password"}
        </label>
        <input
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          type="password"
          required
          minLength={12}
          className={FIELD_CLASSES}
        />
      </div>
      <button type="submit" className={PRIMARY_BUTTON_CLASSES} disabled={pending}>
        {pending
          ? "Submitting..."
          : reset
            ? "Reset Password"
            : "Activate Account"}
      </button>
    </form>
  );
}

export function PortalForgotPasswordRequestForm() {
  const [email, setEmail] = useState("");
  const [pending, startTransition] = useTransition();

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        startTransition(async () => {
          await fetch("/api/customer-portal/auth/forgot-password", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email }),
          });
          toast.success("If that account exists, a reset link has been sent.");
        });
      }}
    >
      <div className="space-y-2">
        <label className={LABEL_CLASSES}>Email</label>
        <input
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          type="email"
          required
          className={FIELD_CLASSES}
        />
      </div>
      <button type="submit" className={PRIMARY_BUTTON_CLASSES} disabled={pending}>
        {pending ? "Sending..." : "Send Reset Link"}
      </button>
    </form>
  );
}

export function PortalMarkAllReadButton() {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={async () => {
        await fetch("/api/customer-portal/notifications/read-all", {
          method: "POST",
        });
        router.refresh();
      }}
      className="py-2 px-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-xs rounded-lg transition-all"
    >
      Mark All Read
    </button>
  );
}

// Portal shell layout

interface PortalShellClientProps {
  children: ReactNode;
  portalUser: {
    name: string;
    email: string;
    designation: string | null;
    customer: {
      id: string;
      name: string;
    };
  };
  unreadNotificationsCount: number;
  pendingApprovalsCount: number;
  activeShipmentsCount: number;
  coordinator: PortalCoordinator | null;
}

export function PortalShellClient({ ...props }: PortalShellClientProps) {
  return (
    <MonolithThemeProvider>
      <PortalShellClientBody {...props} />
    </MonolithThemeProvider>
  );
}

function PortalShellClientBody({
  children,
  portalUser,
  unreadNotificationsCount,
  pendingApprovalsCount,
  activeShipmentsCount,
  coordinator,
}: PortalShellClientProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [contactModalOpen, setContactModalOpen] = useState(false);

  const menuItems = [
    {
      href: "/customer-portal/dashboard",
      label: "Overview",
      icon: LayoutDashboard,
    },
    {
      href: "/customer-portal/shipments",
      label: "Shipments",
      icon: Ship,
      badge: activeShipmentsCount > 0 ? activeShipmentsCount : undefined,
    },
    {
      href: "/customer-portal/approvals",
      label: "Approvals",
      icon: CheckSquare,
      badge: pendingApprovalsCount > 0 ? pendingApprovalsCount : undefined,
    },
    {
      href: "/customer-portal/kyc",
      label: "KYC & Documents",
      icon: FileText,
    },
    {
      href: "/customer-portal/quotations",
      label: "Quotations",
      icon: FileText,
    },
    {
      href: "/customer-portal/notifications",
      label: "Notifications",
      icon: Bell,
      badge:
        unreadNotificationsCount > 0 ? unreadNotificationsCount : undefined,
    },
  ];

  const isActive = (href: string) => {
    if (href === "/customer-portal/dashboard") {
      return pathname === href;
    }
    return pathname.startsWith(href);
  };

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .substring(0, 2)
      .toUpperCase();
  };

  return (
    <div className="w-full min-h-screen h-screen grid grid-cols-1 lg:grid-cols-[238px_minmax(0,1fr)] grid-rows-[minmax(0,1fr)_auto] lg:grid-rows-[minmax(0,1fr)] overflow-hidden bg-[#fafbff] dark:bg-slate-950 text-slate-900 dark:text-slate-100 isolate">
      <aside className="hidden lg:flex min-w-0 flex-col gap-7 p-6 overflow-y-auto border-r border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="flex items-center gap-3 min-w-0">
          <div className="relative w-9.5 h-9.5 shrink-0 rounded-lg bg-gradient-to-r from-indigo-600 via-indigo-700 to-indigo-600 shadow-sm" aria-hidden="true" />
          <div>
            <strong className="block text-slate-900 dark:text-slate-100 text-[13px] tracking-wider">
              MONOLITH
            </strong>
            <small className="block text-[11px] font-bold tracking-wider uppercase text-slate-500 dark:text-slate-400">
              Customer Portal
            </small>
          </div>
        </div>

        <div>
          <div className="text-[11px] font-bold tracking-wider uppercase text-slate-500 dark:text-slate-400">
            Workspace
          </div>
          <nav className="grid gap-1.5 mt-2.5">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`w-full min-h-[42px] grid grid-cols-[18px_minmax(0,1fr)_auto] items-center gap-2.5 px-2.5 py-2 rounded-lg border transition-colors ${
                    active
                      ? "border-indigo-200/70 dark:border-indigo-900 bg-indigo-50/70 dark:bg-indigo-500/10 text-slate-900 dark:text-slate-100"
                      : "border-transparent text-slate-500 dark:text-slate-400 hover:border-slate-200 dark:hover:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100"
                  }`}
                >
                  <Icon size={17} />
                  <span className="text-sm font-medium truncate">{item.label}</span>
                  {item.badge !== undefined && (
                    <span className="min-w-5 min-h-5 grid place-items-center px-1.5 rounded-full text-white bg-indigo-600 text-[9px] font-extrabold">
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        <div>
          <div className="text-[11px] font-bold tracking-wider uppercase text-slate-500 dark:text-slate-400">
            Account
          </div>
          <nav className="grid gap-1.5 mt-2.5">
            <Link
              href="/customer-portal/profile"
              className={`w-full min-h-[42px] grid grid-cols-[18px_minmax(0,1fr)_auto] items-center gap-2.5 px-2.5 py-2 rounded-lg border transition-colors ${
                pathname === "/customer-portal/profile" ||
                pathname === "/customer-portal/security"
                  ? "border-indigo-200/70 dark:border-indigo-900 bg-indigo-50/70 dark:bg-indigo-500/10 text-slate-900 dark:text-slate-100"
                  : "border-transparent text-slate-500 dark:text-slate-400 hover:border-slate-200 dark:hover:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100"
              }`}
            >
              <Settings size={17} />
              <span className="text-sm font-medium truncate">Settings</span>
            </Link>
            <button
              onClick={async () => {
                await fetch("/api/customer-portal/auth/logout", {
                  method: "POST",
                });
                router.push("/customer-portal/login");
                router.refresh();
              }}
              className="w-full min-h-[42px] grid grid-cols-[18px_minmax(0,1fr)_auto] items-center gap-2.5 px-2.5 py-2 rounded-lg border border-transparent text-slate-500 dark:text-slate-400 hover:border-slate-200 dark:hover:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 transition-colors text-left"
            >
              <LogOut size={17} />
              <span className="text-sm font-medium truncate">Logout</span>
            </button>
          </nav>
        </div>

        {coordinator && (
          <div className="mt-auto grid gap-2.5 p-4 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 shadow-xs">
            <strong className="text-slate-900 dark:text-slate-100 text-sm">
              Need assistance?
            </strong>
            <p className="text-slate-500 dark:text-slate-400 text-xs leading-relaxed">
              Your assigned CHA coordinator is available for shipment or
              document queries.
            </p>
            <button
              type="button"
              onClick={() => setContactModalOpen(true)}
              className="py-1.5 px-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-xs rounded-lg transition-all"
            >
              Contact coordinator
            </button>
          </div>
        )}
      </aside>

      <main className="min-w-0 min-h-0 grid grid-rows-[auto_minmax(0,1fr)] overflow-hidden row-start-1">
        <header className="min-w-0 min-h-[68px] flex items-center justify-between gap-4 px-4 sm:px-6 lg:px-8 border-b border-slate-200/90 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm">
          <div className="min-w-0">
            <small className="block overflow-hidden text-ellipsis whitespace-nowrap text-[11px] font-bold tracking-wider uppercase text-slate-500 dark:text-slate-400">
              Customer Portal / {pathname.split("/").pop()}
            </small>
            <strong className="block overflow-hidden text-ellipsis whitespace-nowrap text-slate-900 dark:text-slate-100">
              {portalUser.customer.name}
            </strong>
          </div>

          <div className="min-w-0 flex items-center gap-2">
            <MonolithThemePicker
              allowedThemes={["light", "dark"]}
              ariaLabel="Customer portal theme"
            />
            <Link
              href="/customer-portal/notifications"
              className="relative w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
              aria-label="Notifications"
            >
              <Bell size={18} />
              {unreadNotificationsCount > 0 ? (
                <span
                  className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500"
                  aria-hidden="true"
                />
              ) : null}
            </Link>
            <button
              type="button"
              onClick={() => router.push("/customer-portal/profile")}
              className="min-w-0 flex items-center gap-2 pl-1 pr-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 hover:border-indigo-300 dark:hover:border-indigo-700 transition-colors"
            >
              <span className="w-8 h-8 shrink-0 grid place-items-center rounded-full text-white bg-gradient-to-r from-indigo-600 via-indigo-700 to-indigo-600 text-[10px] font-extrabold">
                {getInitials(portalUser.name)}
              </span>
              <span className="hidden sm:block min-w-0 text-left">
                <strong className="block max-w-[170px] overflow-hidden text-ellipsis whitespace-nowrap text-[11px] text-slate-900 dark:text-slate-100">
                  {portalUser.name}
                </strong>
                <span className="block max-w-[170px] overflow-hidden text-ellipsis whitespace-nowrap text-[9px] text-slate-500 dark:text-slate-400">
                  {portalUser.designation ?? "Portal contact"}
                </span>
              </span>
            </button>
          </div>
        </header>

        <div className="w-full min-w-0 min-h-0 overflow-x-hidden overflow-y-auto overscroll-contain">
          {children}
        </div>
      </main>

      <nav
        className="lg:hidden row-start-2 grid grid-cols-5 gap-1 p-2 border-t border-slate-200/90 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm"
        aria-label="Mobile customer portal navigation"
      >
        {menuItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`min-w-0 grid place-items-center gap-1 py-1.5 px-0.5 rounded-lg text-center text-[9px] ${
                active
                  ? "text-indigo-700 dark:text-indigo-400 bg-indigo-50/60 dark:bg-indigo-500/10"
                  : "text-slate-500 dark:text-slate-400"
              }`}
            >
              <Icon size={18} />
              <span>{item.label.split(" ")[0]}</span>
            </Link>
          );
        })}
      </nav>

      <WorkspaceDialog
        open={contactModalOpen && Boolean(coordinator)}
        onClose={() => setContactModalOpen(false)}
        eyebrow="Customer support"
        title="CHA Support Coordinator"
        description="Get directly in touch with your assigned operational manager."
        size="compact"
      >
        {coordinator ? (
          <div className="grid gap-4">
            <div className="grid gap-3 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 border border-indigo-100 dark:border-indigo-900 bg-indigo-50/60 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                  <Settings size={18} />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {coordinator.name}
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {coordinator.designation ?? "Operations Executive"}
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <a
                  href={`mailto:${coordinator.email}`}
                  className="flex items-center gap-2.5 text-xs text-indigo-600 dark:text-indigo-400 hover:underline"
                >
                  <Mail size={14} />
                  <span>{coordinator.email}</span>
                </a>
                {coordinator.phone && (
                  <a
                    href={`tel:${coordinator.phone}`}
                    className="flex items-center gap-2.5 text-xs text-indigo-600 dark:text-indigo-400 hover:underline"
                  >
                    <Phone size={14} />
                    <span>{coordinator.phone}</span>
                  </a>
                )}
                {coordinator.officeHours && (
                  <div className="flex items-center gap-2.5 text-xs text-slate-500 dark:text-slate-400">
                    <Clock size={14} />
                    <span>Office Hours: {coordinator.officeHours}</span>
                  </div>
                )}
              </div>
            </div>

            {coordinator.escalationName && (
              <div className="grid gap-2 p-4 rounded-xl border border-amber-200/80 dark:border-amber-900 bg-amber-50/40 dark:bg-amber-500/10">
                <h5 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                  <ShieldAlert size={14} />
                  <span>Escalation Contact</span>
                </h5>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  If your issue is unresolved, escalate to:
                </p>
                <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  {coordinator.escalationName}
                </p>
                {coordinator.escalationEmail && (
                  <a
                    href={`mailto:${coordinator.escalationEmail}`}
                    className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline"
                  >
                    {coordinator.escalationEmail}
                  </a>
                )}
              </div>
            )}
          </div>
        ) : null}
      </WorkspaceDialog>
    </div>
  );
}
