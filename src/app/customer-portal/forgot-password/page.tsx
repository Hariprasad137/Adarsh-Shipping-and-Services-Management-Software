import Link from "next/link";
import { CustomerPortalAuth } from "@/components/monolith";
import {
  PortalActivationForm,
  PortalForgotPasswordRequestForm,
} from "@/modules/customer-portal/components/client-actions";

export default async function CustomerPortalForgotPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  return (
    <CustomerPortalAuth
      eyebrow={token ? "Password reset" : "Access recovery"}
      title={token ? "Choose a new password" : "Recover portal access"}
      description={
        token
          ? "Enter a new password to finish the secure recovery flow."
          : "Request a password reset link for an activated customer contact."
      }
      footer={
        <>
          <Link
            href="/customer-portal/login"
            className="inline-flex items-center justify-center py-2 px-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-xs rounded-lg transition-all"
          >
            Back to Sign In
          </Link>
          <span className="text-xs text-slate-500 dark:text-slate-400">Privacy-preserving recovery</span>
        </>
      }
    >
      {token ? (
        <PortalActivationForm token={token} reset />
      ) : (
        <PortalForgotPasswordRequestForm />
      )}
    </CustomerPortalAuth>
  );
}
