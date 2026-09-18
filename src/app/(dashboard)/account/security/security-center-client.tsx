"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import { KeyRound, ShieldCheck, ShieldAlert, RefreshCw } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  confirmMfaEnrollment,
  disableMfaAction,
  regenerateRecoveryCodesAction,
  startMfaEnrollment,
  type SecurityOverview,
} from "./mfa-actions";
import {
  beginPasskeyRegistration,
  finishPasskeyRegistration,
  removePasskey,
} from "./passkey-actions";

type Props = {
  overview: SecurityOverview;
  hasGoogleIdentity: boolean;
  passwordIsLocal: boolean;
  hasPasskey: boolean;
};

type Enroll =
  | { step: "idle" }
  | { step: "password" }
  | { step: "confirm"; secret: string; qrDataUrl: string; otpauthUri: string }
  | { step: "codes"; codes: string[] };

function RecoveryCodes({ codes }: { codes: string[] }) {
  return (
    <div className="space-y-3">
      <p className="text-sm text-slate-500 dark:text-slate-400">
        Store these somewhere safe. Each code works once. They are shown only now.
      </p>
      <pre
        className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-3 text-xs font-mono text-slate-700 dark:text-slate-200 whitespace-pre-wrap"
        aria-label="Recovery codes"
      >
        {codes.join("\n")}
      </pre>
      <Button
        variant="ghost"
        onClick={() => navigator.clipboard?.writeText(codes.join("\n"))}
      >
        Copy all
      </Button>
    </div>
  );
}

