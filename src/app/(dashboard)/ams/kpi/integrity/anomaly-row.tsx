"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import {
  PerformanceTableCell,
  PerformanceTableRow,
} from "@/modules/performance/components";
import { decideAnomalyAction } from "./actions";

type Result = { ok: true; message: string } | { ok: false; error: string } | null;

export function AnomalyRow({
  flag,
}: {
  flag: {
    id: string;
    type: string;
    severity: string;
    status: string;
    employeeName: string | null;
    detail: string;
    createdAt: string;
  };
}) {
  const [state, action] = useActionState<Result, FormData>(
    (_p, fd) => decideAnomalyAction(fd),
    null,
  );

  return (
    <PerformanceTableRow>
      <PerformanceTableCell>{flag.type}</PerformanceTableCell>
      <PerformanceTableCell>{flag.severity}</PerformanceTableCell>
      <PerformanceTableCell>{flag.employeeName ?? "—"}</PerformanceTableCell>
      <PerformanceTableCell>
        <code className="text-xs">{flag.detail}</code>
      </PerformanceTableCell>
      <PerformanceTableCell>
        {flag.status}
        {state && !state.ok && <span className="block text-xs text-red-600">{state.error}</span>}
      </PerformanceTableCell>
      <PerformanceTableCell>
        {flag.status !== "CONFIRMED" && flag.status !== "DISMISSED" && (
          <div className="flex gap-2">
            <form action={action} className="inline">
              <input type="hidden" name="id" value={flag.id} />
              <input type="hidden" name="decision" value="CONFIRMED" />
              <Button type="submit" size="sm" variant="outline">Confirm</Button>
            </form>
            <form action={action} className="inline">
              <input type="hidden" name="id" value={flag.id} />
              <input type="hidden" name="decision" value="DISMISSED" />
              <Button type="submit" size="sm" variant="ghost">Dismiss</Button>
            </form>
          </div>
        )}
      </PerformanceTableCell>
    </PerformanceTableRow>
  );
}
