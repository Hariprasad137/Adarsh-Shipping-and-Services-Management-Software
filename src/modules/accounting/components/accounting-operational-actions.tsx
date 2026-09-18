"use client";

import { Check, Loader2, RotateCcw, ShieldAlert, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type TextareaHTMLAttributes,
  useState,
} from "react";
import { toast } from "@/modules/notifications/client";
import { cn } from "@/lib/utils";
import {
  WorkspaceDialogLayer,
  type WorkspaceDialogSize,
} from "@/components/layout/workspace-dialog";

import { submitJournalEntryAction } from "@/modules/accounting/actions";
import {
  approveOperationalDocumentAction,
  approveOperationalJournalAction,
  approveOperationalPaymentAction,
  moveOperationalOutboxToReviewAction,
  rejectOperationalDocumentAction,
  rejectOperationalJournalAction,
  rejectOperationalPaymentAction,
  retryOperationalOutboxAction,
  reverseOperationalDocumentAction,
  reverseOperationalPaymentAction,
} from "@/modules/accounting/operational-actions";

const fieldClass =
  "w-full rounded-lg border border-slate-200/90 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 disabled:opacity-60 disabled:cursor-not-allowed";

function AccountingField({
  children,
  label,
  required,
}: {
  children: ReactNode;
  label?: ReactNode;
  required?: boolean;
}) {
  return (
    <div className="space-y-1">
      {label ? (
        <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
          {label}
          {required ? <span aria-hidden="true"> *</span> : null}
        </label>
      ) : null}
      {children}
    </div>
  );
}

function AccountingInput({
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(fieldClass, className)} {...props} />;
}

function AccountingTextarea({
  className,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(fieldClass, className)} {...props} />;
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

function AccountingActionLink({
  children,
  href,
  variant = "secondary",
}: {
  children: ReactNode;
  href: string;
  variant?: "primary" | "secondary";
}) {
  const tone =
    variant === "primary"
      ? "bg-(--frappe-primary) text-white hover:bg-(--frappe-primary-hover)"
      : "border border-slate-200/90 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800";
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium",
        tone,
      )}
    >
      <span className="whitespace-nowrap">{children}</span>
    </Link>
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
      className={cn(
        "flex items-start gap-2 rounded-xl border px-4 py-3 text-sm",
        tone[variant] ?? tone.info,
      )}
    >
      {children}
    </div>
  );
}

function AccountingDialog({
  children,
  description,
  footer,
  onClose,
  open,
  size,
  title,
}: {
  children: ReactNode;
  description?: ReactNode;
  footer?: ReactNode;
  onClose: () => void;
  open: boolean;
  size?: WorkspaceDialogSize;
  title: ReactNode;
}) {
  return (
    <WorkspaceDialogLayer open={open} onClose={onClose} size={size}>
      <div className="flex max-h-[85vh] flex-col">
        <div className="border-b border-slate-200/90 dark:border-slate-800 px-6 py-4">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            {title}
          </h2>
          {description ? (
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {description}
            </p>
          ) : null}
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
        {footer ? (
          <div className="flex items-center justify-end gap-2 border-t border-slate-200/90 dark:border-slate-800 px-6 py-4">
            {footer}
          </div>
        ) : null}
      </div>
    </WorkspaceDialogLayer>
  );
}

export function AccountingJournalApprovalAction({
  expectedVersion,
  id,
}: {
  expectedVersion: number;
  id: string;
}) {
  const router = useRouter();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [pending, setPending] = useState(false);

  async function approve() {
    setPending(true);
    const result = await approveOperationalJournalAction(id, expectedVersion);
    setPending(false);
    if (!result.ok) {
      toast.error(result.error);
      if (result.code === "STALE_STATE") router.refresh();
      return;
    }
    toast.success("Journal approved and posted through the canonical engine.");
    router.push(`/accounting/journal-entries/${result.data?.id}`);
    router.refresh();
  }

  async function reject(event: React.FormEvent) {
    event.preventDefault();
    if (reason.trim().length < 8) {
      toast.error("Enter a reason of at least 8 characters.");
      return;
    }
    setPending(true);
    const result = await rejectOperationalJournalAction(id, expectedVersion, reason);
    setPending(false);
    if (!result.ok) {
      toast.error(result.error);
      if (result.code === "STALE_STATE") router.refresh();
      return;
    }
    toast.success("Journal rejected and marked as cancelled.");
    setDialogOpen(false);
    setReason("");
    router.refresh();
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <AccountingAction disabled={pending} onClick={approve}>
          {pending ? (
            <Loader2 aria-hidden="true" className="animate-spin" size={16} />
          ) : (
            <Check aria-hidden="true" size={16} />
          )}
          Approve and post
        </AccountingAction>
        <AccountingAction
          disabled={pending}
          onClick={() => setDialogOpen(true)}
          variant="destructive"
        >
          <X aria-hidden="true" size={16} />
          Reject
        </AccountingAction>
      </div>
      <AccountingDialog
        open={dialogOpen}
        onClose={() => {
          if (!pending) setDialogOpen(false);
        }}
        title="Reject submitted journal"
        description="Rejecting a submitted manual journal cancels that submitted version and preserves the audit trail."
        footer={
          <>
            <AccountingAction
              disabled={pending}
              onClick={() => setDialogOpen(false)}
              type="button"
              variant="secondary"
            >
              Keep submitted journal
            </AccountingAction>
            <AccountingAction
              disabled={pending || reason.trim().length < 8}
              form="accounting-journal-reject"
              type="submit"
              variant="destructive"
            >
              {pending ? (
                <Loader2 aria-hidden="true" className="animate-spin" size={16} />
              ) : null}
              Reject journal
            </AccountingAction>
          </>
        }
      >
        <form
          className="space-y-4"
          id="accounting-journal-reject"
          onSubmit={reject}
        >
          <AccountingAlert variant="warning">
            <ShieldAlert aria-hidden="true" size={16} /> This rejection is safe
            only for the current submitted version and will fail if another user
            already acted on it.
          </AccountingAlert>
          <AccountingField label="Rejection reason" required>
            <AccountingTextarea
              autoFocus
              maxLength={500}
              minLength={8}
              required
              value={reason}
              onChange={(event) => setReason(event.target.value)}
            />
          </AccountingField>
        </form>
      </AccountingDialog>
    </>
  );
}

