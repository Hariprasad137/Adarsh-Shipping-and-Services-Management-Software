import { redirect } from "next/navigation";
import {
  CrmConfigurationState,
  CrmPermissionState,
} from "@/modules/crm/components/workspace/crm-workspace";
import { OperationalDataTable } from "@/components/data-display/operational-data-table";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";
import {
  EnquiryRegisterToolbar,
  type EnquiryTypeFilter,
} from "@/modules/crm/components/enquiries/enquiry-register-toolbar";
import { listEnquiries } from "@/modules/crm/service";
import { EnquiriesTable } from "./enquiries-table";

interface SearchParams {
  search?: string;
  type?: EnquiryTypeFilter;
}

export default async function CrmEnquiriesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const session = await getSession();
  if (!session?.user) redirect("/login");

  const orgId = session.user.orgId;
  if (!orgId) {
    return <CrmConfigurationState description="Missing organisation context." />;
  }

  try {
    await requirePermission(session.user.id, "crm.lead.read");
  } catch {
    return <CrmPermissionState description="You do not have permission to view CRM enquiries." />;
  }

  const awaitedParams = await searchParams;
  const search = awaitedParams.search || "";
  const type = awaitedParams.type || "all";

  const [allEnquiriesCount, perishableCount, futureFollowCount, enquiries] =
    await Promise.all([
      db.crmLead.count({
        where: {
          orgId,
          isConverted: false,
          status: { in: ["INTERESTED", "FOLLOW_UP"] },
        },
      }),
      db.crmLead.count({
        where: {
          orgId,
          isConverted: false,
          status: { in: ["INTERESTED", "FOLLOW_UP"] },
          isPerishable: true,
        },
      }),
      db.crmLead.count({
        where: {
          orgId,
          isConverted: false,
          status: { in: ["INTERESTED", "FOLLOW_UP"] },
          isFutureFollowUp: true,
        },
      }),
      listEnquiries(orgId, { search, type }),
    ]);

  const totalForCurrentType =
    type === "perishable"
      ? perishableCount
      : type === "future_follow"
        ? futureFollowCount
        : allEnquiriesCount;

  return (
    <OperationalDataTable>
      <EnquiryRegisterToolbar
        displayedCount={enquiries.length}
        search={search}
        totalCount={totalForCurrentType}
        type={type}
        typeCounts={{
          all: allEnquiriesCount,
          perishable: perishableCount,
          future_follow: futureFollowCount,
        }}
      />

      <EnquiriesTable enquiries={enquiries} type={type} />
    </OperationalDataTable>
  );
}
