import "server-only";

import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { can } from "@/lib/rbac";
import { db } from "@/lib/db";
import { getNow } from "@/lib/clock";
import { toAttendanceDate } from "@/lib/attendance-date";

// Preview pages show org-wide finance and employee data: org admins only.
// Checked here, not only in the layout, because pages render alongside layouts.
async function assertPreviewAccess(orgId: string) {
  const session = await getSession();
  if (!session?.user) redirect("/login");
  if (session.user.orgId !== orgId || !(await can(session.user.id, "admin.org.manage"))) {
    redirect("/dashboard");
  }
}

function startOfDay(date: Date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function monthsAgo(date: Date, months: number) {
  const d = new Date(date);
  d.setMonth(d.getMonth() - months);
  d.setDate(1);
  d.setHours(0, 0, 0, 0);
  return d;
}

function daysAgo(date: Date, days: number) {
  const d = new Date(date);
  d.setDate(d.getDate() - days);
  d.setHours(0, 0, 0, 0);
  return d;
}

function num(value: unknown) {
  return Number(value ?? 0);
}

export async function getPreviewOrgName(orgId: string) {
  await assertPreviewAccess(orgId);
  const org = await db.organisation.findUnique({ where: { id: orgId }, select: { name: true } });
  return org?.name ?? "Adarsh Shipping";
}

export async function getPreviewClockStrip(orgId: string) {
  await assertPreviewAccess(orgId);
  const now = await getNow();
  const today = toAttendanceDate(now);
  const [totalActive, punches] = await Promise.all([
    db.user.count({ where: { orgId, active: true } }),
    db.attendancePunch.findMany({
      where: { date: today, user: { orgId } },
      select: { inAt: true, outAt: true, lateMinutes: true },
    }),
  ]);
  const onTheFloor = punches.filter((p) => p.inAt && !p.outAt).length;
  const late = punches.filter((p) => p.lateMinutes > 0).length;
  const onTrack = Math.max(0, onTheFloor - late);
  return {
    now: now.toISOString(),
    totalActive,
    onTheFloor,
    onTrack,
    late,
  };
}

async function getRevenueSeries(orgId: string, months: number) {
  const now = await getNow();
  const since = monthsAgo(now, months - 1);
  const invoices = await db.salesInvoice.findMany({
    where: { orgId, postingDate: { gte: since }, status: { not: "CANCELLED" } },
    select: { postingDate: true, grandTotal: true },
  });
  const buckets = new Map<string, number>();
  for (let i = 0; i < months; i += 1) {
    const d = monthsAgo(now, months - 1 - i);
    buckets.set(`${d.getFullYear()}-${d.getMonth()}`, 0);
  }
  for (const inv of invoices) {
    const key = `${inv.postingDate.getFullYear()}-${inv.postingDate.getMonth()}`;
    if (buckets.has(key)) buckets.set(key, (buckets.get(key) ?? 0) + num(inv.grandTotal));
  }
  return [...buckets.entries()].map(([key, total]) => {
    const [year, month] = key.split("-").map(Number);
    return { label: new Date(year, month, 1).toLocaleDateString("en-IN", { month: "short" }), total };
  });
}

async function getCostSeries(orgId: string, months: number) {
  const now = await getNow();
  const since = monthsAgo(now, months - 1);
  const bills = await db.purchaseInvoice.findMany({
    where: { orgId, postingDate: { gte: since }, status: { not: "CANCELLED" } },
    select: { postingDate: true, grandTotal: true },
  }).catch(() => [] as { postingDate: Date; grandTotal: unknown }[]);
  const buckets = new Map<string, number>();
  for (let i = 0; i < months; i += 1) {
    const d = monthsAgo(now, months - 1 - i);
    buckets.set(`${d.getFullYear()}-${d.getMonth()}`, 0);
  }
  for (const bill of bills) {
    const key = `${bill.postingDate.getFullYear()}-${bill.postingDate.getMonth()}`;
    if (buckets.has(key)) buckets.set(key, (buckets.get(key) ?? 0) + num(bill.grandTotal));
  }
  return [...buckets.values()];
}

async function getCashDailySeries(orgId: string, days: number) {
  const now = await getNow();
  const since = daysAgo(now, days - 1);
  const entries = await db.paymentEntry.findMany({
    where: { orgId, status: "SUBMITTED", postingDate: { gte: since } },
    select: { postingDate: true, paymentType: true, amount: true },
  });
  const buckets = new Map<string, { in: number; out: number }>();
  for (let i = 0; i < days; i += 1) {
    const d = daysAgo(now, days - 1 - i);
    buckets.set(d.toISOString().slice(0, 10), { in: 0, out: 0 });
  }
  for (const entry of entries) {
    const key = entry.postingDate.toISOString().slice(0, 10);
    const bucket = buckets.get(key);
    if (!bucket) continue;
    if (entry.paymentType === "RECEIVE") bucket.in += num(entry.amount);
    else bucket.out += num(entry.amount);
  }
  return [...buckets.entries()].map(([date, v]) => ({ date, ...v }));
}

async function getTodayTimelineEvents(orgId: string) {
  const now = await getNow();
  const today = startOfDay(now);
  const notifications = await db.notification.findMany({
    where: { orgId, createdAt: { gte: today } },
    orderBy: { createdAt: "asc" },
    take: 10,
    select: { id: true, title: true, createdAt: true, kind: true },
  });
  return notifications.map((n) => ({
    id: n.id,
    label: n.title,
    time: n.createdAt.toISOString(),
    kind: n.kind,
  }));
}

export async function getPreviewDashboardData(orgId: string, userName: string) {
  await assertPreviewAccess(orgId);
  const now = await getNow();
  const monthStart = monthsAgo(now, 0);
  const since14 = daysAgo(now, 14);

  const [
    revenueThisMonthAgg,
    cashInAgg,
    cashOutAgg,
    jobsFiled14d,
    jobsOpenAgg,
    jobsOpen,
    filedJobsForOnTime,
    floorJobs,
    attentionCounts,
    inTransitJobs,
    revenueSeries,
    costSeries,
    cashDaily,
    timelineEvents,
    pipelineRows,
    clock,
  ] = await Promise.all([
    db.salesInvoice.aggregate({
      where: { orgId, postingDate: { gte: monthStart }, status: { not: "CANCELLED" } },
      _sum: { grandTotal: true },
    }),
    db.paymentEntry.aggregate({
      where: { orgId, paymentType: "RECEIVE", status: "SUBMITTED", postingDate: { gte: since14 } },
      _sum: { amount: true },
    }),
    db.paymentEntry.aggregate({
      where: { orgId, paymentType: "PAY", status: "SUBMITTED", postingDate: { gte: since14 } },
      _sum: { amount: true },
    }),
    db.chaJob.count({ where: { orgId, stage: "FILED", updatedAt: { gte: since14 }, deletedAt: null } }),
    db.salesInvoice.aggregate({
      where: { orgId, status: { in: ["UNPAID", "PARTLY_PAID", "OVERDUE"] } },
      _sum: { outstandingAmount: true },
    }),
    db.salesInvoice.count({ where: { orgId, status: { in: ["UNPAID", "PARTLY_PAID", "OVERDUE"] } } }),
    db.chaJob.findMany({
      where: { orgId, stage: "FILED", deletedAt: null, estimatedClosureDate: { not: null } },
      select: { estimatedClosureDate: true, updatedAt: true },
      take: 200,
    }),
    db.chaJob.findMany({
      where: { orgId, deletedAt: null, status: "ACTIVE", stage: { in: ["CHECKLIST_PREPARATION", "CHECKLIST_APPROVAL", "FILING"] } },
      orderBy: { updatedAt: "desc" },
      take: 5,
      select: {
        id: true,
        jobNumber: true,
        title: true,
        stage: true,
        priority: true,
        primaryOwner: { select: { name: true } },
        jobType: { select: { name: true } },
      },
    }),
    db.accountingDocument.count({ where: { orgId, status: "PENDING_APPROVAL" } }).catch(() => 0),
    db.chaJob.findMany({
      where: { orgId, deletedAt: null, stage: "FILING", status: "ACTIVE" },
      orderBy: { updatedAt: "desc" },
      take: 5,
      select: {
        id: true,
        jobNumber: true,
        stage: true,
        updatedAt: true,
        customer: { select: { name: true } },
      },
    }),
    getRevenueSeries(orgId, 12),
    getCostSeries(orgId, 12),
    getCashDailySeries(orgId, 14),
    getTodayTimelineEvents(orgId),
    db.crmServiceEnquiry.groupBy({ by: ["status"], where: { orgId }, _count: { _all: true } }),
    getPreviewClockStrip(orgId),
  ]);

  const revenueThisMonth = num(revenueThisMonthAgg._sum.grandTotal);
  const cashIn = num(cashInAgg._sum.amount);
  const cashOut = num(cashOutAgg._sum.amount);
  const openOrderBook = num(jobsOpenAgg._sum.outstandingAmount);
  const onTimeLate = filedJobsForOnTime.filter((j) => j.estimatedClosureDate && j.updatedAt > j.estimatedClosureDate).length;
  const onTimePercent = filedJobsForOnTime.length > 0
    ? Math.round(((filedJobsForOnTime.length - onTimeLate) / filedJobsForOnTime.length) * 100)
    : 100;

  const stageBuckets: Record<string, { label: string; count: number }> = {
    lead: { label: "Lead", count: 0 },
    pricing: { label: "Pricing", count: 0 },
    quote: { label: "Quoted", count: 0 },
    won: { label: "Won / job created", count: 0 },
  };
  for (const row of pipelineRows) {
    const count = row._count._all;
    if (["NEW", "ASSIGNMENT_PENDING", "ASSIGNED"].includes(row.status)) stageBuckets.lead.count += count;
    else if (["PRICING_IN_PROGRESS", "RATES_REQUESTED", "RATES_RECEIVED", "PRICING_COMPLETED"].includes(row.status)) stageBuckets.pricing.count += count;
    else if (["QUOTE_DRAFT", "QUOTED"].includes(row.status)) stageBuckets.quote.count += count;
    else if (["CUSTOMER_ACCEPTED", "JOB_READY", "JOB_CREATED"].includes(row.status)) stageBuckets.won.count += count;
  }
  const pipelineTotal = Object.values(stageBuckets).reduce((sum, b) => sum + b.count, 0) || 1;

  return {
    userName,
    now: now.toISOString(),
    clock,
    cash: { in: cashIn, out: cashOut, net: cashIn - cashOut },
    cashDaily,
    timelineEvents,
    kpis: {
      revenueThisMonth,
      jobsFiled14d,
      openOrderBook,
      jobsOpen,
      onTimePercent,
    },
    revenueSeries,
    costSeries,
    sparkline: revenueSeries.map((m) => m.total).slice(-8),
    pipeline: Object.values(stageBuckets).map((b) => ({ ...b, percent: Math.round((b.count / pipelineTotal) * 100) })),
    floorJobs: floorJobs.map((j) => ({
      id: j.id,
      jobNumber: j.jobNumber,
      title: j.title,
      stage: j.stage,
      priority: j.priority,
      ownerName: j.primaryOwner.name,
      jobTypeName: j.jobType.name,
    })),
    pendingApprovals: attentionCounts,
    inTransit: inTransitJobs.map((j) => ({
      id: j.id,
      jobNumber: j.jobNumber,
      customerName: j.customer.name,
      stage: j.stage,
      updatedAt: j.updatedAt.toISOString(),
    })),
  };
}

export async function getPreviewSalesData(orgId: string) {
  await assertPreviewAccess(orgId);
  const [rows, recentEnquiries] = await Promise.all([
    db.crmServiceEnquiry.groupBy({ by: ["status"], where: { orgId }, _count: { _all: true } }),
    db.crmServiceEnquiry.findMany({
      where: { orgId },
      orderBy: { updatedAt: "desc" },
      take: 24,
      select: {
        id: true,
        enquiryRef: true,
        status: true,
        serviceType: true,
        updatedAt: true,
        lead: { select: { company: true, firstName: true, lastName: true } },
        assignedTo: { select: { name: true } },
      },
    }),
  ]);

  const columns: { key: string; label: string; statuses: string[] }[] = [
    { key: "lead", label: "New lead", statuses: ["NEW", "ASSIGNMENT_PENDING", "ASSIGNED"] },
    { key: "pricing", label: "Pricing", statuses: ["PRICING_IN_PROGRESS", "RATES_REQUESTED", "RATES_RECEIVED", "PRICING_COMPLETED"] },
    { key: "quote", label: "Quoted", statuses: ["QUOTE_DRAFT", "QUOTED"] },
    { key: "won", label: "Won / job", statuses: ["CUSTOMER_ACCEPTED", "JOB_READY", "JOB_CREATED"] },
    { key: "lost", label: "Lost / cancelled", statuses: ["LOST", "CANCELLED", "CUSTOMER_REJECTED"] },
  ];

  const countByStatus = new Map<string, number>(rows.map((r) => [r.status, r._count._all]));

  return {
    columns: columns.map((col) => ({
      ...col,
      count: col.statuses.reduce((sum, s) => sum + (countByStatus.get(s) ?? 0), 0),
      cards: recentEnquiries
        .filter((e) => (col.statuses as string[]).includes(e.status))
        .slice(0, 6)
        .map((e) => ({
          id: e.id,
          ref: e.enquiryRef ?? e.id.slice(0, 8).toUpperCase(),
          customerName: e.lead?.company || [e.lead?.firstName, e.lead?.lastName].filter(Boolean).join(" ") || "Unassigned lead",
          serviceType: e.serviceType,
          assignee: e.assignedTo?.name ?? null,
          updatedAt: e.updatedAt.toISOString(),
        })),
    })),
    totals: {
      open: rows.filter((r) => !["LOST", "CANCELLED", "JOB_CREATED"].includes(r.status)).reduce((s, r) => s + r._count._all, 0),
      won: countByStatus.get("JOB_CREATED") ?? 0,
      lost: (countByStatus.get("LOST") ?? 0) + (countByStatus.get("CANCELLED") ?? 0),
    },
  };
}

export async function getPreviewOperationsData(orgId: string) {
  await assertPreviewAccess(orgId);
  const since14 = daysAgo(await getNow(), 14);
  const jobs = await db.chaJob.findMany({
    where: { orgId, deletedAt: null, status: "ACTIVE" },
    orderBy: { updatedAt: "desc" },
    take: 30,
    select: {
      id: true,
      jobNumber: true,
      title: true,
      stage: true,
      priority: true,
      estimatedClosureDate: true,
      updatedAt: true,
      primaryOwner: { select: { name: true } },
      jobType: { select: { name: true } },
      customer: { select: { name: true } },
    },
  });

  const stageOrder = ["DOCUMENT_COLLECTION", "CHECKLIST_PREPARATION", "CHECKLIST_APPROVAL", "FILING", "FILED"];
  const stageLabel: Record<string, string> = {
    DOCUMENT_COLLECTION: "Document collection",
    CHECKLIST_PREPARATION: "Checklist prep",
    CHECKLIST_APPROVAL: "Checklist approval",
    FILING: "Filing",
    FILED: "Filed",
  };
  const columns = stageOrder.map((stage) => ({
    key: stage,
    label: stageLabel[stage],
    jobs: jobs
      .filter((j) => j.stage === stage)
      .map((j) => ({
        id: j.id,
        jobNumber: j.jobNumber,
        title: j.title,
        priority: j.priority,
        ownerName: j.primaryOwner.name,
        jobTypeName: j.jobType.name,
        customerName: j.customer.name,
        updatedAt: j.updatedAt.toISOString(),
      })),
  }));

  const completedLast14 = await db.chaJob.count({ where: { orgId, stage: "FILED", updatedAt: { gte: since14 } } });

  return {
    columns,
    totalActive: jobs.length,
    completedLast14,
  };
}

export async function getPreviewStockData(orgId: string) {
  await assertPreviewAccess(orgId);
  const items = await (db as unknown as { accountingItemMaster: { findMany: (args: unknown) => Promise<any[]> } }).accountingItemMaster.findMany({
    where: { orgId, status: "Active" },
    orderBy: { name: "asc" },
    take: 60,
  });

  const mapped = items.map((row) => ({
    id: row.id as string,
    name: row.name as string,
    sku: (row.sku as string | null) ?? "—",
    type: row.itemType as string,
    rate: num(row.salesRate),
    onHand: num(row.openingStock),
    reorderPoint: num(row.reorderPoint),
    inventoryTracking: Boolean(row.inventoryTracking),
  }));

  const tracked = mapped.filter((i) => i.inventoryTracking);
  const lowStock = tracked.filter((i) => i.onHand <= i.reorderPoint).sort((a, b) => a.onHand - b.onHand);
  const totalValue = tracked.reduce((sum, i) => sum + i.onHand * i.rate, 0);

  const byType = new Map<string, number>();
  for (const item of tracked) byType.set(item.type, (byType.get(item.type) ?? 0) + item.onHand * item.rate);

  return {
    items: mapped,
    tracked,
    lowStock,
    totalUnits: tracked.reduce((sum, i) => sum + i.onHand, 0),
    totalValue,
    byType: [...byType.entries()].map(([type, value]) => ({ type, value })),
  };
}

export async function getPreviewAccountingData(orgId: string) {
  await assertPreviewAccess(orgId);
  const now = await getNow();
  const monthStart = monthsAgo(now, 0);

  const [cashAgg, receivableAgg, payableAgg, entriesThisMonth, recentPayments, recentInvoices] = await Promise.all([
    db.paymentEntry.aggregate({ where: { orgId, status: "SUBMITTED" }, _sum: { amount: true } }),
    db.salesInvoice.aggregate({
      where: { orgId, status: { in: ["UNPAID", "PARTLY_PAID", "OVERDUE"] } },
      _sum: { outstandingAmount: true },
    }),
    db.purchaseInvoice.aggregate({
      where: { orgId, status: { in: ["UNPAID", "PARTLY_PAID", "OVERDUE"] } },
      _sum: { outstandingAmount: true },
    }).catch(() => ({ _sum: { outstandingAmount: 0 } })),
    db.paymentEntry.count({ where: { orgId, postingDate: { gte: monthStart } } }),
    db.paymentEntry.findMany({
      where: { orgId, status: "SUBMITTED" },
      orderBy: { postingDate: "desc" },
      take: 10,
      select: { id: true, paymentType: true, amount: true, postingDate: true, referenceNo: true, partyType: true },
    }),
    db.salesInvoice.findMany({
      where: { orgId },
      orderBy: { postingDate: "desc" },
      take: 10,
      select: { id: true, invoiceNumber: true, grandTotal: true, status: true, postingDate: true, customer: { select: { name: true } } },
    }),
  ]);

  return {
    cashOperating: num(cashAgg._sum.amount),
    accountsReceivable: num(receivableAgg._sum.outstandingAmount),
    accountsPayable: num(payableAgg._sum.outstandingAmount),
    entriesThisMonth,
    recentPayments: recentPayments.map((p) => ({
      id: p.id,
      type: p.paymentType,
      amount: num(p.amount),
      date: p.postingDate.toISOString(),
      reference: p.referenceNo,
      partyType: p.partyType,
    })),
    recentInvoices: recentInvoices.map((inv) => ({
      id: inv.id,
      number: inv.invoiceNumber,
      amount: num(inv.grandTotal),
      status: inv.status,
      date: inv.postingDate.toISOString(),
      customerName: inv.customer.name,
    })),
  };
}

export async function getPreviewHrData(orgId: string) {
  await assertPreviewAccess(orgId);
  const now = await getNow();
  const today = toAttendanceDate(now);

  const [employees, punches] = await Promise.all([
    db.user.findMany({
      where: { orgId, active: true },
      orderBy: { name: "asc" },
      take: 40,
      select: {
        id: true,
        name: true,
        designation: true,
        employmentType: true,
        department: { select: { name: true } },
        branch: { select: { name: true } },
      },
    }),
    db.attendancePunch.findMany({
      where: { date: today, user: { orgId } },
      select: { userId: true, inAt: true, outAt: true, status: true },
    }),
  ]);

  const punchByUser = new Map(punches.map((p) => [p.userId, p]));
  const inBuilding = punches.filter((p) => p.inAt && !p.outAt).length;

  return {
    totalEmployees: employees.length,
    inBuilding,
    employees: employees.map((e) => {
      const punch = punchByUser.get(e.id);
      const status = !punch ? "YET_TO_CHECK_IN" : punch.outAt ? "CHECKED_OUT" : punch.inAt ? "CHECKED_IN" : "YET_TO_CHECK_IN";
      return {
        id: e.id,
        name: e.name,
        designation: e.designation ?? "Not assigned",
        department: e.department?.name ?? "Unassigned",
        branch: e.branch?.name ?? "Unassigned",
        employmentType: e.employmentType ?? "Full-time",
        status,
      };
    }),
  };
}

export async function getPreviewReportingData(orgId: string) {
  await assertPreviewAccess(orgId);
  const [revenueSeries, topCustomersRaw] = await Promise.all([
    getRevenueSeries(orgId, 12),
    db.salesInvoice.groupBy({
      by: ["customerId"],
      where: { orgId, status: { not: "CANCELLED" } },
      _sum: { grandTotal: true },
      _count: { _all: true },
      orderBy: { _sum: { grandTotal: "desc" } },
      take: 10,
    }),
  ]);

  const customerIds = topCustomersRaw.map((r) => r.customerId);
  const customers = customerIds.length
    ? await db.crmAccount.findMany({ where: { id: { in: customerIds } }, select: { id: true, name: true } })
    : [];
  const nameById = new Map(customers.map((c) => [c.id, c.name]));
  const maxRevenue = Math.max(...topCustomersRaw.map((r) => num(r._sum.grandTotal)), 1);

  return {
    revenueSeries,
    revenueYtd: revenueSeries.reduce((sum, m) => sum + m.total, 0),
    topCustomers: topCustomersRaw.map((r) => ({
      id: r.customerId,
      name: nameById.get(r.customerId) ?? "Unknown customer",
      orders: r._count._all,
      revenue: num(r._sum.grandTotal),
      share: Math.round((num(r._sum.grandTotal) / maxRevenue) * 100),
    })),
  };
}
