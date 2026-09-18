"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { recomputeFusedAction } from "../actions";

type Result = { ok: true; message: string } | { ok: false; error: string } | null;

export function RecomputeButton({ appraisalId }: { appraisalId: string }) {
  const [state, action, pending] = useActionState<Result, FormData>(
    (_p, fd) => recomputeFusedAction(fd),
    null,
  );
  return (
    <form action={action} className="flex flex-col gap-1">
      <input type="hidden" name="appraisalId" value={appraisalId} />
      <Button type="submit" size="sm" variant="outline" disabled={pending}>
        {pending ? "Recomputing…" : "Recompute now"}
      </Button>
      {state && (
        <span className={`text-xs ${state.ok ? "text-emerald-600" : "text-red-600"}`}>
          {state.ok ? state.message : state.error}
        </span>
      )}
    </form>
  );
}
