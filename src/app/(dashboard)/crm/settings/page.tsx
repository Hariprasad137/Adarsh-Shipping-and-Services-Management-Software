import {
  Boxes,
  CircleDollarSign,
  FileText,
  Gauge,
  Hash,
  ListPlus,
  Settings2,
  Sparkles,
  Truck,
  Users,
} from "lucide-react";
import Link from "next/link";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";

const controlAreas = [
  {
    href: "/crm/masters",
    title: "Master data",
    description:
      "Maintain shared commercial masters that feed core CRM registers and quote preparation flows.",
    icon: Settings2,
  },
  {
    href: "/crm/lead-sources",
    title: "Lead sources",
    description:
      "Control inbound source configuration, ingestion health, and the intake routes that feed qualification work.",
    icon: Sparkles,
  },
  {
    href: "/crm/price-books",
    title: "Price books",
    description:
      "Maintain reusable tariffs, negotiated schedules, and commercial pricing foundations.",
    icon: CircleDollarSign,
  },
  {
    href: "/crm/products",
    title: "Products and services",
    description:
      "Review the commercial catalogue used by opportunities, quotes, invoices, and service workflows.",
    icon: Boxes,
  },
  {
    href: "/crm/vendors",
    title: "Vendors and partners",
    description:
      "Maintain supplier, carrier, and operating partner records tied to commercial and delivery workflows.",
    icon: Truck,
  },
  {
    href: "/crm/solutions",
    title: "Solutions and knowledge",
    description:
      "Keep reusable sales and service guidance aligned with the commercial operating model.",
    icon: FileText,
  },
  {
    href: "/crm/settings/customer-fields",
    title: "Enquiry customer fields",
    description:
      "Add or remove the dynamic fields collected on step 1 of the enquiry workflow — no code change needed.",
    icon: ListPlus,
  },
  {
    href: "/crm/settings/enquiry-numbering",
    title: "Enquiry numbering",
    description:
      "Set the prefix, serial digit count, and reset schedule for enquiry/department reference numbers.",
    icon: Hash,
  },
];

function MetricTile({
  icon,
  label,
  value,
  detail,
}: {
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
  detail: string;
}) {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-4">
      <div className="flex items-center gap-2 mb-1 text-(--frappe-primary-strong)">
        {icon}
        <span className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">
          {label}
        </span>
      </div>
      <p className="text-xl font-bold text-slate-800 dark:text-slate-100">{value}</p>
      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{detail}</p>
    </div>
  );
}

export default async function CrmSettingsPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <MetricTile
          icon={<Settings2 size={16} aria-hidden="true" />}
          label="Control areas"
          value={controlAreas.length}
          detail="Sources, catalogue, pricing, partners, and knowledge"
        />
        <MetricTile
          icon={<Gauge size={16} aria-hidden="true" />}
          label="Workspace model"
          value="Operational"
          detail="Settings route links to the active owner surfaces"
        />
        <MetricTile
          icon={<Users size={16} aria-hidden="true" />}
          label="Relationship data"
          value="Shared"
          detail="Masters and sources influence every downstream register"
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {controlAreas.map((area) => {
          const Icon = area.icon;
          return (
            <div
              key={area.href}
              className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-5 flex flex-col h-full"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="w-9 h-9 rounded-lg bg-(--frappe-primary-soft) text-(--frappe-primary-strong) flex items-center justify-center shrink-0">
                  <Icon size={18} aria-hidden="true" />
                </div>
                <Link
                  href={area.href}
                  className="text-xs font-semibold text-(--frappe-primary) hover:underline shrink-0"
                >
                  Open →
                </Link>
              </div>
              <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100 mt-3">
                {area.title}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex-1">
                {area.description}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
