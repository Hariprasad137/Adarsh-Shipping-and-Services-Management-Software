import Link from "next/link";
import { CustomerPortalAuth } from "@/components/monolith";
import { PublicStatus } from "@/modules/auth/components/public-workspace";
import { TriangleAlert } from "lucide-react";
import { PortalActivationForm } from "@/modules/customer-portal/components/client-actions";

export default async function CustomerPortalActivatePage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  return (
    <CustomerPortalAuth
      eyebrow="Portal activation"
      title="Create your credentials"
      description="Activate the invited customer contact and protect this workspace with a strong password."
      footer={
        <>
          <Link
            href="/customer-portal/login"
            className="inline-flex items-center justify-center py-2 px-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-xs rounded-lg transition-all"
          >
            Back to Sign In
          </Link>
          <span className="text-xs text-slate-500 dark:text-slate-400">Single-use secure link</span>
        </>
      }
    >
      {token ? (
        <PortalActivationForm token={token} />
      ) : (
        <PublicStatus
          tone="danger"
          eyebrow="Activation unavailable"
          title="Missing activation token"
          description="Use the complete secure link sent to your email."
          icon={<TriangleAlert size={18} />}
        />
      )}
    </CustomerPortalAuth>
  );
}