export function SecurityCenterClient({
  overview,
  hasGoogleIdentity,
  passwordIsLocal,
  hasPasskey: hasPasskeyInitial,
}: Props) {
  const [passkeyOn, setPasskeyOn] = useState(hasPasskeyInitial);
  const [passkeyPw, setPasskeyPw] = useState("");
  const [mfaOn, setMfaOn] = useState(
    overview.factors.some((f) => f.type === "totp" && f.status === "ACTIVE"),
  );
  const [codesLeft, setCodesLeft] = useState(overview.recoveryCodesRemaining);
  const [enroll, setEnroll] = useState<Enroll>({ step: "idle" });
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const run = (fn: () => Promise<void>) => {
    setError(null);
    start(async () => {
      try {
        await fn();
      } catch (e) {
        setError(e instanceof Error ? e.message : "Something went wrong.");
      }
    });
  };

  const beginEnroll = () =>
    run(async () => {
      const c = await startMfaEnrollment(password);
      setPassword("");
      setEnroll({
        step: "confirm",
        secret: c.secret,
        qrDataUrl: c.qrDataUrl,
        otpauthUri: c.otpauthUri,
      });
    });

  const finishEnroll = () =>
    run(async () => {
      const { recoveryCodes } = await confirmMfaEnrollment(otp);
      setOtp("");
      setMfaOn(true);
      setCodesLeft(recoveryCodes.length);
      setEnroll({ step: "codes", codes: recoveryCodes });
    });

  const disable = () =>
    run(async () => {
      await disableMfaAction(password);
      setPassword("");
      setMfaOn(false);
      setCodesLeft(0);
      setEnroll({ step: "idle" });
    });

  const regen = () =>
    run(async () => {
      const { recoveryCodes } = await regenerateRecoveryCodesAction(password);
      setPassword("");
      setCodesLeft(recoveryCodes.length);
      setEnroll({ step: "codes", codes: recoveryCodes });
    });

  const addPasskey = () =>
    run(async () => {
      const { startRegistration } = await import("@simplewebauthn/browser");
      const options = await beginPasskeyRegistration(passkeyPw);
      const response = await startRegistration(options);
      await finishPasskeyRegistration(response);
      setPasskeyPw("");
      setPasskeyOn(true);
    });

  const dropPasskey = () =>
    run(async () => {
      await removePasskey(passkeyPw);
      setPasskeyPw("");
      setPasskeyOn(false);
    });

  return (
    <div className="space-y-6">
      {error ? (
        <div
          role="alert"
          className="rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-500/10 px-4 py-3 text-sm text-red-700 dark:text-red-400"
        >
          {error}
        </div>
      ) : null}

      {/* ── Multi-factor authentication ─────────────────────────────────── */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            {mfaOn ? <ShieldCheck size={16} /> : <ShieldAlert size={16} />}
            Two-factor authentication (TOTP)
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {mfaOn
              ? `Enabled. ${codesLeft} recovery code${codesLeft === 1 ? "" : "s"} left.`
              : "Not enabled. Protect your account with an authenticator app."}
            {overview.orgRequiresMfa || overview.platformAdminMfaMandatory ? (
              <>
                {" "}
                <strong>
                  {overview.platformAdminMfaMandatory
                    ? "MFA is mandatory for platform administrators."
                    : "Your organisation requires MFA."}
                </strong>
              </>
            ) : null}
          </p>

          {!mfaOn && enroll.step === "idle" ? (
            <Button onClick={() => setEnroll({ step: "password" })}>
              Set up two-factor authentication
            </Button>
          ) : null}

          {!mfaOn && enroll.step === "password" ? (
            <div className="space-y-3">
              <label className="block space-y-1.5 text-sm text-slate-700 dark:text-slate-300">
                Confirm your password to continue
                <Input
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </label>
              <div className="flex items-center gap-2">
                <Button onClick={beginEnroll} disabled={pending || !password}>
                  Continue
                </Button>
                <Button variant="ghost" onClick={() => setEnroll({ step: "idle" })}>
                  Cancel
                </Button>
              </div>
            </div>
          ) : null}

          {enroll.step === "confirm" ? (
            <div className="space-y-3">
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Scan this in your authenticator app, or enter the code manually:
              </p>
              <Image
                src={enroll.qrDataUrl}
                alt="TOTP QR code"
                width={220}
                height={220}
                unoptimized
              />
              <code className="inline-block rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-1 text-xs font-mono text-slate-700 dark:text-slate-200">
                {enroll.secret}
              </code>
              <label className="block space-y-1.5 text-sm text-slate-700 dark:text-slate-300">
                Enter the 6-digit code from the app
                <Input
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                />
              </label>
              <div className="flex items-center gap-2">
                <Button onClick={finishEnroll} disabled={pending || otp.length < 6}>
                  Verify &amp; enable
                </Button>
                <Button variant="ghost" onClick={() => setEnroll({ step: "idle" })}>
                  Cancel
                </Button>
              </div>
            </div>
          ) : null}

          {enroll.step === "codes" ? (
            <>
              <RecoveryCodes codes={enroll.codes} />
              <Button variant="ghost" onClick={() => setEnroll({ step: "idle" })}>
                Done
              </Button>
            </>
          ) : null}

          {mfaOn && enroll.step === "idle" ? (
            <div className="space-y-3">
              <label className="block space-y-1.5 text-sm text-slate-700 dark:text-slate-300">
                Confirm your password for a sensitive change
                <Input
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </label>
              <div className="flex items-center gap-2">
                <Button variant="ghost" onClick={regen} disabled={pending || !password}>
                  <RefreshCw size={14} /> Regenerate recovery codes
                </Button>
                <Button variant="destructive" onClick={disable} disabled={pending || !password}>
                  Disable 2FA
                </Button>
              </div>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {/* ── Authentication methods ─────────────────────────────────────── */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <KeyRound size={16} /> Sign-in methods
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between text-sm text-slate-700 dark:text-slate-300">
            <span>Password</span>
            <span className="text-slate-500 dark:text-slate-400">
              {passwordIsLocal ? "Set" : "Not used (external identity)"}
            </span>
          </div>
          <div className="flex items-center justify-between text-sm text-slate-700 dark:text-slate-300">
            <span>Google</span>
            <span className="text-slate-500 dark:text-slate-400">
              {hasGoogleIdentity ? "Linked" : "Not linked"}
            </span>
          </div>
          <div className="flex items-center justify-between text-sm text-slate-700 dark:text-slate-300">
            <span>Passkey / security key</span>
            <span className="text-slate-500 dark:text-slate-400">
              {passkeyOn ? "Registered" : "Not registered"}
            </span>
          </div>
          <div className="space-y-3 pt-1">
            <label className="block space-y-1.5 text-sm text-slate-700 dark:text-slate-300">
              Confirm your password to add or remove a passkey
              <Input
                type="password"
                autoComplete="current-password"
                value={passkeyPw}
                onChange={(e) => setPasskeyPw(e.target.value)}
              />
            </label>
            <div className="flex items-center gap-2">
              {passkeyOn ? (
                <Button
                  variant="destructive"
                  onClick={dropPasskey}
                  disabled={pending || !passkeyPw}
                >
                  Remove passkey
                </Button>
              ) : (
                <Button onClick={addPasskey} disabled={pending || !passkeyPw}>
                  Add a passkey
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
