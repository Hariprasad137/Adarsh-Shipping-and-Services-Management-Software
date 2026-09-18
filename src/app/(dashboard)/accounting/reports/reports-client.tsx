"use client";

/* eslint-disable @typescript-eslint/no-explicit-any */

import { Download, Loader2, Play } from "lucide-react";
import {
  type ButtonHTMLAttributes,
  type ReactNode,
  type TableHTMLAttributes,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import {
  getAPAgeingAction,
  getARAgeingAction,
  getBalanceSheetAction,
  getCashAndBankLedgerAction,
  getConsolidatedGSTLedgerAction,
  getDayBookAction,
  getGSTR1SummaryAction,
  getGSTR2BSummaryAction,
  getJobProfitabilityAction,
  getJournalRegisterAction,
  getProfitAndLossAction,
  getPurchaseRegisterAction,
  getSalesRegisterAction,
  getTrialBalanceAction,
} from "@/modules/accounting/actions";

const cardClass =
  "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs";
const fieldClass =
  "w-full rounded-lg border border-slate-200/90 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 disabled:opacity-60 disabled:cursor-not-allowed";

function AccountingSection({
  actions,
  children,
  description,
  eyebrow,
  title,
}: {
  actions?: ReactNode;
  children: ReactNode;
  description?: ReactNode;
  eyebrow?: string;
  title?: ReactNode;
}) {
  return (
    <section className={cn(cardClass, "p-5 space-y-4")}>
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="space-y-1">
          {eyebrow ? (
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-(--frappe-primary)">
              {eyebrow}
            </p>
          ) : null}
          {title ? (
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {title}
            </h2>
          ) : null}
          {description ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {description}
            </p>
          ) : null}
        </div>
        {actions}
      </div>
      {children}
    </section>
  );
}

function AccountingField({
  children,
  label,
}: {
  children: ReactNode;
  label?: ReactNode;
}) {
  return (
    <div className="space-y-1">
      {label ? (
        <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
          {label}
        </label>
      ) : null}
      {children}
    </div>
  );
}

function AccountingAction({
  className,
  variant = "secondary",
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "destructive";
}) {
  const tone =
    variant === "primary"
      ? "bg-(--frappe-primary) text-white hover:bg-(--frappe-primary-hover)"
      : variant === "destructive"
        ? "bg-red-600 text-white hover:bg-red-700"
        : "border border-slate-200/90 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800";
  return (
    <button
      type={type}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap disabled:opacity-60 disabled:cursor-not-allowed",
        tone,
        className,
      )}
      {...props}
    />
  );
}

function AccountingAlert({
  children,
  variant = "info",
}: {
  children: ReactNode;
  variant?: "danger" | "info" | "success" | "warning";
}) {
  const tone: Record<string, string> = {
    danger:
      "border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-500/10 dark:text-red-400",
    info: "border-(--frappe-primary-soft-border) bg-(--frappe-primary-soft) text-(--frappe-primary-strong)",
    success:
      "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-500/10 dark:text-emerald-400",
    warning:
      "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/60 dark:bg-amber-500/10 dark:text-amber-400",
  };
  return (
    <div
      role="alert"
      className={cn("rounded-xl border px-4 py-3 text-sm", tone[variant] ?? tone.info)}
    >
      {children}
    </div>
  );
}

function AccountingTable({
  className,
  ...props
}: TableHTMLAttributes<HTMLTableElement>) {
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200/90 dark:border-slate-800">
      <table
        className={cn(
          "w-full min-w-[640px] border-collapse text-sm",
          "[&_thead_th]:bg-slate-50 [&_thead_th]:px-3 [&_thead_th]:py-2 [&_thead_th]:text-left [&_thead_th]:text-xs [&_thead_th]:font-medium [&_thead_th]:uppercase [&_thead_th]:tracking-wide [&_thead_th]:text-slate-500",
          "dark:[&_thead_th]:bg-slate-800/40 dark:[&_thead_th]:text-slate-400",
          "[&_tbody_td]:border-t [&_tbody_td]:border-slate-200/90 [&_tbody_td]:px-3 [&_tbody_td]:py-2.5 [&_tbody_td]:align-top [&_tbody_td]:text-slate-700",
          "dark:[&_tbody_td]:border-slate-800 dark:[&_tbody_td]:text-slate-300",
          className,
        )}
        {...props}
      />
    </div>
  );
}

