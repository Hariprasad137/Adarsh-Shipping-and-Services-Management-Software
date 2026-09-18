/**
 * KPI demonstration controls (spec §25). Creates an isolated demo department
 * with persona employees and synthesises a month of attendance / leave /
 * work-report / task activity so HR can see exactly how scoring behaves.
 *
 * Everything is namespaced: demo users have `kpi-demo-*@demo.local` emails and
 * live in the "KPI Demo" department. Teardown deletes those users (their
 * attendance/leave/work-report/task rows cascade) and the department. Real
 * employees are never touched.
 */

import { hash } from "bcryptjs";
import { db } from "@/lib/db";
import { writeKpiAudit } from "./audit";

const DEMO_DEPT_CODE = "KPIDEMO";
const DEMO_EMAIL_PREFIX = "kpi-demo-";
const DEMO_DOMAIN = "@demo.local";

type Persona = {
  slug: string;
  name: string;
  absentDays: number;
  lateDays: number;
  missingReports: number;
  tasksDone: number;
  tasksOverdue: number;
  approvedLeaveDays: number;
};

// The demo department carries only the common KPI baseline (no department KPIs),
// so the ceiling is ~20,500 (20,000 target + commitment bonus). Real employees
// also carry department KPIs and have more headroom.
const PERSONAS: Persona[] = [
  { slug: "flawless", name: "Demo — Flawless Month", absentDays: 0, lateDays: 0, missingReports: 0, tasksDone: 16, tasksOverdue: 0, approvedLeaveDays: 0 },
  { slug: "minor-misses", name: "Demo — Minor Misses", absentDays: 0, lateDays: 1, missingReports: 1, tasksDone: 12, tasksOverdue: 1, approvedLeaveDays: 0 },
  { slug: "missing-reports", name: "Demo — Missing Work Reports", absentDays: 0, lateDays: 0, missingReports: 6, tasksDone: 10, tasksOverdue: 1, approvedLeaveDays: 0 },
  { slug: "attendance-hit", name: "Demo — Attendance Deductions", absentDays: 2, lateDays: 5, missingReports: 1, tasksDone: 9, tasksOverdue: 1, approvedLeaveDays: 0 },
  { slug: "leave-hit", name: "Demo — Leave Deductions", absentDays: 0, lateDays: 0, missingReports: 0, tasksDone: 12, tasksOverdue: 0, approvedLeaveDays: 6 },
  { slug: "serious", name: "Demo — Serious Underperformance", absentDays: 3, lateDays: 2, missingReports: 4, tasksDone: 3, tasksOverdue: 2, approvedLeaveDays: 0 },
];

function workingDays(year: number, month: number): Date[] {
  const days: Date[] = [];
  const d = new Date(Date.UTC(year, month - 1, 1));
  while (d.getUTCMonth() === month - 1) {
    const wd = d.getUTCDay();
    if (wd !== 0 && wd !== 6) days.push(new Date(d));
    d.setUTCDate(d.getUTCDate() + 1);
  }
  return days;
}

