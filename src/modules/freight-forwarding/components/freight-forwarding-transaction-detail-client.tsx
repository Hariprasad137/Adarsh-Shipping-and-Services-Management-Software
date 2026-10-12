"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "@/modules/notifications/client";
import { ButtonLink } from "@/components/ui/button";
import {
  FfAction,
  FfField,
  FfPage,
  FfPageHeader,
  FfPanel,
  FfPanelHeader,
  FfSelect,
} from "./freight-forwarding-ui";
import {
  connectFreightBookingTransactionAction,
  disconnectFreightBookingTransactionAction,
  saveFreightBookingTransactionAction,
} from "@/modules/freight-forwarding/actions";
import type { FreightBookingReferenceData } from "@/modules/freight-forwarding/booking-shared";
import { FreightForwardingBookingPage } from "@/modules/freight-forwarding/components/freight-forwarding-booking-page";
import { FfWorkflowStageTracker } from "@/modules/freight-forwarding/components/ff-workflow-stage-tracker";
import { FfWorkflowStagePanel } from "@/modules/freight-forwarding/components/ff-workflow-stage-panel";
import { FfWorkflowStatusBanner } from "@/modules/freight-forwarding/components/ff-workflow-status-banner";
import type {
  FreightBookingGroup,
  FreightBookingTransaction,
} from "@/modules/freight-forwarding/service";
import type { getFfWorkflowInstance } from "@/modules/freight-forwarding/workflow-service";

type FreightForwardingTransactionDetailClientProps = {
  bookingGroups: FreightBookingGroup[];
  ffWorkflowInstance: Awaited<ReturnType<typeof getFfWorkflowInstance>>;
  reference: FreightBookingReferenceData;
  transaction: FreightBookingTransaction;
};

