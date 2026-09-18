import { ButtonLink } from "@/components/ui/button";
import { getSession } from "@/lib/auth";
import { requirePermission } from "@/lib/rbac";
import { listPendingChaQuoteProcesses } from "@/modules/crm/quote-process";
import { redirect } from "next/navigation";

function formatQueueDate(value: Date | string) {
  return new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatWaiting(value: Date | string) {
  const days = Math.floor(
    (Date.now() - new Date(value).getTime()) / (24 * 60 * 60 * 1000),
  );
  if (days <= 0) return "Today";
  if (days === 1) return "1 day";
  return `${days} days`;
}

const cardClass =
  "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-4";

export default async function ChaProcessPage() {
  const session = await getSession();
  if (!session?.user) redirect("/login");

  const orgId = session.user.orgId;
  if (!orgId) redirect("/setup");

  await requirePermission(session.user.id, "cha.job.read");
  const items = await listPendingChaQuoteProcesses(orgId);

  const oldest = items.reduce<Date | null>((acc, item) => {
    const created = new Date(item.createdAt);
    return !acc || created < acc ? created : acc;
  }, null);
  const distinctCustomers = new Set(items.map((item) => item.customerName)).size;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className={cardClass}>
          <p className="text-2xl font-bold text-slate-800 dark:text-slate-100">{items.length}</p>
          <p className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400 mt-1">Awaiting Processing</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Approved quotations not yet converted into a CHA job</p>
        </div>
        <div className={cardClass}>
          <p className="text-2xl font-bold text-slate-800 dark:text-slate-100">{distinctCustomers}</p>
          <p className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400 mt-1">Customers Waiting</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Distinct customer accounts in the processing queue</p>
        </div>
        <div className={cardClass}>
          <p className="text-2xl font-bold text-slate-800 dark:text-slate-100">{oldest ? formatWaiting(oldest) : "—"}</p>
          <p className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400 mt-1">Oldest In Queue</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Time the earliest quotation has been waiting for processing</p>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-5 space-y-4">
        <div>
          <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">Approved Quotations</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Open a quotation to create the CHA job and capture the remaining operational details.
          </p>
        </div>

        {items.length === 0 ? (
          <div className="py-12 flex flex-col items-center text-center gap-4">
            <div>
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">No CHA quotations are waiting for processing</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">New customs quotations from CRM will appear here after booking creation.</p>
            </div>
            <ButtonLink href="/crm/quotes" variant="accent">
              Review quotations
            </ButtonLink>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm" aria-label="CHA process queue table">
              <thead>
                <tr className="text-left text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-200/90 dark:border-slate-800">
                  <th className="px-4 py-2.5">Quotation</th>
                  <th className="px-4 py-2.5">Customer</th>
                  <th className="px-4 py-2.5">Reference</th>
                  <th className="px-4 py-2.5">Location</th>
                  <th className="px-4 py-2.5">Commodity</th>
                  <th className="px-4 py-2.5">Waiting</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5 text-right">Open</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {items.map((item) => (
                  <tr key={item.id}>
                    <td className="px-4 py-2.5">
                      <div className="flex flex-col">
                        <span className="font-semibold text-slate-800 dark:text-slate-100">{item.quoteNumber}</span>
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          {formatQueueDate(item.createdAt)}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-2.5">
                      <div className="flex flex-col">
                        <span className="text-slate-700 dark:text-slate-300">{item.customerName}</span>
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          {item.ownerName || "Owner not assigned"}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-2.5 text-slate-600 dark:text-slate-300">{item.referenceNumber}</td>
                    <td className="px-4 py-2.5 text-slate-600 dark:text-slate-300">{item.location || item.portOfLoading || "Not captured"}</td>
                    <td className="px-4 py-2.5 text-slate-600 dark:text-slate-300">{item.commodity || "Not captured"}</td>
                    <td className="px-4 py-2.5 text-slate-500 dark:text-slate-400">{formatWaiting(item.createdAt)}</td>
                    <td className="px-4 py-2.5">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400">
                        Awaiting processing
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <ButtonLink
                        href={`/cha/process/${item.id}`}
                        variant="outline"
                        size="sm"
                      >
                        Open
                      </ButtonLink>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
