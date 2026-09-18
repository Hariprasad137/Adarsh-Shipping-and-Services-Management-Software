"use client";

import * as React from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { OffCycleCreateModal } from "@/modules/payroll/components/off-cycle-client";
import { TerminationCreateModal } from "@/modules/payroll/components/termination-client";

function Badge({
  variant = "neutral",
  children,
}: {
  variant?: "neutral" | "success" | "warning" | "danger" | "accent";
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide",
        variant === "success"
          ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400"
          : variant === "warning"
            ? "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400"
            : variant === "danger"
              ? "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-400"
              : variant === "accent"
                ? "bg-(--frappe-primary-soft) text-(--frappe-primary-strong)"
                : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
      )}
    >
      {children}
    </span>
  );
}

const primaryButtonClass =
  "inline-flex items-center rounded-lg bg-(--frappe-primary) px-3.5 py-2 text-sm font-medium text-white shadow-sm hover:bg-(--frappe-primary-hover)";

type EmployeeOption = { id: string; name: string; employeeNumber: string };
type ExitingEmployee = { id: string; name: string; employeeNumber: string; lastWorkingDay: string };

export type RegularCard = {
  periodLabel: string;
  paymentDate: string;
  employeeCount: number;
  netPay: number;
  dueDate: string;
  href: string;
};

export type BatchCard = {
  id: string;
  title: string;
  status: "PAYMENT_DUE" | "PAYMENT_FAILED" | "PAID";
  totalAmount: number;
  paymentDate: string;
  employeeCount: number | null;
  singleEmployeeName?: string | null;
  singleEmployeeNumber?: string | null;
  overdueDays: number;
};

function employeeCountLabel(card: BatchCard): string | null {
  if (card.employeeCount == null) return null;
  if (card.employeeCount === 1 && card.singleEmployeeName) {
    return `Employee: ${card.singleEmployeeName}${card.singleEmployeeNumber ? ` (${card.singleEmployeeNumber})` : ""}`;
  }
  return `No. of Employees: ${card.employeeCount}`;
}

// DRAFT/₹0 batches (nothing payable yet) get the plain "View Details" label;
// anything with a real amount still due (or a failed payment) gets
// "View Details & Pay", matching Zoho's card button copy.
function detailsButtonLabel(card: BatchCard): string {
  return card.status !== "PAID" && card.totalAmount > 0 ? "View Details & Pay" : "View Details";
}

