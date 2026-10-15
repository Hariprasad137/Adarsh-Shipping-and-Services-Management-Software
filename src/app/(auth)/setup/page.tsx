"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Building2,
  LoaderCircle,
  ShieldCheck,
} from "lucide-react";
import { DemoFillButton } from "@/components/forms/development/demo-fill-button";
import { PublicActions, PublicBrand, PublicFooter, PublicHeader, PublicInset, PublicMonolithShell, PublicPanel, PublicStage, PublicStatus, PublicStatusBadge } from "@/modules/auth/components/public-workspace";
import { WorkspaceField, WorkspaceInput } from "@/components/layout/workspace";
import { getSetupDemoValues } from "@/lib/demo-fill";

export default function SetupPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [orgName, setOrgName] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(event.currentTarget);
    const body = {
      orgName: formData.get("orgName"),
      name: formData.get("name"),
      email: formData.get("email"),
      password: formData.get("password"),
    };

    try {
      const response = await fetch("/api/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(
          typeof data.error === "string" ? data.error : "Setup failed.",
        );
        setLoading(false);
        return;
      }

      router.replace("/login");
    } catch {
      setError("Setup could not reach the server. Please try again.");
      setLoading(false);
    }
  }

  function fillDemoData() {
    const demo = getSetupDemoValues();
    setOrgName(demo.orgName);
    setName(demo.name);
    setEmail(demo.email);
    setPassword(demo.password);
    setError(null);
  }

  return (
    <PublicMonolithShell data-public-route="setup">
      <PublicBrand subtitle="Organisation provisioning" />

      <PublicStage className="grid-cols-1! max-w-195 justify-self-center">
        <PublicPanel>
          <PublicHeader
            badge={<PublicStatusBadge tone="warning">One-time setup</PublicStatusBadge>}
            eyebrow="Platform foundation"
            icon={<Building2 />}
            title="Create your organisation"
            description="Provision the first organisation and its platform administrator account."
          />

          <form className="mt-7 grid gap-4.5" onSubmit={handleSubmit}>
            <div className="flex min-h-8.5 justify-end">
              <DemoFillButton disabled={loading} onClick={fillDemoData} />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <SetupField
                label="Organisation name"
                name="orgName"
                onChange={setOrgName}
                placeholder="Adarsh Shipping"
                required
                value={orgName}
              />
              <SetupField
                label="Administrator name"
                name="name"
                onChange={setName}
                placeholder="Admin"
                required
                value={name}
              />
            </div>

            <SetupField
              label="Work email"
              name="email"
              onChange={setEmail}
              type="email"
              placeholder="admin@company.com"
              required
              value={email}
            />
            <SetupField
              label="Password"
              name="password"
              onChange={setPassword}
              type="password"
              placeholder="Minimum 8 characters"
              required
              value={password}
              hint="Use at least eight characters. The server securely hashes this password before storage."
            />

            {error ? (
              <PublicStatus
                tone="danger"
                eyebrow="Setup error"
                icon={<ShieldCheck />}
                title={error}
              />
            ) : null}

            <PublicActions>
              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-1.5 py-3.5 px-4 bg-gradient-to-r from-indigo-600 via-indigo-700 to-indigo-600 hover:from-indigo-700 hover:to-indigo-800 text-white font-semibold text-sm rounded-xl shadow-lg shadow-indigo-600/25 transition-all active:scale-[0.99] disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <LoaderCircle className="size-4 animate-spin" />
                    Creating organisation
                  </>
                ) : (
                  <>
                    Create account
                    <ArrowRight className="size-4" />
                  </>
                )}
              </button>
            </PublicActions>
          </form>

          <PublicInset className="mt-4.5 flex items-center gap-2.5 text-[10px] leading-[1.55]">
            <ShieldCheck className="size-4.5 shrink-0 text-indigo-600 dark:text-indigo-400" />
            <span>
              Setup is blocked after the first platform administrator exists.
            </span>
          </PublicInset>
        </PublicPanel>
      </PublicStage>

      <PublicFooter>
        Initial provisioning creates the organisation, system roles, and
        administrator assignment in one transaction.
      </PublicFooter>
    </PublicMonolithShell>
  );
}

function SetupField({
  hint,
  label,
  name,
  onChange,
  type = "text",
  placeholder,
  required,
  value,
}: {
  hint?: string;
  label: string;
  name: string;
  onChange: (value: string) => void;
  type?: string;
  placeholder?: string;
  required?: boolean;
  value: string;
}) {
  return (
    <WorkspaceField
      htmlFor={`setup-${name}`}
      hint={hint}
      label={label}
      required={required}
    >
      <WorkspaceInput
        id={`setup-${name}`}
        name={name}
        type={type}
        placeholder={placeholder}
        required={required}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </WorkspaceField>
  );
}