function AccountingEmptyTableRow({
  children,
  colSpan,
}: {
  children: ReactNode;
  colSpan: number;
}) {
  return (
    <tr>
      <td colSpan={colSpan} className="!border-t-0">
        <div className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
          {children}
        </div>
      </td>
    </tr>
  );
}

const REPORT_LIST = [
  { id: "pnl", name: "Profit & Loss Statement", category: "Financial Statements", dateType: "range" },
  { id: "balance-sheet", name: "Balance Sheet", category: "Financial Statements", dateType: "asOf" },
  { id: "trial-balance", name: "Trial Balance", category: "Financial Statements", dateType: "range" },
  { id: "day-book", name: "Day Book Ledger", category: "Financial Statements", dateType: "single" },
  { id: "cash-bank", name: "Cash & Bank Ledger", category: "Financial Statements", dateType: "range" },
  { id: "ar-ageing", name: "AR Ageing Summary", category: "Receivables & Payables", dateType: "asOf" },
  { id: "ap-ageing", name: "AP Ageing Summary", category: "Receivables & Payables", dateType: "asOf" },
  { id: "sales-reg", name: "Sales Invoice Register", category: "Registers & Journals", dateType: "range" },
  { id: "purchase-reg", name: "Purchase Bill Register", category: "Registers & Journals", dateType: "range" },
  { id: "journal-reg", name: "Journal Entry Register", category: "Registers & Journals", dateType: "range" },
  { id: "gstr1", name: "GSTR-1 (Sales Tax Return)", category: "GST Tax Return Sheets", dateType: "range" },
  { id: "gstr2b", name: "GSTR-2B (Purchase Inputs)", category: "GST Tax Return Sheets", dateType: "range" },
  { id: "gst-ledger", name: "Consolidated GST Ledger", category: "GST Tax Return Sheets", dateType: "range" },
  { id: "job-profit", name: "Job Profitability Summary", category: "Cargo Job Costing", dateType: "none" },
] as const;

function humanize(value: string) {
  return value
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function displayValue(value: unknown): string {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "number") {
    return value.toLocaleString("en-IN", { maximumFractionDigits: 2 });
  }
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "string") {
    const parsed = Date.parse(value);
    if (
      Number.isFinite(parsed) &&
      /^\d{4}-\d{2}-\d{2}(?:T|$)/.test(value)
    ) {
      return new Date(parsed).toLocaleDateString("en-IN");
    }
    return value;
  }
  return JSON.stringify(value);
}

function ObjectSummary({
  data,
  title,
}: {
  data: Record<string, any>;
  title: string;
}) {
  const scalarEntries = Object.entries(data).filter(
    ([, value]) => typeof value !== "object" || value === null,
  );
  const nestedEntries = Object.entries(data).filter(
    ([, value]) => typeof value === "object" && value !== null,
  );

  return (
    <div className="space-y-4">
      {scalarEntries.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {scalarEntries.map(([key, value]) => (
            <div key={key} className="rounded-lg border border-slate-200/90 dark:border-slate-800 px-3 py-2">
              <dt className="text-xs text-slate-500 dark:text-slate-400">{humanize(key)}</dt>
              <dd className="text-sm font-medium text-slate-900 dark:text-slate-100">{displayValue(value)}</dd>
            </div>
          ))}
        </div>
      ) : null}
      {nestedEntries.map(([key, value]) => (
        <AccountingSection
          eyebrow={title}
          title={humanize(key)}
          description={`Detailed ${humanize(key).toLowerCase()} values from the generated report.`}
          key={key}
        >
          <ReportDataView data={value} title={humanize(key)} />
        </AccountingSection>
      ))}
    </div>
  );
}

