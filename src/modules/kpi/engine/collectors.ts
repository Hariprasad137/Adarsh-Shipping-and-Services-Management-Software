/**
 * KPI collectors — one adapter per source module. Each reads existing Monolith
 * data for an org + period and returns one aggregate fact per (employee, KPI).
 *
 * Phase 3 ships attendance / leave / work-report / task. Adding a module later
 * is a new entry in {@link COLLECTORS}; the engine needs no other change.
 */

import { db } from "@/lib/db";
import { getActiveKpiPolicy, isLeaveTypeExempt } from "../policy";
import type {
  CollectedFact,
  CollectorContext,
  CollectorDefinition,
  KpiCollector,
} from "../types";

function businessDaysBetween(from: Date, to: Date): number {
  let count = 0;
  const d = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate()));
  const end = new Date(Date.UTC(to.getUTCFullYear(), to.getUTCMonth(), to.getUTCDate()));
  while (d <= end) {
    const day = d.getUTCDay();
    if (day !== 0 && day !== 6) count += 1;
    d.setUTCDate(d.getUTCDate() + 1);
  }
  return count;
}

function aggregateFact(
  def: CollectorDefinition,
  employeeId: string,
  metricValue: number,
  sourceRef: unknown,
  meta?: Record<string, unknown>,
): CollectedFact {
  return {
    employeeId,
    kpiDefinitionId: def.id,
    metricValue,
    unit: def.unit,
    sourceModule: def.sourceModule,
    sourceRef,
    dedupeKey: `${def.code}:${employeeId}:agg`,
    meta,
  };
}

// ─── attendance ──────────────────────────────────────────────────────────────
const attendanceCollector: KpiCollector = {
  module: "attendance",
  supports: (d) =>
    d.sourceModule === "attendance" &&
    ["present-days-ratio", "late-early-count", "unapproved-absence-days"].includes(
      d.sourceActivity ?? "",
    ),
  async collect(ctx: CollectorContext) {
    const defs = ctx.definitions.filter(this.supports);
    if (!defs.length) return [];
    const ids = ctx.employees.map((e) => e.id);
    const punches = await db.attendancePunch.findMany({
      where: { userId: { in: ids }, date: { gte: ctx.periodStart, lte: ctx.periodEnd } },
      select: {
        userId: true,
        date: true,
        status: true,
        lateMinutes: true,
        earlyLeavingMinutes: true,
      },
    });
    const byUser = new Map<string, typeof punches>();
    for (const p of punches) {
      const arr = byUser.get(p.userId) ?? [];
      arr.push(p);
      byUser.set(p.userId, arr);
    }

    const facts: CollectedFact[] = [];
    for (const emp of ctx.employees) {
      const rows = byUser.get(emp.id) ?? [];
      let expected = 0;
      let present = 0;
      let absent = 0;
      let lateEarly = 0;
      for (const r of rows) {
        const s = (r.status ?? "").toUpperCase();
        if (["PRESENT", "HALF_DAY", "ABSENT", "LEAVE"].includes(s)) expected += 1;
        if (s === "PRESENT") present += 1;
        if (s === "HALF_DAY") present += 0.5;
        if (s === "ABSENT") absent += 1;
        if ((r.lateMinutes ?? 0) > 0) lateEarly += 1;
        if ((r.earlyLeavingMinutes ?? 0) > 0) lateEarly += 1;
      }
      // No attendance records at all → no signal; do not award "perfect".
      const ratio = expected > 0 ? present / expected : 0;
      for (const def of defs) {
        if (def.sourceActivity === "present-days-ratio") {
          const perfect =
            expected > 0 && absent === 0 && lateEarly === 0 && ratio >= 1 ? 1 : ratio;
          facts.push(
            aggregateFact(def, emp.id, perfect, { present, expected, absent }, {
              present,
              expected,
              absent,
              lateEarly,
            }),
          );
        } else if (def.sourceActivity === "late-early-count") {
          facts.push(aggregateFact(def, emp.id, lateEarly, { lateEarly }));
        } else if (def.sourceActivity === "unapproved-absence-days") {
          facts.push(aggregateFact(def, emp.id, absent, { absent }));
        }
      }
    }
    return facts;
  },
};

