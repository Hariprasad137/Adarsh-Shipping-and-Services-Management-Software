import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { KPI_PERMISSIONS, visibleEmployeeIds } from "@/modules/kpi/access";
import {
  generateAnnualSummary,
  generateEmployeeMonthlyReport,
  generateOrgMonthlyReport,
} from "@/modules/kpi/pdf/generate-report";

/**
 * KPI report downloads (spec §17–18).
 *   /api/kpi/reports?type=org&y=2026&m=8
 *   /api/kpi/reports?type=employee&employeeId=…&y=2026&m=8
 *   /api/kpi/reports?type=annual&employeeId=…&y=2026
 */
export async function GET(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.orgId) {
      return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }
    const orgId = session.user.orgId;
    const userId = session.user.id;
    const url = new URL(request.url);
    const type = url.searchParams.get("type") ?? "org";
    const year = Number(url.searchParams.get("y")) || new Date().getUTCFullYear();
    const month = Number(url.searchParams.get("m")) || new Date().getUTCMonth() + 1;
    const employeeId = url.searchParams.get("employeeId") ?? "";

    let result: { buffer: Buffer; fileName: string };

    if (type === "org") {
      if (!(await can(userId, KPI_PERMISSIONS.viewAll))) {
        return NextResponse.json({ ok: false, error: "Forbidden" }, { status: 403 });
      }
      result = await generateOrgMonthlyReport(orgId, year, month);
    } else if (type === "employee" || type === "annual") {
      const target = employeeId || userId;
      if (target !== userId) {
        const scope = await visibleEmployeeIds(userId, orgId);
        if (!scope.all && !scope.ids.includes(target)) {
          return NextResponse.json({ ok: false, error: "Forbidden" }, { status: 403 });
        }
      }
      result =
        type === "annual"
          ? await generateAnnualSummary(orgId, target, year)
          : await generateEmployeeMonthlyReport(orgId, target, year, month);
    } else {
      return NextResponse.json({ ok: false, error: "Unknown report type" }, { status: 400 });
    }

    return new NextResponse(new Uint8Array(result.buffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${result.fileName}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to generate report";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
