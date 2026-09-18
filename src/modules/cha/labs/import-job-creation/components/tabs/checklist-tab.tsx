"use client";

import { Printer, Save } from "lucide-react";
import { LabAction, LabCheckbox, LabField, LabInput, LabPanel, LabPanelHeader } from "../lab-ui";
import { buildChecklistSummary } from "../../domain/import-job-summary";
import { useImportJobDraft } from "../../state/import-job-draft-context";
import { ImportJobSummaryCards } from "../import-job-summary-cards";

function SummaryList({ items }: { items: Record<string, string | number> }) {
  return (
    <dl className="grid gap-3 md:grid-cols-2">
      {Object.entries(items).map(([key, value]) => (
        <div key={key}>
          <dt className="text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">{key.replace(/([A-Z])/g, " $1")}</dt>
          <dd className="text-sm text-slate-800 dark:text-slate-100">{String(value || "-")}</dd>
        </div>
      ))}
    </dl>
  );
}

export function ChecklistTab() {
  const { dispatch, draft, isLocked } = useImportJobDraft();
  const summary = buildChecklistSummary(draft);

  function generatePrintView() {
    dispatch({
      type: "update-checklist",
      value: { printGeneratedAt: new Date().toISOString() },
    });
  }

  return (
    <div className="space-y-5">
      <LabPanel className="space-y-5">
        <LabPanelHeader
          title="Checklist Controls"
          actions={
            <>
              <LabAction disabled={isLocked} onClick={generatePrintView}>Generate Print View</LabAction>
              <LabAction variant="outline" onClick={() => window.print()}>
                <Printer size={14} />
                Print / Save as PDF
              </LabAction>
              <LabAction variant="outline" onClick={() => dispatch({ type: "set-active-tab", tab: "be-main-details" })}>Cancel</LabAction>
            </>
          }
        />
        <div className="grid gap-4 md:grid-cols-3">
          <LabField label="Job selector">
            <LabInput
              disabled={isLocked}
              value={draft.checklistOptions.selectedJobNo}
              onChange={(event) => dispatch({ type: "update-checklist", value: { selectedJobNo: event.currentTarget.value } })}
            />
          </LabField>
          <LabField label="Job Date">
            <LabInput
              disabled={isLocked}
              type="date"
              value={draft.checklistOptions.jobDate}
              onChange={(event) => dispatch({ type: "update-checklist", value: { jobDate: event.currentTarget.value } })}
            />
          </LabField>
          <LabField label="With Declaration">
            <LabCheckbox
              checked={draft.checklistOptions.withDeclaration}
              disabled={isLocked}
              label="With Declaration"
              onChange={(event) => dispatch({ type: "update-checklist", value: { withDeclaration: event.currentTarget.checked } })}
            />
          </LabField>
        </div>
      </LabPanel>
      <div className="print:block">
        <ImportJobSummaryCards draft={draft} />
        <div className="mt-5 grid gap-5 xl:grid-cols-3">
          <LabPanel>
            <LabPanelHeader title="Card 1" />
            <SummaryList items={summary.card1} />
          </LabPanel>
          <LabPanel>
            <LabPanelHeader title="Card 2" />
            <SummaryList items={summary.card2} />
          </LabPanel>
          <LabPanel>
            <LabPanelHeader title="Card 3" />
            <SummaryList items={summary.card3} />
          </LabPanel>
        </div>
      </div>
      {draft.checklistOptions.printGeneratedAt ? (
        <p className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
          <Save size={13} /> Print view generated at {draft.checklistOptions.printGeneratedAt}.
        </p>
      ) : null}
    </div>
  );
}