// ─── leave ───────────────────────────────────────────────────────────────────
const LEAVE_ACTS = ["non-exempt-leave-days", "leave-requests-actioned"];
const leaveCollector: KpiCollector = {
  module: "leave",
  supports: (d) => d.sourceModule === "leave" && LEAVE_ACTS.includes(d.sourceActivity ?? ""),
  async collect(ctx: CollectorContext) {
    const defs = ctx.definitions.filter(this.supports);
    if (!defs.length) return [];
    const policy = await getActiveKpiPolicy(ctx.orgId);
    const ids = ctx.employees.map((e) => e.id);

    // HR-side: how many leave requests this person actioned as approver.
    const actionedNeeded = defs.some((d) => d.sourceActivity === "leave-requests-actioned");
    const actionedByUser = new Map<string, number>();
    if (actionedNeeded) {
      const actioned = await db.leaveRequest.groupBy({
        by: ["approverId"],
        where: {
          approverId: { in: ids },
          status: { in: ["approved", "rejected"] },
          updatedAt: { gte: ctx.periodStart, lte: ctx.periodEnd },
        },
        _count: { _all: true },
      });
      for (const a of actioned) if (a.approverId) actionedByUser.set(a.approverId, a._count._all);
    }

    const requests = await db.leaveRequest.findMany({
      where: {
        userId: { in: ids },
        status: "approved",
        fromDate: { lte: ctx.periodEnd },
        toDate: { gte: ctx.periodStart },
      },
      select: {
        id: true,
        userId: true,
        fromDate: true,
        toDate: true,
        halfDay: true,
        computedDurationUnits: true,
        leaveType: { select: { name: true, code: true } },
      },
    });
    const byUser = new Map<string, number>();
    const refByUser = new Map<string, string[]>();
    for (const r of requests) {
      if (isLeaveTypeExempt(policy, r.leaveType ?? {})) continue;
      const clampFrom = r.fromDate < ctx.periodStart ? ctx.periodStart : r.fromDate;
      const clampTo = r.toDate > ctx.periodEnd ? ctx.periodEnd : r.toDate;
      let days = r.computedDurationUnits
        ? Number(r.computedDurationUnits)
        : businessDaysBetween(clampFrom, clampTo);
      if (r.halfDay) days = Math.min(days, 0.5);
      byUser.set(r.userId, (byUser.get(r.userId) ?? 0) + days);
      const refs = refByUser.get(r.userId) ?? [];
      refs.push(r.id);
      refByUser.set(r.userId, refs);
    }
    const facts: CollectedFact[] = [];
    for (const emp of ctx.employees) {
      for (const def of defs) {
        if (def.sourceActivity === "leave-requests-actioned") {
          facts.push(aggregateFact(def, emp.id, actionedByUser.get(emp.id) ?? 0, {}));
        } else {
          facts.push(
            aggregateFact(def, emp.id, byUser.get(emp.id) ?? 0, {
              leaveRequestIds: refByUser.get(emp.id) ?? [],
            }),
          );
        }
      }
    }
    return facts;
  },
};

// ─── work-report ─────────────────────────────────────────────────────────────
const workReportCollector: KpiCollector = {
  module: "work-report",
  supports: (d) =>
    d.sourceModule === "work-report" && d.sourceActivity === "missing-report-days",
  async collect(ctx: CollectorContext) {
    const defs = ctx.definitions.filter(this.supports);
    if (!defs.length) return [];
    const ids = ctx.employees.map((e) => e.id);
    const reports = await db.workReport.findMany({
      where: {
        userId: { in: ids },
        date: { gte: ctx.periodStart, lte: ctx.periodEnd },
      },
      select: { userId: true, date: true },
    });
    const daysByUser = new Map<string, Set<string>>();
    for (const r of reports) {
      const set = daysByUser.get(r.userId) ?? new Set<string>();
      set.add(r.date.toISOString().slice(0, 10));
      daysByUser.set(r.userId, set);
    }
    const expectedDays = businessDaysBetween(ctx.periodStart, ctx.periodEnd);
    const facts: CollectedFact[] = [];
    for (const emp of ctx.employees) {
      const submitted = daysByUser.get(emp.id)?.size ?? 0;
      const missing = Math.max(0, expectedDays - submitted);
      for (const def of defs) {
        facts.push(
          aggregateFact(def, emp.id, missing, { submitted, expectedDays }, {
            submitted,
            expectedDays,
          }),
        );
      }
    }
    return facts;
  },
};

