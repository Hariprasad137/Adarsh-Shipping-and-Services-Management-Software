import Link from "next/link";
import { CustomerPortalAuth } from "@/components/monolith";
import { PortalLoginForm } from "@/modules/customer-portal/components/client-actions";

export default function CustomerPortalLoginPage() {
  return (
    <CustomerPortalAuth
      eyebrow="Customer secure authentication"
      title="Welcome back"
      description="Sign in to review shipments, documents, approvals, and customer-safe CHA updates."
      footer={
        <>
          <Link
            href="/customer-portal/forgot-password"
            className="inline-flex items-center justify-center py-2 px-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-xs rounded-lg transition-all"
          >
            Forgot Password?
          </Link>
          <span className="text-xs text-slate-500 dark:text-slate-400">Protected customer access</span>
        </>
      }
    >
      <PortalLoginForm />
    </CustomerPortalAuth>
  );
}
