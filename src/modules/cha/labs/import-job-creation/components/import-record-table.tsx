"use client";

import type * as React from "react";
import { Copy, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LabEmptyTableRow, LabTable, LabTableBody, LabTableHead } from "./lab-ui";

export type ImportRecordTableColumn<T> = {
  key: string;
  label: string;
  render: (record: T) => React.ReactNode;
};

type ImportRecordTableProps<T extends { id: string }> = {
  records: T[];
  columns: ImportRecordTableColumn<T>[];
  disabled?: boolean;
  emptyMessage: string;
  onDelete: (record: T) => void;
  onDuplicate: (record: T) => void;
  onEdit: (record: T) => void;
};

export function ImportRecordTable<T extends { id: string }>({
  columns,
  disabled,
  emptyMessage,
  onDelete,
  onDuplicate,
  onEdit,
  records,
}: ImportRecordTableProps<T>) {
  return (
    <LabTable>
      <LabTableHead>
        <th>Actions</th>
        {columns.map((column) => (
          <th key={column.key}>{column.label}</th>
        ))}
      </LabTableHead>
      <LabTableBody>
        {records.length === 0 ? (
          <LabEmptyTableRow colSpan={columns.length + 1}>{emptyMessage}</LabEmptyTableRow>
        ) : (
          records.map((record) => (
            <tr key={record.id}>
              <td>
                <div className="flex gap-1.5">
                  <Button type="button" variant="outline" mode="icon" size="sm" aria-label="Edit record" disabled={disabled} onClick={() => onEdit(record)}>
                    <Pencil size={14} />
                  </Button>
                  <Button type="button" variant="outline" mode="icon" size="sm" aria-label="Duplicate record" disabled={disabled} onClick={() => onDuplicate(record)}>
                    <Copy size={14} />
                  </Button>
                  <Button type="button" variant="destructive" mode="icon" size="sm" aria-label="Delete record" disabled={disabled} onClick={() => onDelete(record)}>
                    <Trash2 size={14} />
                  </Button>
                </div>
              </td>
              {columns.map((column) => (
                <td key={column.key}>{column.render(record)}</td>
              ))}
            </tr>
          ))
        )}
      </LabTableBody>
    </LabTable>
  );
}