export function AccountingJournalDraftActions({
  editHref,
  expectedVersion,
  id,
}: {
  editHref: string;
  expectedVersion: number;
  id: string;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function submit() {
    setPending(true);
    const result = await submitJournalEntryAction(id, expectedVersion);
    setPending(false);
    if (!result.ok) {
      toast.error(result.error);
      router.refresh();
      return;
    }
    toast.success("Journal submitted for independent approval.");
    router.refresh();
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <AccountingActionLink href={editHref} variant="secondary">
        Edit draft
      </AccountingActionLink>
      <AccountingAction disabled={pending} onClick={submit}>
        {pending ? (
          <Loader2 aria-hidden="true" className="animate-spin" size={16} />
        ) : (
          <Check aria-hidden="true" size={16} />
        )}
        Submit for approval
      </AccountingAction>
    </div>
  );
}

type FinancialActionProps = {
  id: string;
  expectedVersion: number;
  kind: "document" | "payment";
  canApprove?: boolean;
  canReverse?: boolean;
};

export function AccountingFinancialActions({
  canApprove = false,
  canReverse = false,
  expectedVersion,
  id,
  kind,
}: FinancialActionProps) {
  const router = useRouter();
  const [dialog, setDialog] = useState<"reject" | "reverse" | null>(null);
  const [reason, setReason] = useState("");
  const [pending, setPending] = useState(false);

  async function approve() {
    setPending(true);
    const result =
      kind === "document"
        ? await approveOperationalDocumentAction(id, expectedVersion)
        : await approveOperationalPaymentAction(id, expectedVersion);
    setPending(false);
    if (!result.ok) {
      toast.error(result.error);
      if (result.code === "STALE_STATE") router.refresh();
      return;
    }
    toast.success("Approved and posted through the canonical Accounting engine.");
    router.refresh();
  }

  async function submitReasonedAction(event: React.FormEvent) {
    event.preventDefault();
    if (reason.trim().length < 8) {
      toast.error("Enter a reason of at least 8 characters.");
      return;
    }
    setPending(true);
    const result =
      dialog === "reject"
        ? kind === "document"
          ? await rejectOperationalDocumentAction(id, expectedVersion, reason)
          : await rejectOperationalPaymentAction(id, expectedVersion, reason)
        : kind === "document"
          ? await reverseOperationalDocumentAction(id, expectedVersion, reason)
          : await reverseOperationalPaymentAction(id, expectedVersion, reason);
    setPending(false);
    if (!result.ok) {
      toast.error(result.error);
      if (result.code === "STALE_STATE") router.refresh();
      return;
    }
    toast.success(
      dialog === "reject"
        ? "The prepared record was rejected with an audit reason."
        : "A linked canonical reversal was created.",
    );
    setDialog(null);
    setReason("");
    router.refresh();
  }

  if (!canApprove && !canReverse) return null;

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        {canApprove ? (
          <>
            <AccountingAction disabled={pending} onClick={approve}>
              {pending ? (
                <Loader2 aria-hidden="true" className="animate-spin" size={16} />
              ) : (
                <Check aria-hidden="true" size={16} />
              )}
              Approve and post
            </AccountingAction>
            <AccountingAction
              disabled={pending}
              onClick={() => setDialog("reject")}
              variant="destructive"
            >
              <X aria-hidden="true" size={16} />
              Reject
            </AccountingAction>
          </>
        ) : null}
        {canReverse ? (
          <AccountingAction
            disabled={pending}
            onClick={() => setDialog("reverse")}
            variant="destructive"
          >
            <RotateCcw aria-hidden="true" size={16} />
            Reverse
          </AccountingAction>
        ) : null}
      </div>

      <AccountingDialog
        open={dialog !== null}
        onClose={() => {
          if (!pending) setDialog(null);
        }}
        title={dialog === "reject" ? "Reject prepared record" : "Create reversal"}
        description={
          dialog === "reject"
            ? "Rejection is terminal for this prepared version and is recorded in the audit history."
            : "The posted record stays immutable. Accounting creates an opposite linked journal in the permitted period."
        }
        footer={
          <>
            <AccountingAction
              disabled={pending}
              onClick={() => setDialog(null)}
              type="button"
              variant="secondary"
            >
              Keep current state
            </AccountingAction>
            <AccountingAction
              disabled={pending || reason.trim().length < 8}
              form="accounting-reasoned-action"
              type="submit"
              variant="destructive"
            >
              {pending ? (
                <Loader2 aria-hidden="true" className="animate-spin" size={16} />
              ) : null}
              {dialog === "reject" ? "Reject record" : "Create reversal"}
            </AccountingAction>
          </>
        }
      >
        <form
          className="space-y-4"
          id="accounting-reasoned-action"
          onSubmit={submitReasonedAction}
        >
          <AccountingAlert variant="warning">
            <ShieldAlert aria-hidden="true" size={16} /> This action uses the
            current row version. If another user has acted, it will fail safely.
          </AccountingAlert>
          <AccountingField
            label={dialog === "reject" ? "Rejection reason" : "Reversal reason"}
            required
          >
            <AccountingTextarea
              autoFocus
              maxLength={500}
              minLength={8}
              required
              value={reason}
              onChange={(event) => setReason(event.target.value)}
            />
          </AccountingField>
        </form>
      </AccountingDialog>
    </>
  );
}