// ─── task ────────────────────────────────────────────────────────────────────
const taskCollector: KpiCollector = {
  module: "task",
  supports: (d) =>
    d.sourceModule === "task" &&
    ["tasks-completed", "tasks-overdue", "tasks-assigned", "hr-tickets-closed", "admin-tasks-completed"].includes(
      d.sourceActivity ?? "",
    ),
  async collect(ctx: CollectorContext) {
    const defs = ctx.definitions.filter(this.supports);
    if (!defs.length) return [];
    const ids = ctx.employees.map((e) => e.id);
    const tasks = await db.todoTask.findMany({
      where: {
        userId: { in: ids },
        OR: [
          { completedAt: { gte: ctx.periodStart, lte: ctx.periodEnd } },
          { createdAt: { gte: ctx.periodStart, lte: ctx.periodEnd } },
        ],
      },
      select: {
        userId: true,
        status: true,
        dueDate: true,
        completedAt: true,
        createdAt: true,
      },
    });
    type Agg = { completed: number; overdue: number; assigned: number };
    const byUser = new Map<string, Agg>();
    for (const t of tasks) {
      const a = byUser.get(t.userId) ?? { completed: 0, overdue: 0, assigned: 0 };
      const createdInPeriod =
        t.createdAt >= ctx.periodStart && t.createdAt <= ctx.periodEnd;
      if (createdInPeriod) a.assigned += 1;
      if (
        t.status === "COMPLETED" &&
        t.completedAt &&
        t.completedAt >= ctx.periodStart &&
        t.completedAt <= ctx.periodEnd
      ) {
        a.completed += 1;
        if (t.dueDate && t.completedAt > t.dueDate) a.overdue += 1;
      }
      byUser.set(t.userId, a);
    }
    const facts: CollectedFact[] = [];
    for (const emp of ctx.employees) {
      const a = byUser.get(emp.id) ?? { completed: 0, overdue: 0, assigned: 0 };
      for (const def of defs) {
        const act = def.sourceActivity;
        const value =
          act === "tasks-overdue"
            ? a.overdue
            : act === "tasks-assigned"
              ? a.assigned
              : a.completed;
        facts.push(aggregateFact(def, emp.id, value, a));
      }
    }
    return facts;
  },
};

// ─── crm (sales + support) ───────────────────────────────────────────────────
const CRM_ACTS = [
  "leads-created",
  "followups-completed",
  "quotations-created",
  "conversion-ratio",
  "tickets-resolved",
  "tickets-escalated",
  "lead-response-hours",
  "engaged-work-hours",
  "ticket-response-hours",
];
const CRM_NON_CREATION_EVENTS = { notIn: ["LEAD_CREATED", "LEAD_IMPORT"] };