export async function seedKpiDemo(
  orgId: string,
  opts: { year: number; month: number; actorId: string },
): Promise<{ department: string; employees: number; year: number; month: number }> {
  const { year, month, actorId } = opts;

  // Demo department.
  const dept =
    (await db.department.findFirst({ where: { orgId, code: DEMO_DEPT_CODE } })) ??
    (await db.department.create({ data: { orgId, name: "KPI Demo", code: DEMO_DEPT_CODE } }));

  // A non-exempt leave type to attribute demo leave to.
  const leaveType =
    (await db.leaveType.findFirst({
      where: { orgId, name: { notIn: ["Maternity Leave", "Paternity Leave"] } },
    })) ??
    (await db.leaveType.create({ data: { orgId, name: "Demo Casual Leave", code: "DCL", paid: true } }));

  const days = workingDays(year, month);
  const pw = await hash(`demo-${Math.random().toString(36).slice(2)}`, 10);
  const rangeStart = days[0];
  const rangeEnd = days[days.length - 1];

  const users: { id: string; persona: Persona }[] = [];
  for (const persona of PERSONAS) {
    const email = `${DEMO_EMAIL_PREFIX}${persona.slug}${DEMO_DOMAIN}`;
    const user = await db.user.upsert({
      where: { email },
      update: { orgId, name: persona.name, departmentId: dept.id, active: true },
      create: { orgId, email, name: persona.name, passwordHash: pw, departmentId: dept.id, active: true },
    });
    users.push({ id: user.id, persona });
  }
  const userIds = users.map((u) => u.id);

  // Clear any prior synthetic rows for this month across all personas at once.
  await db.$transaction([
    db.attendancePunch.deleteMany({ where: { userId: { in: userIds }, date: { gte: rangeStart, lte: rangeEnd } } }),
    db.workReport.deleteMany({ where: { userId: { in: userIds }, date: { gte: rangeStart, lte: rangeEnd } } }),
    db.leaveRequest.deleteMany({ where: { userId: { in: userIds }, fromDate: { gte: rangeStart }, toDate: { lte: rangeEnd } } }),
    db.todoTask.deleteMany({ where: { userId: { in: userIds }, createdAt: { gte: rangeStart, lte: rangeEnd } } }),
  ]);

  const punchRows: { userId: string; date: Date; status: string; lateMinutes: number; earlyLeavingMinutes: number; workingHours: number; source: string }[] = [];
  const leaveRows: { userId: string; leaveTypeId: string; fromDate: Date; toDate: Date; status: string; computedDurationUnits: number; notes: string }[] = [];
  const reportRows: { orgId: string; userId: string; date: Date; workedOn: string; jobNoName: string; description: string; status: string }[] = [];
  const taskRows: { userId: string; orgId: string; title: string; status: string; dueDate: Date; completedAt: Date; createdAt: Date }[] = [];
  const taskBase = new Date(Date.UTC(year, month - 1, 2));

  for (const { id: userId, persona } of users) {
    let absentLeft = persona.absentDays;
    let lateLeft = persona.lateDays;
    let missingLeft = persona.missingReports;
    let leaveLeft = persona.approvedLeaveDays;

    for (const date of days) {
      let status = "PRESENT";
      let lateMinutes = 0;
      if (leaveLeft > 0) {
        status = "LEAVE";
        leaveLeft -= 1;
        leaveRows.push({ userId, leaveTypeId: leaveType.id, fromDate: date, toDate: date, status: "approved", computedDurationUnits: 1, notes: "KPI demo" });
      } else if (absentLeft > 0) {
        status = "ABSENT";
        absentLeft -= 1;
      } else if (lateLeft > 0) {
        lateMinutes = 25;
        lateLeft -= 1;
      }
      punchRows.push({
        userId, date, status, lateMinutes, earlyLeavingMinutes: 0,
        workingHours: status === "PRESENT" ? 8.5 : status === "ABSENT" ? 0 : 8,
        source: "manual",
      });
      const skipReport =
        status === "ABSENT" || status === "LEAVE" || (missingLeft > 0 && (missingLeft--, true));
      if (!skipReport) {
        reportRows.push({ orgId, userId, date, workedOn: "Office", jobNoName: "KPI demo", description: "Demo daily work report", status: "APPROVED" });
      }
    }

    for (let i = 0; i < persona.tasksDone; i++) {
      const overdue = i < persona.tasksOverdue;
      const due = new Date(taskBase);
      due.setUTCDate(due.getUTCDate() + 3 + i);
      const completedAt = new Date(due);
      completedAt.setUTCDate(completedAt.getUTCDate() + (overdue ? 4 : -1));
      taskRows.push({ userId, orgId, title: `KPI demo task ${i + 1}`, status: "COMPLETED", dueDate: due, completedAt, createdAt: taskBase });
    }
  }

  await db.attendancePunch.createMany({ data: punchRows });
  if (leaveRows.length) await db.leaveRequest.createMany({ data: leaveRows });
  if (reportRows.length) await db.workReport.createMany({ data: reportRows });
  if (taskRows.length) await db.todoTask.createMany({ data: taskRows });

  await writeKpiAudit({
    orgId,
    actorId,
    action: "demo.seed",
    entityType: "KpiDemo",
    after: { year, month, personas: PERSONAS.length },
  });

  return { department: dept.name, employees: PERSONAS.length, year, month };
}

export async function resetKpiDemo(orgId: string, actorId: string): Promise<{ removed: number }> {
  const demoUsers = await db.user.findMany({
    where: { orgId, email: { startsWith: DEMO_EMAIL_PREFIX } },
    select: { id: true },
  });
  const ids = demoUsers.map((u) => u.id);

  // Remove only the demo employees' KPI scoring output; KpiPeriod rows are
  // org-level and harmless, so they stay.
  await db.$transaction([
    db.kpiInputFact.deleteMany({ where: { orgId, employeeId: { in: ids } } }),
    db.kpiScore.deleteMany({ where: { orgId, employeeId: { in: ids } } }),
    db.kpiMonthlyResult.deleteMany({ where: { orgId, employeeId: { in: ids } } }),
    db.kpiAnnualPool.deleteMany({ where: { orgId, employeeId: { in: ids } } }),
    db.kpiManualEntry.deleteMany({ where: { orgId, employeeId: { in: ids } } }),
    db.kpiAssignment.deleteMany({ where: { orgId, employeeId: { in: ids } } }),
  ]);

  // Deleting the users cascades their attendance / leave / work-report / task rows.
  await db.user.deleteMany({ where: { id: { in: ids } } });
  await db.department.deleteMany({ where: { orgId, code: DEMO_DEPT_CODE } });

  await writeKpiAudit({
    orgId,
    actorId,
    action: "demo.reset",
    entityType: "KpiDemo",
    after: { removedUsers: demoUsers.length },
  });
  return { removed: demoUsers.length };
}

export function isDemoSeeded(orgId: string) {
  return db.user
    .count({ where: { orgId, email: { startsWith: DEMO_EMAIL_PREFIX } } })
    .then((n) => n > 0);
}
