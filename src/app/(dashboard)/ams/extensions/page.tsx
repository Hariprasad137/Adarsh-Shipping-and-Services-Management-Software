import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { loadCaps } from "@/lib/rbac";
import { redirect } from "next/navigation";
import { ExtensionsClient } from "./extensions-client";
import type {
  ActiveExtensionAppraisal,
  ExtensionRequestRow,
} from "./extensions-client";
import { Calendar } from "lucide-react";
import {
  PerformanceSection,
  PerformanceSectionHeader,
} from "@/modules/performance/components/performance-workspace";

export const metadata = {
  title: "Deadline Extensions | AMS | Adarsh Shipping",
};

export default async function ExtensionsPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const orgId = session.user.orgId;
  if (!orgId) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-10 flex flex-col items-center text-center gap-1">
        <Calendar size={22} className="text-rose-500 mb-1" aria-hidden="true" />
        <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
          Configuration error
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm">
          Organisation configuration is missing.
        </p>
      </div>
    );
  }

  const caps = await loadCaps(session.user.id);
  const isAdmin = Boolean(
    caps["ams.cycle.manage"] ||
    caps["ams.appraisal.assign_reviewers"] ||
    caps["ams.appraisal.management_review"],
  );

  // Fetch extension requests
  const requests = await db.appraisalExtensionRequest.findMany({
    where: isAdmin
      ? { appraisal: { cycle: { orgId } } }
      : { requesterId: session.user.id },
    orderBy: { createdAt: "desc" },
    include: {
      requester: {
        select: {
          name: true,
          designation: true,
        },
      },
      decidedBy: {
        select: {
          name: true,
        },
      },
      appraisal: {
        include: {
          cycle: {
            select: {
              name: true,
            },
          },
          employee: {
            select: {
              name: true,
            },
          },
        },
      },
    },
  });

  // Fetch active appraisals for the user to request extensions on (if not admin)
  const activeAppraisals = !isAdmin
    ? await db.appraisal.findMany({
        where: {
          OR: [
            { employeeId: session.user.id },
            { reviewers: { some: { userId: session.user.id } } },
          ],
          stage: {
            notIn: ["CLOSED"],
          },
        },
        include: {
          cycle: {
            select: {
              name: true,
            },
          },
          employee: {
            select: {
              name: true,
            },
          },
        },
      })
    : [];

  return (
    <PerformanceSection>
      <PerformanceSectionHeader
        eyebrow="Appraisal operations"
        title="Deadline extensions"
        description={
          isAdmin
            ? "Manage extension request submissions and extend self-assessments or reviewer deadlines."
            : "Request more time to complete your self-assessments or reviewer ratings."
        }
      />
      <div className="px-5 pb-5">
        <ExtensionsClient
          initialRequests={requests as ExtensionRequestRow[]}
          activeAppraisals={activeAppraisals as ActiveExtensionAppraisal[]}
          isAdmin={isAdmin}
        />
      </div>
    </PerformanceSection>
  );
}