const crmCollector: KpiCollector = {
  module: "crm",
  supports: (d) => d.sourceModule === "crm" && CRM_ACTS.includes(d.sourceActivity ?? ""),
  async collect(ctx: CollectorContext) {
    const defs = ctx.definitions.filter(this.supports);
    if (!defs.length) return [];
    const ids = ctx.employees.map((e) => e.id);
    const inPeriod = { gte: ctx.periodStart, lte: ctx.periodEnd };
    const needsTimeTracking = defs.some(
      (d) => d.sourceActivity === "lead-response-hours" || d.sourceActivity === "engaged-work-hours",
    );
    const needsTicketResponseTime = defs.some((d) => d.sourceActivity === "ticket-response-hours");

    const [
      leadsCreated,
      leadsConverted,
      calls,
      activities,
      quotes,
      ticketsResolved,
      ticketsEsc,
      ownedLeads,
      completedCalls,
      manualLogs,
      assignedTickets,
    ] = await Promise.all([
      db.crmLead.groupBy({ by: ["ownerId"], where: { ownerId: { in: ids }, createdAt: inPeriod }, _count: { _all: true } }),
      db.crmLead.groupBy({ by: ["ownerId"], where: { ownerId: { in: ids }, isConverted: true, convertedAt: inPeriod }, _count: { _all: true } }),
      db.crmCallAttempt.groupBy({ by: ["salespersonId"], where: { salespersonId: { in: ids }, status: "COMPLETED", callStartedAt: inPeriod }, _count: { _all: true } }),
      db.crmActivity.groupBy({ by: ["ownerId"], where: { ownerId: { in: ids }, status: "COMPLETED", updatedAt: inPeriod, type: { in: ["CALL", "TASK"] } }, _count: { _all: true } }),
      db.crmInvoice.groupBy({ by: ["ownerId"], where: { ownerId: { in: ids }, type: "QUOTE", date: inPeriod }, _count: { _all: true } }),
      db.crmTicket.groupBy({ by: ["assigneeId"], where: { assigneeId: { in: ids }, status: { in: ["RESOLVED", "CLOSED"] }, updatedAt: inPeriod }, _count: { _all: true } }),
      db.crmTicket.groupBy({ by: ["assigneeId"], where: { assigneeId: { in: ids }, priority: "URGENT", status: { in: ["OPEN", "IN_PROGRESS"] }, updatedAt: inPeriod }, _count: { _all: true } }),
      // Response-time denominator: every lead this employee owns that was
      // created in the period — only fetched when a time-based KPI is active.
      needsTimeTracking
        ? db.crmLead.findMany({
            where: { ownerId: { in: ids }, createdAt: inPeriod },
            select: { id: true, ownerId: true, createdAt: true },
          })
        : Promise.resolve([] as { id: string; ownerId: string; createdAt: Date }[]),
      // Auto-tracked engagement hours: real call durations, same signal the
      // lead detail page's Time Tracker tab shows — zero manual input needed.
      needsTimeTracking
        ? db.crmCallAttempt.findMany({
            where: { salespersonId: { in: ids }, status: "COMPLETED", callStartedAt: inPeriod, durationSeconds: { gt: 0 } },
            select: { salespersonId: true, durationSeconds: true },
          })
        : Promise.resolve([] as { salespersonId: string; durationSeconds: number | null }[]),
      // Manual top-up for desk work a call can't see (rates prep, meetings).
      needsTimeTracking
        ? db.crmWorkTimeLog.findMany({
            where: { userId: { in: ids }, loggedAt: inPeriod },
            select: { userId: true, durationHours: true },
          })
        : Promise.resolve([] as { userId: string; durationHours: number }[]),
      // Response-time denominator: tickets assigned to this employee, created
      // in the period — only fetched when that KPI is active.
      needsTicketResponseTime
        ? db.crmTicket.findMany({
            where: { assigneeId: { in: ids }, createdAt: inPeriod },
            select: { id: true, assigneeId: true, raisedById: true, createdAt: true },
          })
        : Promise.resolve(
            [] as { id: string; assigneeId: string | null; raisedById: string; createdAt: Date }[],
          ),
    ]);

    const num = (rows: { _count: { _all: number } }[], key: string, id: string) =>
      (rows.find((r) => (r as Record<string, unknown>)[key] === id)?._count._all ?? 0);

    // First non-creation timeline event per lead → response latency, mirroring
    // the lead detail page's "Response Time" metric but aggregated org-wide.
    const responseHoursByOwner = new Map<string, number[]>();
    if (needsTimeTracking && ownedLeads.length > 0) {
      const events = await db.crmTimelineEvent.findMany({
        where: {
          relatedToType: "LEAD",
          relatedToId: { in: ownedLeads.map((l) => l.id) },
          eventType: CRM_NON_CREATION_EVENTS,
        },
        orderBy: { createdAt: "asc" },
        select: { relatedToId: true, createdAt: true },
      });
      const firstEventByLead = new Map<string, Date>();
      for (const e of events) {
        if (!firstEventByLead.has(e.relatedToId)) firstEventByLead.set(e.relatedToId, e.createdAt);
      }
      for (const lead of ownedLeads) {
        const firstEvent = firstEventByLead.get(lead.id);
        if (!firstEvent) continue; // unresponded lead → no signal, not a free perfect score
        const hours = (firstEvent.getTime() - lead.createdAt.getTime()) / 3600000;
        const arr = responseHoursByOwner.get(lead.ownerId) ?? [];
        arr.push(Math.max(0, hours));
        responseHoursByOwner.set(lead.ownerId, arr);
      }
    }

    // First comment from anyone other than the raiser → support reply latency.
    const ticketResponseHoursByAssignee = new Map<string, number[]>();
    if (needsTicketResponseTime && assignedTickets.length > 0) {
      const comments = await db.crmTicketComment.findMany({
        where: { ticketId: { in: assignedTickets.map((t) => t.id) } },
        orderBy: { createdAt: "asc" },
        select: { ticketId: true, authorId: true, createdAt: true },
      });
      const firstReplyByTicket = new Map<string, Date>();
      for (const ticket of assignedTickets) {
        const reply = comments.find(
          (c) => c.ticketId === ticket.id && c.authorId !== ticket.raisedById,
        );
        if (reply) firstReplyByTicket.set(ticket.id, reply.createdAt);
      }
      for (const ticket of assignedTickets) {
        if (!ticket.assigneeId) continue;
        const firstReply = firstReplyByTicket.get(ticket.id);
        if (!firstReply) continue; // unanswered ticket → no signal, not a free perfect score
        const hours = (firstReply.getTime() - ticket.createdAt.getTime()) / 3600000;
        const arr = ticketResponseHoursByAssignee.get(ticket.assigneeId) ?? [];
        arr.push(Math.max(0, hours));
        ticketResponseHoursByAssignee.set(ticket.assigneeId, arr);
      }
    }

    const engagedHoursByUser = new Map<string, number>();
    for (const c of completedCalls) {
      const hrs = (c.durationSeconds ?? 0) / 3600;
      engagedHoursByUser.set(c.salespersonId, (engagedHoursByUser.get(c.salespersonId) ?? 0) + hrs);
    }
    for (const l of manualLogs) {
      engagedHoursByUser.set(l.userId, (engagedHoursByUser.get(l.userId) ?? 0) + l.durationHours);
    }

    const facts: CollectedFact[] = [];
    for (const emp of ctx.employees) {
      const created = num(leadsCreated, "ownerId", emp.id);
      const converted = num(leadsConverted, "ownerId", emp.id);
      const followups = num(calls, "salespersonId", emp.id) + num(activities, "ownerId", emp.id);
      for (const def of defs) {
        switch (def.sourceActivity) {
          case "leads-created":
            facts.push(aggregateFact(def, emp.id, created, { created }));
            break;
          case "followups-completed":
            facts.push(aggregateFact(def, emp.id, followups, { followups }));
            break;
          case "quotations-created":
            facts.push(aggregateFact(def, emp.id, num(quotes, "ownerId", emp.id), {}));
            break;
          case "conversion-ratio":
            // No leads worked → no signal (leave unmeasured, not 0).
            if (created > 0) {
              facts.push(aggregateFact(def, emp.id, converted / created, { created, converted }));
            }
            break;
          case "tickets-resolved":
            facts.push(aggregateFact(def, emp.id, num(ticketsResolved, "assigneeId", emp.id), {}));
            break;
          case "tickets-escalated":
            facts.push(aggregateFact(def, emp.id, num(ticketsEsc, "assigneeId", emp.id), {}));
            break;
          case "lead-response-hours": {
            const samples = responseHoursByOwner.get(emp.id);
            // No responded leads yet → unmeasured, not a free perfect score.
            if (samples && samples.length > 0) {
              const avg = samples.reduce((a, b) => a + b, 0) / samples.length;
              facts.push(aggregateFact(def, emp.id, Math.round(avg * 10) / 10, { leads: samples.length }));
            }
            break;
          }
          case "engaged-work-hours": {
            const hours = engagedHoursByUser.get(emp.id) ?? 0;
            facts.push(aggregateFact(def, emp.id, Math.round(hours * 10) / 10, { hours }));
            break;
          }
          case "ticket-response-hours": {
            const samples = ticketResponseHoursByAssignee.get(emp.id);
            // No answered tickets yet → unmeasured, not a free perfect score.
            if (samples && samples.length > 0) {
              const avg = samples.reduce((a, b) => a + b, 0) / samples.length;
              facts.push(aggregateFact(def, emp.id, Math.round(avg * 10) / 10, { tickets: samples.length }));
            }
            break;
          }
        }
      }
    }
    return facts;
  },
};

