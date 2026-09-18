import Link from "next/link";
import { getSession } from "@/lib/auth";
import { createEvent, listUpcomingEvents } from "@/lib/google-calendar-client";
import { revalidatePath } from "next/cache";
import { Calendar, Users, Video } from "lucide-react";
import { cn } from "@/lib/utils";

type Meeting = Awaited<ReturnType<typeof listUpcomingEvents>>[number];

function calendarMoment(value: { dateTime: string }) {
  return (
    value.dateTime ||
    ("date" in value && typeof value.date === "string" ? value.date : "")
  );
}

function Panel({ className, ...props }: React.HTMLAttributes<HTMLElement>) {
  return (
    <section
      className={cn(
        "rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4",
        className,
      )}
      {...props}
    />
  );
}

function PanelHeader({
  eyebrow,
  title,
  description,
  icon,
}: {
  eyebrow: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  icon?: React.ReactNode;
}) {
  return (
    <header className="flex items-start justify-between gap-3">
      <div>
        <p className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
          {eyebrow}
        </p>
        <h2 className="mt-1 text-base font-semibold text-slate-900 dark:text-slate-100">{title}</h2>
        {description ? (
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{description}</p>
        ) : null}
      </div>
      {icon ? (
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-(--frappe-primary-soft) text-(--frappe-primary-strong) [&_svg]:size-4">
          {icon}
        </span>
      ) : null}
    </header>
  );
}

function Field({
  label,
  required,
  hint,
  children,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
        {label}
        {required ? <span className="ml-0.5 text-red-500">*</span> : null}
      </span>
      {children}
      {hint ? <span className="block text-xs text-slate-500 dark:text-slate-400">{hint}</span> : null}
    </label>
  );
}

const inputClass =
  "block w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-(--frappe-primary)";
const primaryButtonClass =
  "inline-flex items-center gap-1.5 rounded-lg bg-(--frappe-primary) px-3.5 py-2 text-sm font-medium text-white shadow-sm hover:bg-(--frappe-primary-hover)";

function EmptyState({
  eyebrow,
  title,
  description,
  icon,
}: {
  eyebrow: string;
  title: React.ReactNode;
  description: React.ReactNode;
  icon: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 px-4 py-8 text-center">
      <span className="flex size-10 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400 [&_svg]:size-5">
        {icon}
      </span>
      <p className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">{eyebrow}</p>
      <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{title}</h3>
      <p className="text-sm text-slate-500 dark:text-slate-400">{description}</p>
    </div>
  );
}

export default async function MeetingsPortal() {
  const session = await getSession();
  if (!session?.user) return null;

  let meetings: Meeting[] = [];
  try {
    meetings = await listUpcomingEvents({
      userId: session.user.id,
      maxResults: 10,
    });
  } catch (error) {
    console.error("[MeetingsPortal] Error loading events:", error);
  }

  async function scheduleMeetingAction(formData: FormData) {
    "use server";
    const activeSession = await getSession();
    if (!activeSession?.user) return;

    const summary = formData.get("summary") as string;
    const description = formData.get("description") as string;
    const startValue = formData.get("startAt") as string;
    const endValue = formData.get("endAt") as string;
    const attendeesValue = formData.get("attendeeEmails") as string;
    const attendeeEmails = attendeesValue
      ? attendeesValue
          .split(",")
          .map((email) => email.trim())
          .filter(Boolean)
      : [];

    if (!summary || !startValue || !endValue) return;

    try {
      await createEvent({
        userId: activeSession.user.id,
        summary,
        description: description || undefined,
        startAt: new Date(startValue),
        endAt: new Date(endValue),
        attendeeEmails,
      });
    } catch (error) {
      console.error("[MeetingsPortal] Failed to create event:", error);
    }

    revalidatePath("/communication/meetings");
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(320px,0.8fr)]">
      <Panel>
        <PanelHeader
          eyebrow="Scheduler"
          title="Schedule a meeting"
          description="Create an event and provision a Google Meet room for client or team coordination."
          icon={<Video aria-hidden="true" />}
        />
        <form action={scheduleMeetingAction} className="grid gap-5">
          <Field label="Meeting title" required>
            <input
              type="text"
              name="summary"
              placeholder="Shipping status update with Madras Steel"
              required
              className={inputClass}
            />
          </Field>
          <Field label="Description">
            <textarea
              name="description"
              placeholder="Outline the agenda, shipment details, or document issues."
              rows={4}
              className={inputClass}
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Start time (Asia/Kolkata)" required>
              <input type="datetime-local" name="startAt" required className={inputClass} />
            </Field>
            <Field label="End time (Asia/Kolkata)" required>
              <input type="datetime-local" name="endAt" required className={inputClass} />
            </Field>
          </div>
          <Field
            label="Attendees"
            hint="Use comma-separated email addresses. Invitees receive the generated Meet link."
          >
            <input
              type="text"
              name="attendeeEmails"
              placeholder="client@example.com, colleague@example.com"
              className={inputClass}
            />
          </Field>
          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" className={primaryButtonClass}>
              <Video className="size-4" aria-hidden="true" />
              Schedule and create Meet
            </button>
          </div>
        </form>
      </Panel>

      <Panel>
        <PanelHeader
          eyebrow="Calendar"
          title="Upcoming rooms"
          description="The next ten connected meetings."
          icon={<Calendar aria-hidden="true" />}
        />
        {meetings.length === 0 ? (
          <EmptyState
            eyebrow="Meetings"
            title="No upcoming meetings"
            description="Scheduled rooms will appear here."
            icon={<Video aria-hidden="true" />}
          />
        ) : (
          <div className="grid divide-y divide-slate-200 dark:divide-slate-800">
            {meetings.map((meeting) => (
              <div
                key={meeting.id}
                className="flex min-w-0 flex-wrap items-center justify-between gap-4 py-4 first:pt-0"
              >
                <div className="min-w-0">
                  <strong className="block truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {meeting.summary}
                  </strong>
                  <small className="text-xs text-slate-500 dark:text-slate-400">
                    {new Date(calendarMoment(meeting.start)).toLocaleString("en-IN", {
                      hour: "2-digit",
                      minute: "2-digit",
                      day: "2-digit",
                      month: "short",
                    })}
                  </small>
                </div>
                <span className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <Users className="size-4" aria-hidden="true" />
                  {meeting.attendees?.length ?? 0}
                </span>
                {meeting.meetLink ? (
                  <Link
                    href={meeting.meetLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-(--frappe-primary-strong) hover:underline"
                  >
                    Join
                  </Link>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </Panel>
    </div>
  );
}