export function FreightForwardingTransactionDetailClient({
  bookingGroups,
  ffWorkflowInstance,
  reference,
  transaction,
}: FreightForwardingTransactionDetailClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [activeTab, setActiveTab] = useState<"DETAILS" | "WORKFLOW">("DETAILS");
  const [draft, setDraft] = useState(transaction.formData);
  const [containers, setContainers] = useState(transaction.containers);
  const [equipmentTypes, setEquipmentTypes] = useState(transaction.equipmentTypes);
  const currentBookingGroup = useMemo(
    () =>
      transaction.bookingGroupId
        ? bookingGroups.find((group) => group.bookingGroupId === transaction.bookingGroupId) || null
        : null,
    [bookingGroups, transaction.bookingGroupId],
  );
  const canSwitchDetails =
    currentBookingGroup?.bookingMode === "BOTH" &&
    Boolean(currentBookingGroup.mblTransaction) &&
    Boolean(currentBookingGroup.hblTransaction);

  async function handleSave(input: {
    accountId: string | null;
    containers: FreightBookingTransaction["containers"];
    equipmentTypes: string[];
    formData: FreightBookingTransaction["formData"];
  }) {
    const result = await saveFreightBookingTransactionAction({
      accountId: input.accountId,
      containers: input.containers,
      equipmentTypes: input.equipmentTypes,
      formData: input.formData,
      transactionId: transaction.id,
    });

    if (result.ok) {
      router.refresh();
      return { ok: true };
    }

    return { ok: false, error: result.error };
  }

  function handleConnect(bookingGroupId: string) {
    if (!bookingGroupId) {
      toast.error("Select a booking to connect first.");
      return;
    }

    startTransition(async () => {
      const result = await connectFreightBookingTransactionAction({
        bookingGroupId,
        transactionId: transaction.id,
      });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success("Transaction connected to booking.");
      router.refresh();
    });
  }

  function handleDisconnect() {
    startTransition(async () => {
      const result = await disconnectFreightBookingTransactionAction(transaction.id);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success("Transaction disconnected from booking.");
      router.refresh();
    });
  }

  function openTransactionDetail(transactionType: "MBL" | "HBL", transactionId: string) {
    router.push(`/freight-forwarding/${transactionType.toLowerCase()}/${transactionId}`);
  }

  function updateCustomerSelection(customerId: string) {
    setDraft((current) => ({
      ...current,
      bookingPartyId: customerId,
    }));
  }

  return (
    <FfPage className="ff-transaction-detail-page">
      <FfPageHeader
        eyebrow="Freight forwarding"
        title={`${transaction.transactionType} Transaction`}
        description="View and update this transaction on its own page while keeping the sidebar register as the operational list."
        actions={
          <div className="ff-booking-header-actions">
            {canSwitchDetails ? (
              <div className="ff-home-view-switch" aria-label="Transaction detail switch">
                <FfAction
                  type="button"
                  variant={transaction.transactionType === "MBL" ? "primary" : "secondary"}
                  onClick={() => {
                    if (currentBookingGroup?.mblTransaction?.id) {
                      openTransactionDetail("MBL", currentBookingGroup.mblTransaction.id);
                    }
                  }}
                >
                  MBL Details
                </FfAction>
                <FfAction
                  type="button"
                  variant={transaction.transactionType === "HBL" ? "primary" : "secondary"}
                  onClick={() => {
                    if (currentBookingGroup?.hblTransaction?.id) {
                      openTransactionDetail("HBL", currentBookingGroup.hblTransaction.id);
                    }
                  }}
                >
                  HBL Details
                </FfAction>
              </div>
            ) : null}
            <ButtonLink
              href={`/freight-forwarding/${transaction.transactionType.toLowerCase()}`}
              variant="inverse"
            >
              Back to {transaction.transactionType}
            </ButtonLink>
          </div>
        }
      />

      <div className="ff-home-view-switch" aria-label="Transaction tab switch">
        <FfAction type="button" variant={activeTab === "DETAILS" ? "primary" : "secondary"} onClick={() => setActiveTab("DETAILS")}>
          Details
        </FfAction>
        <FfAction type="button" variant={activeTab === "WORKFLOW" ? "primary" : "secondary"} onClick={() => setActiveTab("WORKFLOW")}>
          Workflow
        </FfAction>
      </div>

      {activeTab === "WORKFLOW" ? (
        ffWorkflowInstance ? (
          <>
            <FfWorkflowStatusBanner currentStage={ffWorkflowInstance.currentStage} status={ffWorkflowInstance.status} />
            <FfPanel>
              <FfPanelHeader eyebrow="Post-booking workflow" title="Import FCL stage tracker" />
              <FfWorkflowStageTracker
                currentStage={ffWorkflowInstance.currentStage}
                stageRuns={ffWorkflowInstance.stageRuns}
              />
            </FfPanel>
            <FfWorkflowStagePanel instance={ffWorkflowInstance} transactionId={transaction.id} />
          </>
        ) : (
          <FfPanel>
            <FfPanelHeader eyebrow="Post-booking workflow" title="No workflow tracker yet" />
            <p>The workflow tracker starts automatically when a booking transaction is created.</p>
          </FfPanel>
        )
      ) : null}

      {activeTab === "DETAILS" ? (
        <>
      <FfPanel>
        <FfPanelHeader
          eyebrow="Booking connection"
          title="Connect or disconnect"
          description="Standalone transactions can be linked to an existing booking group later without creating duplicates."
        />
        <div className="ff-inline-action-row ff-inline-action-row-detail">
          <FfSelect
            key={`${transaction.id}-${transaction.bookingGroupId ?? "standalone"}`}
            defaultValue={transaction.bookingGroupId || ""}
            disabled={isPending}
            onChange={(event) => handleConnect(event.currentTarget.value)}
          >
            <option value="">Select booking group</option>
            {bookingGroups.map((group) => (
              <option key={group.bookingGroupId} value={group.bookingGroupId}>
                {group.bookingGroupId.slice(0, 8).toUpperCase()} - {group.customerName}
              </option>
            ))}
          </FfSelect>
          <FfAction
            type="button"
            variant="secondary"
            disabled={isPending || !transaction.bookingGroupId}
            onClick={handleDisconnect}
          >
            Disconnect
          </FfAction>
        </div>
      </FfPanel>

      <FfPanel>
        <FfPanelHeader
          eyebrow="Customer selection"
          title="Choose booking customer"
          description="Select the customer here and the transaction details below will use the same booking party."
        />
        <div className="ff-create-booking-customer-panel">
          <FfField label="Customer" htmlFor={`ff-detail-customer-${transaction.id}`}>
            <FfSelect
              id={`ff-detail-customer-${transaction.id}`}
              value={draft.bookingPartyId}
              onChange={(event) => updateCustomerSelection(event.currentTarget.value)}
            >
              <option value="">Select customer</option>
              {reference.bookingParties.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </FfSelect>
          </FfField>
        </div>
      </FfPanel>

      <FreightForwardingBookingPage
        key={`${transaction.id}-${draft.bookingPartyId}`}
        embedded
        activeDocumentTab={transaction.transactionType}
        initialContainers={containers}
        initialDraft={draft}
        initialEquipmentTypes={equipmentTypes}
        onContainersChange={setContainers}
        onDraftChange={setDraft}
        onEquipmentTypesChange={setEquipmentTypes}
        onSave={handleSave}
        reference={reference}
        saveButtonLabel={isPending ? "Saving..." : "Save Transaction"}
      />
        </>
      ) : null}
    </FfPage>
  );
}
