"use client";

import {
  CrmButton,
  CrmInput,
  CrmTextarea,
} from "@/modules/crm/components/workspace/crm-workspace";

import { NativeSelect } from "@/components/ui/native-select";
import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "@/modules/notifications/client";
import { Loader2, ArrowLeft, Save } from "lucide-react";
import Link from "next/link";
import { saveJustdialConfigAction } from "@/modules/crm/actions";

interface JustdialFormProps {
  initialConfig: any;
  employees: { id: string; name: string }[];
  roles: { id: string; name: string }[];
}

const fieldClassName =
  "w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-(--frappe-primary)";

export function JustdialForm({ initialConfig, employees, roles }: JustdialFormProps) {
  const router = useRouter();
  const [isPending, setIsPending] = useState(false);
  const [hotLeadRoutingEnabled, setHotLeadRoutingEnabled] = useState<boolean>(
    initialConfig?.hotLeadRoutingEnabled || false,
  );

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsPending(true);

    const formData = new FormData(e.currentTarget);
    try {
      const res = await saveJustdialConfigAction(formData);
      if (res.ok) {
        toast.success("Justdial configuration saved successfully!");
        router.push("/crm/lead-sources");
        router.refresh();
      } else {
        toast.error(res.error || "Failed to save configuration.");
      }
    } catch (err: any) {
      toast.error(err.message || "An error occurred while saving.");
    } finally {
      setIsPending(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 shadow-sm max-w-4xl"
    >
      <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
        <div className="flex items-center gap-2">
          <Link
            href="/crm/lead-sources"
            className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <ArrowLeft className="size-4" />
          </Link>
          <h3 className="font-bold text-base text-slate-900 dark:text-slate-100">
            Configure Justdial Lead Importer
          </h3>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Dashboard URL */}
        <div className="md:col-span-2 space-y-1.5">
          <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Justdial Leads Dashboard URL
          </label>
          <CrmInput
            type="url"
            name="dashboardUrl"
            required
            defaultValue={
              initialConfig?.dashboardUrl ||
              "https://wap.justdial.com/analytics/leadsdashboard?el=0&min=1&docid=044PXX44.XX44.101103084537.I5S5&hide_header=1&old=1&source=77"
            }
            placeholder="https://wap.justdial.com/analytics/leadsdashboard?el=0&min=1&docid=..."
            className={fieldClassName}
          />
          <p className="text-[10px] text-slate-500 dark:text-slate-400">
            Provide the exact mobile leads URL visible when logged into your
            merchant portal.
          </p>
        </div>

        {/* Import Mode */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Import Trigger Mode
          </label>
          <NativeSelect
            name="importMode"
            defaultValue={initialConfig?.importMode || "MANUAL"}
            className={fieldClassName}
          >
            <option value="MANUAL">Manual Execution Only</option>
            <option value="SCHEDULED">Scheduled Automatic Sync</option>
          </NativeSelect>
        </div>

        {/* Schedule Interval */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Sync Interval (If Scheduled)
          </label>
          <NativeSelect
            name="scheduleInterval"
            defaultValue={initialConfig?.scheduleInterval || "1h"}
            className={fieldClassName}
          >
            <option value="5m">Every 5 Minutes</option>
            <option value="15m">Every 15 Minutes</option>
            <option value="30m">Every 30 Minutes</option>
            <option value="1h">Every 1 Hour</option>
          </NativeSelect>
        </div>

        {/* Max Leads per Run */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Max Leads Per Scan
          </label>
          <CrmInput
            type="number"
            name="maxLeads"
            min={5}
            max={100}
            defaultValue={initialConfig?.maxLeads || 50}
            className={fieldClassName}
          />
        </div>

        {/* Duplicate Handling */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            On Duplicate Found
          </label>
          <NativeSelect
            name="duplicateHandling"
            defaultValue={initialConfig?.duplicateHandling || "UPDATE_EXISTING"}
            className={fieldClassName}
          >
            <option value="UPDATE_EXISTING">
              Update Timeline & Last Seen (Recommended)
            </option>
            <option value="SKIP">Skip & Ignore</option>
          </NativeSelect>
        </div>

        {/* Default Owner */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Default Lead Owner
          </label>
          <NativeSelect
            name="defaultOwnerId"
            defaultValue={initialConfig?.defaultOwnerId || ""}
            className={fieldClassName}
          >
            <option value="">Select Assignee...</option>
            {employees.map((e) => (
              <option key={e.id} value={e.id}>
                {e.name}
              </option>
            ))}
          </NativeSelect>
        </div>

        {/* Default Stage */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Default Pipeline Stage
          </label>
          <NativeSelect
            name="defaultStage"
            defaultValue={initialConfig?.defaultStage || "NEW"}
            className={fieldClassName}
          >
            <option value="NEW">New Lead</option>
            <option value="CONTACTED">Contacted</option>
            <option value="QUALIFIED">Qualified</option>
          </NativeSelect>
        </div>

        {/* Sales Pool Role */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Sales Round-Robin Pool
          </label>
          <NativeSelect
            name="salesPoolRoleId"
            defaultValue={initialConfig?.salesPoolRoleId || ""}
            className={fieldClassName}
          >
            <option value="">No pool (use Default Lead Owner only)</option>
            {roles.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </NativeSelect>
          <p className="text-[10px] text-slate-500 dark:text-slate-400">
            New leads round-robin across every active user holding this
            role. Manage who holds it from Roles &amp; Permissions.
          </p>
        </div>

        {/* Hot Enquiry Routing */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Hot Enquiry Routing
          </label>
          <div className="flex items-center gap-2 py-2">
            <CrmInput
              type="checkbox"
              id="hotLeadRoutingEnabled"
              name="hotLeadRoutingEnabled"
              value="true"
              checked={hotLeadRoutingEnabled}
              onChange={(e) => setHotLeadRoutingEnabled(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-(--frappe-primary) focus:ring-0 cursor-pointer"
            />
            <label
              htmlFor="hotLeadRoutingEnabled"
              className="text-xs text-slate-600 dark:text-slate-300 select-none cursor-pointer"
            >
              Split hot enquiries to a different pool
            </label>
          </div>
          {hotLeadRoutingEnabled && (
            <NativeSelect
              name="hotLeadRoleId"
              defaultValue={initialConfig?.hotLeadRoleId || ""}
              className={fieldClassName}
            >
              <option value="">Select hot-enquiry pool role...</option>
              {roles.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </NativeSelect>
          )}
        </div>

        {/* Active Toggle */}
        <div className="md:col-span-2 flex items-center gap-2 py-2">
          <CrmInput
            type="checkbox"
            id="isActive"
            name="isActive"
            value="true"
            defaultChecked={initialConfig ? initialConfig.isActive : true}
            className="h-4 w-4 rounded border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-(--frappe-primary) focus:ring-0 cursor-pointer"
          />
          <label
            htmlFor="isActive"
            className="text-xs font-semibold text-slate-500 dark:text-slate-400 select-none cursor-pointer"
          >
            Enable importer synchronization processes
          </label>
        </div>

        {/* Cookies JSON */}
        <div className="md:col-span-2 space-y-1.5">
          <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Session Cookies JSON Array
          </label>
          <CrmTextarea
            name="cookiesJson"
            rows={8}
            defaultValue={initialConfig?.cookiesJson || ""}
            placeholder='[{"name": "MP_city", "value": "Chennai", "domain": ".justdial.com", "path": "/"}, ...]'
            className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-xs font-mono text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-(--frappe-primary) leading-relaxed"
          />
          <p className="text-[10px] text-slate-500 dark:text-slate-400">
            Paste the cookies array exported from your browser. In development,
            it defaults to Cookie.txt in the current user&apos;s Downloads
            folder if left empty.
          </p>
        </div>
      </div>

      <div className="flex justify-end gap-2 border-t border-slate-200 dark:border-slate-800 pt-5 mt-4">
        <Link
          href="/crm/lead-sources"
          className="px-4 py-2 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 rounded-lg text-sm font-semibold transition-all cursor-pointer"
        >
          Cancel
        </Link>
        <CrmButton
          type="submit"
          disabled={isPending}
          className="flex items-center gap-2 bg-(--frappe-primary) hover:bg-(--frappe-primary) disabled:opacity-50 text-white px-5 py-2 rounded-lg text-sm font-bold transition-all shadow-sm cursor-pointer"
        >
          {isPending ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Save className="size-4" />
          )}
          <span>{isPending ? "Saving..." : "Save Parameters"}</span>
        </CrmButton>
      </div>
    </form>
  );
}
