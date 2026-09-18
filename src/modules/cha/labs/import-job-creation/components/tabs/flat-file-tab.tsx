"use client";

import { Download, FileJson, FileText, History, ShieldOff } from "lucide-react";
import {
  LabAction,
  LabAlert,
  LabCheckbox,
  LabField,
  LabInput,
  LabPanel,
  LabPanelHeader,
  LabTextarea,
} from "../lab-ui";
import { buildStructuredTestFlatFile } from "../../domain/import-job-serializer";
import { useImportJobDraft } from "../../state/import-job-draft-context";
import { ImportJobValidationSummary } from "../import-job-validation-summary";

function downloadText(filename: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function FlatFileTab() {
  const { dispatch, draft, isLocked } = useImportJobDraft();
  const options = draft.flatFileOptions;

  function generate() {
    const generatedAt = new Date().toISOString();
    const output = buildStructuredTestFlatFile(draft, generatedAt);
    dispatch({
      type: "update-flat-file",
      value: {
        lastGeneratedAt: generatedAt,
        lastChecksum: output.checksum,
        lastFlatFile: output.flatFile,
        lastJson: output.json,
        lastValidationReport: output.validationReport,
        history: [
          {
            id: `${generatedAt}-${output.checksum}`,
            generatedAt,
            checksum: output.checksum,
            validationErrorCount: output.validationReport === "No blocking validation findings." ? 0 : output.validationReport.split("\n").length,
          },
          ...options.history,
        ].slice(0, 10),
      },
    });
  }

  return (
    <div className="space-y-5">
      <LabPanel className="space-y-5">
        <LabPanelHeader
          title="Flat File Controls"
          actions={
            <>
              <LabAction disabled={isLocked} onClick={generate}>Generate</LabAction>
              <LabAction disabled={!options.lastFlatFile} variant="outline" onClick={() => downloadText("import-job-test-flat-file.txt", options.lastFlatFile, "text/plain")}>
                <FileText size={14} />
                Download TXT
              </LabAction>
              <LabAction disabled={!options.lastJson} variant="outline" onClick={() => downloadText("import-job-test-inspection.json", options.lastJson, "application/json")}>
                <FileJson size={14} />
                Download JSON
              </LabAction>
              <LabAction disabled variant="outline" title="Signing is unavailable in the lab.">
                <ShieldOff size={14} />
                Sign
              </LabAction>
              <LabAction disabled variant="outline" title="Signing tool integration is unavailable in the lab.">
                Sign Tool
              </LabAction>
              <LabAction variant="outline" onClick={() => dispatch({ type: "set-active-tab", tab: "be-main-details" })}>Cancel</LabAction>
            </>
          }
        />
        <div className="grid gap-4 md:grid-cols-3">
          <LabField label="Job selector">
            <LabInput
              disabled={isLocked}
              value={options.selectedJobNo}
              onChange={(event) => dispatch({ type: "update-flat-file", value: { selectedJobNo: event.currentTarget.value } })}
            />
          </LabField>
          <LabField label="Job Date">
            <LabInput
              disabled={isLocked}
              type="date"
              value={options.jobDate}
              onChange={(event) => dispatch({ type: "update-flat-file", value: { jobDate: event.currentTarget.value } })}
            />
          </LabField>
          <LabField label="Dummy Job">
            <LabCheckbox
              checked={options.dummyJob}
              disabled={isLocked}
              label="Dummy Job"
              onChange={(event) => dispatch({ type: "update-flat-file", value: { dummyJob: event.currentTarget.checked } })}
            />
          </LabField>
        </div>
      </LabPanel>
      <ImportJobValidationSummary draft={draft} />
      <LabAlert variant="warning">
        Real ICEGATE submission and digital signing are disabled. Generated files are test artifacts only.
      </LabAlert>
      <div className="grid gap-5 xl:grid-cols-2">
        <LabPanel>
          <LabPanelHeader title="Generated Flat File" />
          <LabTextarea readOnly rows={14} value={options.lastFlatFile || "Generate a test file to inspect the output."} />
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">Generated timestamp: {options.lastGeneratedAt || "-"} | Checksum: {options.lastChecksum || "-"}</p>
        </LabPanel>
        <LabPanel>
          <LabPanelHeader title="Validation Report" />
          <LabTextarea readOnly rows={14} value={options.lastValidationReport || "No validation report generated yet."} />
        </LabPanel>
      </div>
      <LabPanel>
        <LabPanelHeader title="History Drawer" actions={<History size={16} />} />
        {options.history.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">No generated history yet.</p>
        ) : (
          <div className="space-y-2">
            {options.history.map((entry) => (
              <div key={entry.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 py-2 text-xs text-slate-600 dark:text-slate-300">
                <span>{entry.generatedAt}</span>
                <span>Checksum {entry.checksum}</span>
                <span>{entry.validationErrorCount} validation finding(s)</span>
                <LabAction variant="outline" onClick={() => downloadText(`validation-${entry.checksum}.txt`, options.lastValidationReport, "text/plain")}>
                  <Download size={14} />
                  Report
                </LabAction>
              </div>
            ))}
          </div>
        )}
      </LabPanel>
    </div>
  );
}