export function AccountingOutboxActions({
  canMoveToReview,
  canRetry,
  expectedVersion,
  id,
}: {
  canMoveToReview: boolean;
  canRetry: boolean;
  expectedVersion: number;
  id: string;
}) {
  const router = useRouter();
  const [dialog, setDialog] = useState<"retry" | "review" | null>(null);
  const [reasonCode, setReasonCode] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const code = reasonCode.trim().toUpperCase().replace(/[^A-Z0-9_]/g, "_");
    if (!/^[A-Z][A-Z0-9_]{2,63}$/.test(code)) {
      toast.error("Use a stable reason code such as REVIEWED_FOR_RETRY.");
      return;
    }
    setPending(true);
    const result =
      dialog === "retry"
        ? await retryOperationalOutboxAction(id, expectedVersion, code)
        : await moveOperationalOutboxToReviewAction(id, expectedVersion, code);
    setPending(false);
    if (!result.ok) {
      toast.error(result.error);
      if (result.code === "STALE_STATE") router.refresh();
      return;
    }
    toast.success(
      dialog === "retry"
        ? "The event is eligible for a guarded retry."
        : "The event was moved to manual review.",
    );
    setDialog(null);
    setReasonCode("");
    router.refresh();
  }

  if (!canRetry && !canMoveToReview) return null;
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        {canRetry ? (
          <AccountingAction
            onClick={() => setDialog("retry")}
            type="button"
          >
            Retry
          </AccountingAction>
        ) : null}
        {canMoveToReview ? (
          <AccountingAction
            onClick={() => setDialog("review")}
            type="button"
            variant="secondary"
          >
            Review
          </AccountingAction>
        ) : null}
      </div>
      <AccountingDialog
        open={dialog !== null}
        onClose={() => {
          if (!pending) setDialog(null);
        }}
        title={dialog === "retry" ? "Retry outbox event" : "Move to manual review"}
        description="Payloads are immutable. This action records a reason and changes only the canonical operational state."
        footer={
          <>
            <AccountingAction
              disabled={pending}
              onClick={() => setDialog(null)}
              type="button"
              variant="secondary"
            >
              Cancel
            </AccountingAction>
            <AccountingAction
              disabled={pending}
              form="accounting-outbox-action"
              type="submit"
            >
              {pending ? (
                <Loader2 aria-hidden="true" className="animate-spin" size={16} />
              ) : null}
              Confirm
            </AccountingAction>
          </>
        }
      >
        <form
          className="space-y-4"
          id="accounting-outbox-action"
          onSubmit={submit}
        >
          <AccountingField label="Reason code" required>
            <AccountingInput
              autoFocus
              maxLength={64}
              placeholder="REVIEWED_FOR_RETRY"
              required
              value={reasonCode}
              onChange={(event) => setReasonCode(event.target.value)}
            />
          </AccountingField>
        </form>
      </AccountingDialog>
    </>
  );
}