function formatMoney(value: number) {
  return `₹${value.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC" }).format(new Date(value));
}

const STATUS_BADGE: Record<BatchCard["status"], { label: string; variant: "warning" | "danger" | "success" }> = {
  PAYMENT_DUE: { label: "PAYMENT DUE", variant: "warning" },
  PAYMENT_FAILED: { label: "PAYMENT FAILED", variant: "danger" },
  PAID: { label: "PAID", variant: "success" },
};

// Phase 16-21 UI cleanup: replaces the previously-stacked
// chips + PayrollClient + OffCycleClient-panel + TerminationClient-panel
// layout (the reported clutter) with a single card list matching the
// captured Zoho Pay Runs page exactly (docs/payroll/ZOHO_PAYROLL_REFERENCE_MANIFEST.md,
// page 00009). Create flows moved behind "+New"; each card links to its own
// detail page instead of everything rendering inline at once.
export function PayRunsListClient({
  regularCard,
  offCycleCards,
  terminationCards,
  bulkTerminationCards,
  employees,
  exitingEmployees,
}: {
  regularCard: RegularCard | null;
  offCycleCards: BatchCard[];
  terminationCards: BatchCard[];
  bulkTerminationCards: BatchCard[];
  employees: EmployeeOption[];
  exitingEmployees: ExitingEmployee[];
}) {
  const [filter, setFilter] = React.useState<"ALL" | "REGULAR" | "TERMINATION" | "BULK_TERMINATION" | "OFF_CYCLE">("ALL");
  const [newMenuOpen, setNewMenuOpen] = React.useState(false);
  const [offCycleModalOpen, setOffCycleModalOpen] = React.useState(false);
  const [terminationModalOpen, setTerminationModalOpen] = React.useState(false);

  const chips = [
    {
      key: "ALL" as const,
      label: "All Pending",
      count: (regularCard ? 1 : 0) + offCycleCards.length + terminationCards.length + bulkTerminationCards.length,
    },
    { key: "REGULAR" as const, label: "Regular Payroll", count: regularCard ? 1 : 0 },
    { key: "TERMINATION" as const, label: "Final Settlement Payroll", count: terminationCards.length },
    { key: "BULK_TERMINATION" as const, label: "Bulk Termination Payroll", count: bulkTerminationCards.length },
    { key: "OFF_CYCLE" as const, label: "Off-Cycle Payroll", count: offCycleCards.length },
  ];

  const showRegular = (filter === "ALL" || filter === "REGULAR") && regularCard;
  const showOffCycle = filter === "ALL" || filter === "OFF_CYCLE";
  const showTermination = filter === "ALL" || filter === "TERMINATION";
  const showBulkTermination = filter === "ALL" || filter === "BULK_TERMINATION";

  const nothingToShow =
    !showRegular &&
    (!showOffCycle || offCycleCards.length === 0) &&
    (!showTermination || terminationCards.length === 0) &&
    (!showBulkTermination || bulkTerminationCards.length === 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Pay run type filters" className="flex flex-wrap gap-2">
          {chips.map((chip) => (
            // eslint-disable-next-line no-restricted-syntax -- custom segmented-filter chip, not a standard action button
            <button
              key={chip.key}
              type="button"
              onClick={() => setFilter(chip.key)}
              className={
                filter === chip.key
                  ? "flex items-center gap-2 rounded-full border border-(--frappe-primary-soft-border) bg-(--frappe-primary-soft) px-3 py-1.5 text-sm font-medium text-(--frappe-primary-strong)"
                  : "flex items-center gap-2 rounded-full border border-slate-200 dark:border-slate-800 px-3 py-1.5 text-sm font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
              }
            >
              {chip.label}
              <span className="rounded-full bg-slate-50 dark:bg-slate-800/40 px-1.5 text-xs">{chip.count}</span>
            </button>
          ))}
        </nav>

        <div className="relative">
          <Button type="button" onClick={() => setNewMenuOpen((v) => !v)}>
            New <ChevronDown className="ml-1 inline size-4" aria-hidden="true" />
          </Button>
          {newMenuOpen ? (
            <div className="absolute right-0 z-10 mt-1 w-52 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1 shadow-lg">
              <Link
                href="/payroll/pay-runs/regular"
                className="block w-full rounded px-3 py-2 text-left text-sm hover:bg-slate-50 dark:hover:bg-slate-800/40"
                onClick={() => setNewMenuOpen(false)}
              >
                Regular Payroll
              </Link>
              {/* eslint-disable-next-line no-restricted-syntax -- dropdown menu item, not a standard action button */}
              <button
                type="button"
                className="block w-full rounded px-3 py-2 text-left text-sm hover:bg-slate-50 dark:hover:bg-slate-800/40"
                onClick={() => {
                  setOffCycleModalOpen(true);
                  setNewMenuOpen(false);
                }}
              >
                Off-Cycle Payment
              </button>
              {/* eslint-disable-next-line no-restricted-syntax -- dropdown menu item, not a standard action button */}
              <button
                type="button"
                className="block w-full rounded px-3 py-2 text-left text-sm hover:bg-slate-50 dark:hover:bg-slate-800/40"
                onClick={() => {
                  setTerminationModalOpen(true);
                  setNewMenuOpen(false);
                }}
              >
                Final Settlement
              </button>
            </div>
          ) : null}
        </div>
      </div>

      {nothingToShow ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
          No pay runs pending in this category.
        </div>
      ) : (
        <div className="space-y-4">
          {showRegular ? (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
              <div className="flex flex-wrap items-center gap-3">
                <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                  Process Pay Run for <strong>{regularCard!.periodLabel}</strong>
                </h3>
                <Badge variant="accent">READY</Badge>
              </div>
              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">Employees&apos; Net Pay</div>
                  <div className="mt-1 font-medium text-slate-900 dark:text-slate-100">{formatMoney(regularCard!.netPay)}</div>
                </div>
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">Payment Date</div>
                  <div className="mt-1 font-medium text-slate-900 dark:text-slate-100">{formatDate(regularCard!.paymentDate)}</div>
                </div>
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">No. of Employees</div>
                  <div className="mt-1 font-medium text-slate-900 dark:text-slate-100">{regularCard!.employeeCount}</div>
                </div>
              </div>
              <div className="mt-4 flex items-center justify-between gap-3">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Please approve this payroll on or before {formatDate(regularCard!.dueDate)}.
                </p>
                <Link className={primaryButtonClass} href={regularCard!.href}>
                  Create Pay Run
                </Link>
              </div>
            </div>
          ) : null}

          {showOffCycle ? offCycleCards.map((card) => <BatchCardTile key={card.id} card={card} />) : null}
          {showTermination ? terminationCards.map((card) => <BatchCardTile key={card.id} card={card} />) : null}
          {showBulkTermination ? bulkTerminationCards.map((card) => <BatchCardTile key={card.id} card={card} />) : null}
        </div>
      )}

      <OffCycleCreateModal open={offCycleModalOpen} onClose={() => setOffCycleModalOpen(false)} employees={employees} />
      <TerminationCreateModal open={terminationModalOpen} onClose={() => setTerminationModalOpen(false)} exitingEmployees={exitingEmployees} />
    </div>
  );
}

// Off-cycle, termination, and bulk-termination cards render identically —
// title/status badge, net pay + payment date, an optional employee-count
// line sourced from the batch's real per-employee metadata (Phase 34), and
// a details button whose label reflects whether anything is actually due.
function BatchCardTile({ card }: { card: BatchCard }) {
  const employeeLabel = employeeCountLabel(card);
  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
      <div className="flex flex-wrap items-center gap-3">
        <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">{card.title}</h3>
        <Badge variant={STATUS_BADGE[card.status].variant}>{STATUS_BADGE[card.status].label}</Badge>
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400">Employees&apos; Net Pay</div>
          <div className="mt-1 font-medium text-slate-900 dark:text-slate-100">{formatMoney(card.totalAmount)}</div>
        </div>
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400">Payment Date</div>
          <div className="mt-1 font-medium text-slate-900 dark:text-slate-100">{formatDate(card.paymentDate)}</div>
        </div>
        {employeeLabel ? (
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">{employeeLabel}</div>
          </div>
        ) : null}
      </div>
      <div className="mt-4 flex items-center justify-between gap-3">
        {card.overdueDays > 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">This payment is overdue by {card.overdueDays} days.</p>
        ) : (
          <span />
        )}
        <Link className={primaryButtonClass} href={`/payroll/pay-runs/${card.id}`}>
          {detailsButtonLabel(card)}
        </Link>
      </div>
    </div>
  );
}
