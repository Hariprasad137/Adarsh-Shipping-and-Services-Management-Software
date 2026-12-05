import { getSession } from "@/lib/auth";
import { getPreviewAccountingData, getPreviewClockStrip } from "@/modules/preview-erp/service";
import { PreviewPageHeader } from "../_components/preview-page-header";
import { PulsePanel, PulsePill, PulseStatCard } from "@/components/cadra/primitives";
import { BookText } from "lucide-react";

function formatMoney(value: number) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(value);
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
}

const INVOICE_TONE: Record<string, "neutral" | "good" | "warn" | "bad"> = {
  PAID: "good",
  UNPAID: "neutral",
  PARTLY_PAID: "warn",
  OVERDUE: "bad",
  DRAFT: "neutral",
  CANCELLED: "neutral",
};

export default async function PreviewAccountingPage() {
  const session = await getSession();
  const orgId = session!.user.orgId!;
  const [data, clock] = await Promise.all([getPreviewAccountingData(orgId), getPreviewClockStrip(orgId)]);

  return (
    <div className="pulse-stagger space-y-6">
      <PreviewPageHeader
        crumbs={[{ label: "Adarsh Shipping", href: "/preview/dashboard" }, { label: "Accounting" }]}
        title="General ledger"
        clock={clock}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <PulseStatCard variant="dark" label="Cash — operating" value={formatMoney(data.cashOperating)} />
        <PulseStatCard variant="tint" label="Accounts receivable" value={formatMoney(data.accountsReceivable)} />
        <PulseStatCard label="Accounts payable" value={formatMoney(data.accountsPayable)} />
        <PulseStatCard label="Entries this month" value={data.entriesThisMonth} caption="Payment entries posted" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <PulsePanel icon={<BookText size={16} />} title="Recent payments" bodyClassName="p-0">
          {data.recentPayments.length === 0 ? (
            <p className="p-5 text-sm text-(--pulse-ink-faint)">No posted payments yet.</p>
          ) : (
            <div>
              {data.recentPayments.map((p) => (
                <div key={p.id} className="pulse-row flex items-center gap-3 px-5 py-3 border-b border-(--pulse-border) last:border-b-0">
                  <PulsePill tone={p.type === "RECEIVE" ? "good" : "bad"}>{p.type === "RECEIVE" ? "In" : "Out"}</PulsePill>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold truncate">{p.reference ?? p.partyType}</p>
                    <p className="text-xs text-(--pulse-ink-faint)">{formatDate(p.date)}</p>
                  </div>
                  <span className="font-mono text-sm font-semibold">{formatMoney(p.amount)}</span>
                </div>
              ))}
            </div>
          )}
        </PulsePanel>

        <PulsePanel icon={<BookText size={16} />} title="Recent sales invoices" bodyClassName="p-0">
          {data.recentInvoices.length === 0 ? (
            <p className="p-5 text-sm text-(--pulse-ink-faint)">No invoices raised yet.</p>
          ) : (
            <div>
              {data.recentInvoices.map((inv) => (
                <div key={inv.id} className="pulse-row flex items-center gap-3 px-5 py-3 border-b border-(--pulse-border) last:border-b-0">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold truncate">{inv.number} · {inv.customerName}</p>
                    <p className="text-xs text-(--pulse-ink-faint)">{formatDate(inv.date)}</p>
                  </div>
                  <PulsePill tone={INVOICE_TONE[inv.status] ?? "neutral"}>{inv.status}</PulsePill>
                  <span className="font-mono text-sm font-semibold">{formatMoney(inv.amount)}</span>
                </div>
              ))}
            </div>
          )}
        </PulsePanel>
      </div>
    </div>
  );
}