// ─── cha (customs broker — documentation + operations) ───────────────────────
const CHA_ACTS = ["jobs-handled", "jobs-closed", "delayed-jobs", "filings-completed"];
const chaCollector: KpiCollector = {
  module: "cha",
  supports: (d) => d.sourceModule === "cha" && CHA_ACTS.includes(d.sourceActivity ?? ""),
  async collect(ctx: CollectorContext) {
    const defs = ctx.definitions.filter(this.supports);
    if (!defs.length) return [];
    const ids = ctx.employees.map((e) => e.id);

    const jobs = await db.chaJob.findMany({
      where: {
        deletedAt: null,
        OR: [{ primaryOwnerId: { in: ids } }, { assignedManagerId: { in: ids } }],
      },
      select: {
        primaryOwnerId: true,
        assignedManagerId: true,
        stage: true,
        status: true,
        estimatedClosureDate: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    type Agg = { handled: number; closed: number; delayed: number; filed: number };
    const byUser = new Map<string, Agg>();
    const bump = (id: string | null, f: (a: Agg) => void) => {
      if (!id || !ids.includes(id)) return;
      const a = byUser.get(id) ?? { handled: 0, closed: 0, delayed: 0, filed: 0 };
      f(a);
      byUser.set(id, a);
    };
    for (const j of jobs) {
      const owner = j.primaryOwnerId;
      if (j.createdAt >= ctx.periodStart && j.createdAt <= ctx.periodEnd) {
        bump(owner, (a) => (a.handled += 1));
        bump(j.assignedManagerId, (a) => (a.handled += 1));
      }
      if (
        j.status === "COMPLETED" &&
        j.updatedAt >= ctx.periodStart &&
        j.updatedAt <= ctx.periodEnd
      ) {
        bump(owner, (a) => (a.closed += 1));
      }
      if (
        ["FILING", "FILED"].includes(j.stage) &&
        j.updatedAt >= ctx.periodStart &&
        j.updatedAt <= ctx.periodEnd
      ) {
        bump(owner, (a) => (a.filed += 1));
      }
      if (
        !["COMPLETED", "CANCELLED"].includes(j.status) &&
        j.estimatedClosureDate &&
        j.estimatedClosureDate < ctx.periodEnd
      ) {
        bump(owner, (a) => (a.delayed += 1));
      }
    }

    const facts: CollectedFact[] = [];
    for (const emp of ctx.employees) {
      const a = byUser.get(emp.id) ?? { handled: 0, closed: 0, delayed: 0, filed: 0 };
      for (const def of defs) {
        const v =
          def.sourceActivity === "jobs-closed"
            ? a.closed
            : def.sourceActivity === "delayed-jobs"
              ? a.delayed
              : def.sourceActivity === "filings-completed"
                ? a.filed
                : a.handled;
        facts.push(aggregateFact(def, emp.id, v, a));
      }
    }
    return facts;
  },
};

// ─── accounting ──────────────────────────────────────────────────────────────
const ACC_ACTS = ["invoices-processed", "payment-entries", "reconciliations-completed"];
const accountingCollector: KpiCollector = {
  module: "accounting",
  supports: (d) => d.sourceModule === "accounting" && ACC_ACTS.includes(d.sourceActivity ?? ""),
  async collect(ctx: CollectorContext) {
    const defs = ctx.definitions.filter(this.supports);
    if (!defs.length) return [];
    const ids = ctx.employees.map((e) => e.id);
    const inPeriod = { gte: ctx.periodStart, lte: ctx.periodEnd };

    const [sales, purch, payments, recon] = await Promise.all([
      db.salesInvoice.groupBy({ by: ["createdById"], where: { createdById: { in: ids }, createdAt: inPeriod, status: { not: "DRAFT" } }, _count: { _all: true } }),
      db.purchaseInvoice.groupBy({ by: ["createdById"], where: { createdById: { in: ids }, createdAt: inPeriod, status: { not: "DRAFT" } }, _count: { _all: true } }),
      db.paymentEntry.groupBy({ by: ["createdById"], where: { createdById: { in: ids }, createdAt: inPeriod, status: { not: "CANCELLED" } }, _count: { _all: true } }),
      db.accountingReconciliationSession.groupBy({ by: ["completedById"], where: { completedById: { in: ids }, completedAt: inPeriod }, _count: { _all: true } }),
    ]);
    const n = (rows: { _count: { _all: number } }[], key: string, id: string) =>
      rows.find((r) => (r as Record<string, unknown>)[key] === id)?._count._all ?? 0;

    const facts: CollectedFact[] = [];
    for (const emp of ctx.employees) {
      const invoices = n(sales, "createdById", emp.id) + n(purch, "createdById", emp.id);
      for (const def of defs) {
        const v =
          def.sourceActivity === "payment-entries"
            ? n(payments, "createdById", emp.id)
            : def.sourceActivity === "reconciliations-completed"
              ? n(recon, "completedById", emp.id)
              : invoices;
        facts.push(aggregateFact(def, emp.id, v, {}));
      }
    }
    return facts;
  },
};

// ─── recruit ─────────────────────────────────────────────────────────────────
const RECRUIT_ACTS = ["requisition-to-offer-days", "onboardings-completed"];
const recruitCollector: KpiCollector = {
  module: "recruit",
  supports: (d) => d.sourceModule === "recruit" && RECRUIT_ACTS.includes(d.sourceActivity ?? ""),
  async collect(ctx: CollectorContext) {
    const defs = ctx.definitions.filter(this.supports);
    if (!defs.length) return [];
    const ids = ctx.employees.map((e) => e.id);
    const jobs = await db.recruitJobOpening.findMany({
      where: {
        deletedAt: null,
        createdById: { in: ids },
        closedAt: { gte: ctx.periodStart, lte: ctx.periodEnd },
      },
      select: { createdById: true, createdAt: true, closedAt: true, status: true },
    });
    type Agg = { tatDays: number[]; onboardings: number };
    const byUser = new Map<string, Agg>();
    for (const jb of jobs) {
      const a = byUser.get(jb.createdById) ?? { tatDays: [], onboardings: 0 };
      if (jb.closedAt) {
        a.tatDays.push((jb.closedAt.getTime() - jb.createdAt.getTime()) / 86400000);
        a.onboardings += 1;
      }
      byUser.set(jb.createdById, a);
    }
    const facts: CollectedFact[] = [];
    for (const emp of ctx.employees) {
      const a = byUser.get(emp.id);
      for (const def of defs) {
        if (def.sourceActivity === "requisition-to-offer-days") {
          // No closed requisitions → no signal (unmeasured, not a free full mark).
          if (a && a.tatDays.length > 0) {
            const avg = a.tatDays.reduce((x, y) => x + y, 0) / a.tatDays.length;
            facts.push(aggregateFact(def, emp.id, Math.round(avg * 10) / 10, { closed: a.tatDays.length }));
          }
        } else {
          facts.push(aggregateFact(def, emp.id, a?.onboardings ?? 0, {}));
        }
      }
    }
    return facts;
  },
};

// ─── ams (appraisal participation) ───────────────────────────────────────────
const AMS_ACTS = ["appraisals-progressed", "reviews-submitted"];
const amsCollector: KpiCollector = {
  module: "ams",
  supports: (d) => d.sourceModule === "ams" && AMS_ACTS.includes(d.sourceActivity ?? ""),
  async collect(ctx: CollectorContext) {
    const defs = ctx.definitions.filter(this.supports);
    if (!defs.length) return [];
    const ids = ctx.employees.map((e) => e.id);
    const inPeriod = { gte: ctx.periodStart, lte: ctx.periodEnd };

    const [progressed, reviews] = await Promise.all([
      db.appraisalAuditLog.groupBy({
        by: ["actorId"],
        where: { actorId: { in: ids }, createdAt: inPeriod },
        _count: { _all: true },
      }),
      db.reviewerRating.findMany({
        where: { status: "SUBMITTED", submittedAt: inPeriod, reviewer: { userId: { in: ids } } },
        select: { reviewer: { select: { userId: true } } },
      }),
    ]);
    const reviewByUser = new Map<string, number>();
    for (const r of reviews) {
      const uid = r.reviewer.userId;
      reviewByUser.set(uid, (reviewByUser.get(uid) ?? 0) + 1);
    }
    const progByUser = new Map<string, number>();
    for (const p of progressed) if (p.actorId) progByUser.set(p.actorId, p._count._all);

    const facts: CollectedFact[] = [];
    for (const emp of ctx.employees) {
      for (const def of defs) {
        const v =
          def.sourceActivity === "reviews-submitted"
            ? (reviewByUser.get(emp.id) ?? 0)
            : (progByUser.get(emp.id) ?? 0);
        facts.push(aggregateFact(def, emp.id, v, {}));
      }
    }
    return facts;
  },
};

export const COLLECTORS: KpiCollector[] = [
  attendanceCollector,
  leaveCollector,
  workReportCollector,
  taskCollector,
  crmCollector,
  chaCollector,
  accountingCollector,
  recruitCollector,
  amsCollector,
];

export function collectorFor(def: CollectorDefinition): KpiCollector | null {
  return COLLECTORS.find((c) => c.supports(def)) ?? null;
}
