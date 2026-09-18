import Link from "next/link";
import { redirect } from "next/navigation";
import {
  AlertTriangle,
  Search,
  Users,
  Plus,
  Phone,
  Mail,
  Eye,
  Building,
  ArrowRight,
} from "lucide-react";
import { getSession } from "@/lib/auth";
import { listContacts } from "@/modules/crm/service";
import { requirePermission } from "@/lib/rbac";
import { deleteContactAction } from "@/modules/crm/actions";
import { DeleteRecordButton } from "@/modules/crm/components/delete-record-button";

interface SearchParams {
  search?: string;
}

export default async function CrmContactsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const session = await getSession();
  if (!session?.user) redirect("/login");

  const orgId = session.user.orgId;
  if (!orgId) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-10 flex flex-col items-center text-center">
        <AlertTriangle size={22} className="text-rose-500 mb-2" />
        <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">Configuration required</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Missing organisation context.</p>
      </div>
    );
  }

  try {
    await requirePermission(session.user.id, "crm.contact.manage");
  } catch {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-10 flex flex-col items-center text-center">
        <AlertTriangle size={22} className="text-amber-500 mb-2" />
        <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">Access restricted</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          You do not have permission to view CRM contacts.
        </p>
      </div>
    );
  }

  const awaitedParams = await searchParams;
  const search = awaitedParams.search || "";

  const contacts = await listContacts(orgId, { search });

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
      <div className="flex flex-col md:flex-row gap-3 items-center justify-between p-4 border-b border-slate-100 dark:border-slate-800">
        <form method="GET" className="flex flex-1 flex-col sm:flex-row gap-2 w-full">
          <div className="relative flex-1">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              name="search"
              defaultValue={search}
              placeholder="Search contacts by name, email, department..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-(--frappe-primary-soft-border) focus:border-(--frappe-primary) transition-colors"
            />
          </div>
          <button
            type="submit"
            className="py-2 px-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-sm rounded-xl transition-colors"
          >
            Search
          </button>
          {search ? (
            <Link
              href="/crm/contacts"
              className="py-2 px-3 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 text-sm font-semibold flex items-center justify-center"
            >
              Reset
            </Link>
          ) : null}
        </form>

        <div className="flex items-center gap-3 shrink-0">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Showing {contacts.length} contacts
          </span>
          <Link
            href="/crm/contacts/new"
            className="inline-flex items-center gap-1.5 py-2 px-3.5 bg-(--frappe-primary) hover:bg-(--frappe-primary-hover) text-white font-semibold text-sm rounded-xl shadow-sm transition-colors"
          >
            <Plus size={14} />
            <span>Create Contact</span>
          </Link>
        </div>
      </div>

      {contacts.length === 0 ? (
        <div className="p-10 flex flex-col items-center text-center">
          <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-2">
            <Users size={20} className="text-slate-400" />
          </div>
          <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">No active contacts found</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm">
            Create a fresh contact details record linked to an existing customer account.
          </p>
          <Link
            href="/crm/contacts/new"
            className="mt-3 inline-flex items-center gap-1.5 text-(--frappe-primary) hover:underline text-xs font-semibold"
          >
            <span>Onboard a contact</span>
            <ArrowRight size={14} />
          </Link>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800">
                <th className="text-left px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Contact Name
                </th>
                <th className="text-left px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Account (Company)
                </th>
                <th className="text-left px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Email
                </th>
                <th className="text-left px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Phone
                </th>
                <th className="text-left px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Liaison Flag
                </th>
                <th className="text-left px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Owner
                </th>
                <th className="text-right px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {contacts.map((contact) => (
                <tr
                  key={contact.id}
                  className="border-b border-slate-100 dark:border-slate-800 last:border-0 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
                >
                  <td className="px-4 py-3">
                    <Link href={`/crm/contacts/${contact.id}`} className="block font-semibold text-slate-900 dark:text-slate-100 hover:text-(--frappe-primary) transition-colors">
                      {contact.firstName ? `${contact.firstName} ` : ""}
                      {contact.lastName}
                    </Link>
                    {contact.designation ? (
                      <span className="text-xs text-slate-500 dark:text-slate-400 block mt-0.5">
                        {contact.designation}
                      </span>
                    ) : null}
                  </td>
                  <td className="p-0">
                    {contact.account ? (
                      <Link
                        href={`/crm/customers/${contact.account.id}`}
                        className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400 hover:text-(--frappe-primary) transition-colors px-4 py-3 w-full h-full"
                      >
                        <Building size={14} />
                        <span>{contact.account.name}</span>
                      </Link>
                    ) : (
                      <div className="px-4 py-3">
                        <span className="text-slate-400 italic text-xs">No account linked</span>
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {contact.email ? (
                      <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400">
                        <Mail size={13} />
                        <span>{contact.email}</span>
                      </div>
                    ) : (
                      <span className="text-slate-400 italic text-xs">No email</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {contact.phone || contact.mobile ? (
                      <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400">
                        <Phone size={13} />
                        <span>{contact.phone || contact.mobile}</span>
                      </div>
                    ) : (
                      <span className="text-slate-400 italic text-xs">No phone</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {contact.isDecisionMaker ? (
                      <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-(--frappe-primary-soft) text-(--frappe-primary-strong)">
                        DECISION MAKER
                      </span>
                    ) : (
                      <span className="text-slate-500 dark:text-slate-400 text-xs">Standard</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-400">{contact.owner.name}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <Link
                        href={`/crm/contacts/${contact.id}`}
                        className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        title="View Details"
                      >
                        <Eye size={16} />
                      </Link>
                      <DeleteRecordButton
                        recordId={contact.id}
                        deleteAction={deleteContactAction}
                        confirmMessage="Are you sure you want to delete this contact?"
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer transition-colors"
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