function ArrayTable({ rows }: { rows: any[] }) {
  if (rows.length === 0) {
    return (
      <AccountingTable>
        <tbody>
          <AccountingEmptyTableRow colSpan={1}>
            The report returned no rows.
          </AccountingEmptyTableRow>
        </tbody>
      </AccountingTable>
    );
  }
  const keys = Array.from(
    new Set(
      rows.flatMap((row) =>
        row && typeof row === "object" ? Object.keys(row) : ["value"],
      ),
    ),
  );

  return (
    <AccountingTable>
      <thead>
        <tr>
          {keys.map((key) => (
            <th key={key}>{humanize(key)}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, index) => (
          <tr key={row?.id || `${index}-${JSON.stringify(row)}`}>
            {keys.map((key) => {
              const value = row && typeof row === "object" ? row[key] : row;
              return (
                <td key={key}>
                  {typeof value === "object" && value !== null
                    ? displayValue(
                        Array.isArray(value)
                          ? `${value.length} record${value.length === 1 ? "" : "s"}`
                          : Object.fromEntries(
                              Object.entries(value).filter(
                                ([, item]) => typeof item !== "object",
                              ),
                            ),
                      )
                    : displayValue(value)}
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </AccountingTable>
  );
}

function ReportDataView({ data, title }: { data: any; title: string }) {
  if (Array.isArray(data)) return <ArrayTable rows={data} />;
  if (data && typeof data === "object")
    return <ObjectSummary data={data} title={title} />;
  return <AccountingAlert>{displayValue(data)}</AccountingAlert>;
}

export function ReportsClient({ partners }: { partners: any[] }) {
  void partners;
  const [selectedReportId, setSelectedReportId] = useState("pnl");
  const [fromDate, setFromDate] = useState("2026-04-01");
  const [toDate, setToDate] = useState("2026-06-30");
  const [asOfDate, setAsOfDate] = useState(
    new Date().toISOString().split("T")[0],
  );
  const [singleDate, setSingleDate] = useState(
    new Date().toISOString().split("T")[0],
  );
  const [loading, setLoading] = useState(false);
  const [reportData, setReportData] = useState<any | null>(null);
  const [error, setError] = useState<string | null>(null);
  const selectedReport =
    REPORT_LIST.find((report) => report.id === selectedReportId) ||
    REPORT_LIST[0];

  async function runReport() {
    setLoading(true);
    setError(null);
    setReportData(null);
    try {
      let result: any;
      if (selectedReportId === "pnl")
        result = await getProfitAndLossAction({ fromDate, toDate });
      else if (selectedReportId === "balance-sheet")
        result = await getBalanceSheetAction({ toDate: asOfDate });
      else if (selectedReportId === "trial-balance")
        result = await getTrialBalanceAction({
          fromDate,
          toDate,
          includeZero: true,
        });
      else if (selectedReportId === "day-book")
        result = await getDayBookAction(singleDate);
      else if (selectedReportId === "cash-bank")
        result = await getCashAndBankLedgerAction({ fromDate, toDate });
      else if (selectedReportId === "ar-ageing")
        result = await getARAgeingAction(asOfDate);
      else if (selectedReportId === "ap-ageing")
        result = await getAPAgeingAction(asOfDate);
      else if (selectedReportId === "sales-reg")
        result = await getSalesRegisterAction({ fromDate, toDate });
      else if (selectedReportId === "purchase-reg")
        result = await getPurchaseRegisterAction({ fromDate, toDate });
      else if (selectedReportId === "journal-reg")
        result = await getJournalRegisterAction({ fromDate, toDate });
      else if (selectedReportId === "gstr1")
        result = await getGSTR1SummaryAction({ fromDate, toDate });
      else if (selectedReportId === "gstr2b")
        result = await getGSTR2BSummaryAction({ fromDate, toDate });
      else if (selectedReportId === "gst-ledger")
        result = await getConsolidatedGSTLedgerAction({ fromDate, toDate });
      else result = await getJobProfitabilityAction();

      if (result?.ok) setReportData(result.data);
      else setError(result?.error || "Failed to generate report.");
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "An unexpected error occurred.",
      );
    } finally {
      setLoading(false);
    }
  }

  function exportCsv() {
    if (!reportData) return;
    let csv = "data:text/csv;charset=utf-8,";
    if (Array.isArray(reportData)) {
      if (reportData.length === 0) return alert("No data to export");
      const headers = Object.keys(reportData[0]);
      csv += `${headers.join(",")}\n`;
      for (const row of reportData) {
        csv += `${headers
          .map((header) => {
            const value = row[header];
            return typeof value === "string"
              ? `"${value.replace(/"/g, '""')}"`
              : JSON.stringify(value);
          })
          .join(",")}\n`;
      }
    } else {
      csv += "Category,Key,Value\n";
      for (const [category, item] of Object.entries(reportData)) {
        if (typeof item === "object" && item !== null) {
          for (const [key, value] of Object.entries(item)) {
            csv += `${category},${key},"${JSON.stringify(value).replace(/"/g, '""')}"\n`;
          }
        } else csv += `Summary,${category},"${item}"\n`;
      }
    }
    const link = document.createElement("a");
    link.href = encodeURI(csv);
    link.download = `${selectedReport.id}_report.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  const categories = Array.from(
    new Set(REPORT_LIST.map((report) => report.category)),
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[minmax(14rem,18rem)_minmax(0,1fr)] gap-5 items-start">
      <nav className="grid gap-1 p-2 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 h-fit" aria-label="Accounting reports">
        {categories.flatMap((category) => [
          <span className="px-2 pt-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 first:pt-1" key={`${category}-label`}>
            {category}
          </span>,
          ...REPORT_LIST.filter((report) => report.category === category).map(
            (report) => (
              <AccountingAction
                aria-pressed={selectedReportId === report.id}
                key={report.id}
                type="button"
                variant={
                  selectedReportId === report.id ? "primary" : "secondary"
                }
                onClick={() => {
                  setSelectedReportId(report.id);
                  setReportData(null);
                  setError(null);
                }}
              >
                {report.name}
              </AccountingAction>
            ),
          ),
        ])}
      </nav>

      <div className="space-y-4">
        <AccountingSection
          eyebrow={selectedReport.category}
          title={selectedReport.name}
          description="Choose the reporting period, run the live query, and export the resulting dataset."
          actions={
            reportData ? (
              <AccountingAction variant="secondary" onClick={exportCsv}>
                <Download aria-hidden="true" size={16} />
                Export CSV
              </AccountingAction>
            ) : null
          }
        >
          <div className="flex flex-wrap items-end gap-3">
            {selectedReport.dateType === "range" ? (
              <>
                <AccountingField label="From date">
                  <input
                    type="date"
                    className={fieldClass}
                    value={fromDate}
                    onChange={(event) => setFromDate(event.target.value)}
                  />
                </AccountingField>
                <AccountingField label="To date">
                  <input
                    type="date"
                    className={fieldClass}
                    value={toDate}
                    onChange={(event) => setToDate(event.target.value)}
                  />
                </AccountingField>
              </>
            ) : null}
            {selectedReport.dateType === "asOf" ? (
              <AccountingField label="As of date">
                <input
                  type="date"
                  className={fieldClass}
                  value={asOfDate}
                  onChange={(event) => setAsOfDate(event.target.value)}
                />
              </AccountingField>
            ) : null}
            {selectedReport.dateType === "single" ? (
              <AccountingField label="Report date">
                <input
                  type="date"
                  className={fieldClass}
                  value={singleDate}
                  onChange={(event) => setSingleDate(event.target.value)}
                />
              </AccountingField>
            ) : null}
            <AccountingAction disabled={loading} onClick={runReport}>
              {loading ? (
                <Loader2 aria-hidden="true" className="animate-spin" size={16} />
              ) : (
                <Play aria-hidden="true" size={16} />
              )}
              {loading ? "Generating…" : "Run report"}
            </AccountingAction>
          </div>
        </AccountingSection>

        {error ? <AccountingAlert variant="danger">{error}</AccountingAlert> : null}
        {!reportData && !loading && !error ? (
          <AccountingAlert>
            Run the report to load current accounting data.
          </AccountingAlert>
        ) : null}
        {reportData ? (
          <AccountingSection
            eyebrow="Generated report"
            title={selectedReport.name}
            description="Live data returned by the accounting reporting service."
          >
            <ReportDataView data={reportData} title={selectedReport.name} />
          </AccountingSection>
        ) : null}
      </div>
    </div>
  );
}
