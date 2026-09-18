import {
  PlaneTakeoff,
  Route,
  ShipWheel,
} from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import {
  FfAction,
  FfMetric,
  FfPage,
  FfPageHeader,
  FfPanel,
  FfPanelHeader,
  FfSectionHeading,
} from "./freight-forwarding-ui";
import { WorkspaceEmptyState } from "@/components/feedback/workspace-states";

type FreightForwardingBooking = {
  quoteId: string;
  quoteNumber: string;
  customerName: string;
  bookingNumber: string;
  status: string;
  createdAt: string;
};

export function FreightForwardingWorkspace({
  bookings = [],
}: {
  bookings?: FreightForwardingBooking[];
}) {
  return (
    <FfPage>
      <FfPageHeader
        eyebrow="Freight forwarding"
        title="Freight Forwarding"
        description="Create bookings and manage forwarding work."
        actions={
          <ButtonLink href="/freight-forwarding/create-booking" variant="inverse">
            Create Booking
          </ButtonLink>
        }
      />

      <section className="mnx-workspace-metrics" aria-label="Freight forwarding summary">
        <FfMetric
          icon={<Route size={17} aria-hidden="true" />}
          label="Active lanes"
          value={bookings.length}
          detail={bookings.length ? "Converted quotation bookings" : "No workflows configured yet"}
        />
        <FfMetric
          icon={<PlaneTakeoff size={17} aria-hidden="true" />}
          label="Air shipments"
          value={bookings.length}
          detail="Testing-phase booking placeholders"
        />
        <FfMetric
          icon={<ShipWheel size={17} aria-hidden="true" />}
          label="Ocean shipments"
          value={bookings.length}
          detail="Ready for future booking processing"
        />
      </section>

      <FfSectionHeading
        index="01"
        title="Workspace status"
        description="The booking route is now live and the module can create MBL, HBL, or linked MBL and HBL transactions from the dedicated create-booking page."
      />

      <FfPanel>
        <FfPanelHeader
          eyebrow="Starter state"
          title="Freight bookings"
          description="Approved quotation conversions appear here immediately during the testing phase, even though the full Freight Forwarding create-booking workflow is still pending."
        />
        {bookings.length === 0 ? (
          <div className="mnx-panel-state">
            <WorkspaceEmptyState
              title="No freight bookings yet"
              description="Create a booking from a customer-approved quotation to populate this starter workspace."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="border-b border-slate-200 dark:border-slate-800 text-left text-[11px] uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3">Booking</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Quotation</th>
                  <th className="px-4 py-3">Created</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {bookings.map((booking) => (
                  <tr
                    key={booking.bookingNumber}
                    className="border-b border-slate-200 dark:border-slate-800 last:border-b-0"
                  >
                    <td className="px-4 py-3 font-semibold text-slate-900 dark:text-slate-100">
                      {booking.bookingNumber}
                    </td>
                    <td className="px-4 py-3 text-slate-900 dark:text-slate-100">
                      {booking.customerName}
                    </td>
                    <td className="px-4 py-3 text-slate-500 dark:text-slate-400">
                      {booking.quoteNumber}
                    </td>
                    <td className="px-4 py-3 text-slate-500 dark:text-slate-400">
                      {booking.createdAt}
                    </td>
                    <td className="px-4 py-3 text-slate-500 dark:text-slate-400">
                      {booking.status}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <FfAction
                        disabled
                        aria-disabled="true"
                        title="Process Booking will connect to the future Freight Forwarding booking form in a later phase."
                      >
                        Process Booking
                      </FfAction>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </FfPanel>
    </FfPage>
  );
}
