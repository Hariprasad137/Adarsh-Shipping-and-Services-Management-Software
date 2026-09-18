import {
  FileText,
  Route,
  Settings2,
  ShipWheel,
  Truck,
} from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { ReactNode } from "react";

function FfPageHeader({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: ReactNode;
  description?: ReactNode;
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
}: {
  index: ReactNode;
  title: ReactNode;
  description?: ReactNode;
}) {
  return (
    <header className="flex flex-col gap-1">
      <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-slate-100">
        <span aria-hidden="true" className="text-(--frappe-primary-strong)">
          {index}
        </span>
        {title}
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

const controlAreas = [
  {
    href: "/freight-forwarding/create-booking",
    title: "Booking worksheet defaults",
    description:
      "Review the booking sheet used to capture shipment, vessel, party, cargo, and attachment context.",
    icon: FileText,
  },
  {
    href: "/freight-forwarding/mbl",
    title: "MBL register controls",
    description:
      "Inspect the master bill operational register that governs line-level freight visibility.",
    icon: ShipWheel,
  },
  {
    href: "/freight-forwarding/hbl",
    title: "HBL register controls",
    description:
      "Inspect the house bill operational register used to manage customer-facing shipment records.",
    icon: Truck,
  },
  {
    href: "/freight-forwarding/settings/data",
    title: "Data",
    description:
      "Review Freight Forwarding record volume and, for administrators, delete all transactions and booking data from one guarded route.",
    icon: Settings2,
  },
];

export const metadata = {
  title: "Freight Forwarding Settings | Adarsh Shipping",
};

export default function FreightForwardingSettingsPage() {
  return (
    <div className="flex flex-col gap-6" data-workspace-surface="single">
      <FfPageHeader
        eyebrow="Freight forwarding configuration"
        title="Freight Forwarding settings"
        description="Review the operational control areas that shape booking capture, master-bill handling, and house-bill execution."
      />

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-label="Freight forwarding settings summary">
        <FfMetric
          icon={<Settings2 size={17} aria-hidden="true" />}
          label="Control areas"
          value={controlAreas.length}
          detail="Booking capture, register control, and data management"
        />
        <FfMetric
          icon={<Route size={17} aria-hidden="true" />}
          label="Operating model"
          value="Dual bill"
          detail="Separate master and house workflows stay first-class"
        />
        <FfMetric
          icon={<ShipWheel size={17} aria-hidden="true" />}
          label="Register coverage"
          value="MBL + HBL"
          detail="Both transaction views remain linked from settings"
        />
      </section>

      <FfSectionHeading
        index="01"
        title="Configuration areas"
        description="Use these linked workspaces to review the current freight-forwarding defaults and operational control surfaces."
      />

      <Card>
        <FfPanelHeader
          eyebrow="Owner surfaces"
          title="Freight settings workspace"
          description="The current freight-forwarding configuration lives inside the active booking and register surfaces below."
        />
        <div className="grid gap-4 p-5 md:grid-cols-2 xl:grid-cols-3">
          {controlAreas.map((area) => {
            const Icon = area.icon;
            return (
              <Card key={area.href} className="h-full">
                <FfPanelHeader
                  eyebrow="Linked control"
                  title={area.title}
                  description={area.description}
                  actions={
                    <ButtonLink href={area.href} variant="inverse">
                      Open
                    </ButtonLink>
                  }
                />
                <div className="px-5 pb-5">
                  <Icon aria-hidden="true" />
                </div>
              </Card>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
