import { redirect } from "next/navigation";
import type { Prisma } from "@/generated/prisma/client";
import { getSession } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { db } from "@/lib/db";
import { Users, CheckCircle2, Globe } from "lucide-react";
import {
  OperationalDataTable,
  OperationalDataTableFooter,
  OperationalDataTableWrap,
} from "@/components/data-display/operational-data-table";
import { CustomersFilterBar } from "./customers-filter-bar";
import { CustomersTable } from "./customers-table";

type CustomerSearchParams = {
  search?: string;
  status?: string;
  portal?: string;
  balance?: string;
};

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
      <p className="text-2xl font-bold text-slate-800 dark:text-slate-100">{value}</p>
      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{detail}</p>
    </div>
  );
}

export default async function ChaCustomersPage({
  searchParams,
}: {
  searchParams: Promise<CustomerSearchParams>;
}) {
  const params = await searchParams;
  const searchTerm = params.search?.trim() ?? "";
  const statusFilter = params.status ?? "";
  const portalFilter = params.portal ?? "";
  const balanceFilter = params.balance ?? "";
  const hasActiveFilters = Boolean(searchTerm || statusFilter || portalFilter || balanceFilter);

  const session = await getSession();
  if (!session?.user) redirect("/login");

  const orgId = session.user.orgId;
  if (!orgId) redirect("/setup");

  // Check permissions
  const [canReadChaCustomers, canManageChaCustomers, canManageCrmAccounts] = await Promise.all([
    can(session.user.id, "cha.customer.read"),
    can(session.user.id, "cha.customer.manage"),
    can(session.user.id, "crm.account.manage"),
  ]);

  if (!canReadChaCustomers && !canManageChaCustomers && !canManageCrmAccounts) {
    redirect("/cha");
  }

  const customerWhere: Prisma.CrmAccountWhereInput = {
    orgId,
    type: "Customer",
  };
  const andFilters: Prisma.CrmAccountWhereInput[] = [];

  if (searchTerm) {
    andFilters.push({
      OR: [
        { name: { contains: searchTerm, mode: "insensitive" } },
        { companyName: { contains: searchTerm, mode: "insensitive" } },
        { email: { contains: searchTerm, mode: "insensitive" } },
        { phone: { contains: searchTerm, mode: "insensitive" } },
      ],
    });
  }

  if (statusFilter) {
    customerWhere.status = statusFilter;
  }

  if (portalFilter === "enabled") {
    customerWhere.isPortalEnabled = true;
  } else if (portalFilter === "disabled") {
    customerWhere.isPortalEnabled = false;
  }

  if (balanceFilter === "outstanding") {
    customerWhere.openingBalanceAmount = { gt: 0 };
  } else if (balanceFilter === "clear") {
    andFilters.push({
      OR: [{ openingBalanceAmount: null }, { openingBalanceAmount: 0 }],
    });
  }

  if (andFilters.length > 0) {
    customerWhere.AND = andFilters;
  }

  // Run database queries
  const [customers, totalCount, activeCount, portalCount] = await Promise.all([
    db.crmAccount.findMany({
      where: customerWhere,
      orderBy: { updatedAt: "desc" },
      take: 200,
      select: {
        id: true,
        name: true,
        companyName: true,
        email: true,
        phone: true,
        status: true,
        customerSubType: true,
        openingBalanceAmount: true,
        isPortalEnabled: true,
        updatedAt: true,
      },
    }),
    db.crmAccount.count({ where: { orgId, type: "Customer" } }),
    db.crmAccount.count({ where: { orgId, type: "Customer", status: "ACTIVE" } }),
    db.crmAccount.count({ where: { orgId, type: "Customer", isPortalEnabled: true } }),
  ]);
  const visibleCount = customers.length;

  return (
    <div className="space-y-4">
      {/* KPI Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <MetricTile
          icon={<Users size={16} />}
          label="Total Customers"
          value={totalCount}
          detail="All registered profiles"
        />
        <MetricTile
          icon={<CheckCircle2 size={16} />}
          label="Active Customers"
          value={activeCount}
          detail="Currently trading profiles"
        />
        <MetricTile
          icon={<Globe size={16} />}
          label="Portal Access Enabled"
          value={portalCount}
          detail="Customers with portal logins"
        />
      </div>

      {/* Action/Filter Command Bar */}
      <CustomersFilterBar
        filters={{
          search: searchTerm,
          status: statusFilter,
          portal: portalFilter,
          balance: balanceFilter,
        }}
        canCreateCustomer={canManageChaCustomers || canManageCrmAccounts}
      />

      {/* Customers Data Table */}
      <OperationalDataTable>
        <OperationalDataTableWrap>
          <CustomersTable
            customers={customers}
            hasActiveFilters={hasActiveFilters}
            canManage={canManageChaCustomers || canManageCrmAccounts}
          />
        </OperationalDataTableWrap>
        <OperationalDataTableFooter
          summary={`Showing ${visibleCount === 0 ? "0" : `1-${visibleCount}`} of ${totalCount} customers`}
        />
      </OperationalDataTable>
    </div>
  );
}
