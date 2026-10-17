"use client";

import type { FormEvent, MouseEvent as ReactMouseEvent } from "react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { clearStaleSessionData } from "@/lib/logout";
import {
  DEFAULT_CALLBACK_URL,
  SUCCESS_TRANSITION_MS,
} from "@/modules/auth/components/login-scene.config";
import styles from "@/modules/auth/components/animated-login.module.css";

type Mood = "idle" | "happy" | "charging" | "shy" | "error";
type SubmitState = "idle" | "loading" | "success";

const CREDENTIAL_QUERY_PARAMETERS = [
  "email",
  "password",
  "rememberMe",
] as const;
const subscribeToHydration = () => () => {};

function MonolithPetGraphic() {
  return (
    <span className={styles.petCharacter} aria-hidden="true">
      <span className={styles.energyRing} />
      <span className={styles.energyRingSecondary} />
      <svg className={styles.petSvg} viewBox="0 0 360 300">
        <g className={styles.petShell}>
          <path
            className={styles.outerShell}
            d="M98 92h164l38 30v70l-38 30H98l-38-30v-70Z"
          />
          <path
            className={styles.faceGlass}
            d="M116 116h128l24 18v46l-24 18H116l-24-18v-46Z"
          />
        </g>

        <g className={styles.leftEar}>
          <rect x="30" y="138" width="20" height="36" rx="9" />
          <path className={styles.earSignal} d="M22 138c-9 11-9 34 0 45" />
        </g>
        <g className={styles.rightEar}>
          <rect x="310" y="138" width="20" height="36" rx="9" />
          <path className={styles.earSignal} d="M338 138c9 11 9 34 0 45" />
        </g>

        <g className={styles.antenna}>
          <path d="m116 94-15-18 12-10-14-18 8-14" />
          <circle cx="109" cy="30" r="7" />
          <path
            className={styles.antennaSignal}
            d="M91 29c-7 8-7 18 0 26M79 21c-13 14-13 33 0 47"
          />
        </g>

        <g className={styles.facePatch}>
          <path
            className={styles.patchBox}
            d="M116 128h30l20 20v32h-50Z"
          />
          <g className={styles.patchEye}>
            <rect
              className={styles.crossArmA}
              x="127"
              y="150"
              width="26"
              height="8"
              rx="4"
            />
            <rect
              className={styles.crossArmB}
              x="127"
              y="150"
              width="26"
              height="8"
              rx="4"
            />
          </g>
        </g>

        <g className={styles.eyeLook}>
          <g className={styles.liveEye}>
            <rect x="221" y="146" width="12" height="20" rx="6" />
          </g>
        </g>

        <path className={styles.scanLine} d="M112 185h136" />
      </svg>
    </span>
  );
}

function wait(ms: number) {
  return new Promise<void>((resolve) => window.setTimeout(resolve, ms));
}

function getSafeCallbackUrl() {
  const requestedCallbackUrl = new URLSearchParams(window.location.search).get(
    "callbackUrl",
  );
  return requestedCallbackUrl?.startsWith("/") &&
    !requestedCallbackUrl.startsWith("//")
    ? requestedCallbackUrl
    : DEFAULT_CALLBACK_URL;
}

function getSameOriginRedirectUrl(
  url: string | null | undefined,
  fallbackUrl: string,
) {
  if (!url) return fallbackUrl;
  if (url.startsWith("/")) return url;

  try {
    const parsedUrl = new URL(url);
    return parsedUrl.origin === window.location.origin
      ? `${parsedUrl.pathname}${parsedUrl.search}${parsedUrl.hash}`
      : fallbackUrl;
  } catch {
    return fallbackUrl;
  }
}

function removeCredentialQueryParameters() {
  const url = new URL(window.location.href);
  const containedCredentials = CREDENTIAL_QUERY_PARAMETERS.some((parameter) =>
    url.searchParams.has(parameter),
  );

  if (!containedCredentials) return;

  for (const parameter of CREDENTIAL_QUERY_PARAMETERS) {
    url.searchParams.delete(parameter);
  }

  window.history.replaceState(
    window.history.state,
    "",
    `${url.pathname}${url.search}${url.hash}`,
  );
}

export function MonolithLogisticsLogin() {
  const panelRef = useRef<HTMLElement>(null);
  const petRef = useRef<HTMLSpanElement>(null);
  const shadowRef = useRef<HTMLDivElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);
  const emailInputRef = useRef<HTMLInputElement>(null);
  const passwordInputRef = useRef<HTMLInputElement>(null);
  const target = useRef({ x: 0, y: 0 });
  const current = useRef({ x: 0, y: 0 });
  const velocity = useRef({ x: 0, y: 0 });
  const passwordFocusedRef = useRef(false);
  const frame = useRef<number | null>(null);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [mood, setMood] = useState<Mood>("idle");
  const [petMessage, setPetMessage] = useState("Tap me!");
  const [message, setMessage] = useState("");
  const [submitState, setSubmitState] = useState<SubmitState>("idle");
  const [needsMfa, setNeedsMfa] = useState(false);
  const [mfaCode, setMfaCode] = useState("");
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [emailInvalid, setEmailInvalid] = useState(false);
  const [passwordInvalid, setPasswordInvalid] = useState(false);
  const [gameActive, setGameActive] = useState(false);
  const [gameTarget, setGameTarget] = useState<{ x: number; y: number } | null>(null);
  const gameRoundRef = useRef(0);
  const gameScoreRef = useRef(0);
  const gameTimeoutRef = useRef<number | null>(null);
  const hydrated = useSyncExternalStore(
    subscribeToHydration,
    () => true,
    () => false,
  );
  const busy = !hydrated || submitState !== "idle";

  useEffect(() => {
    removeCredentialQueryParameters();
    clearStaleSessionData();
  }, []);

  useEffect(() => {
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (reduceMotion) return;
    const motionScale = 1;

    const followPointer = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      if (passwordFocusedRef.current) {
        target.current = { x: -0.8, y: -0.08 };
        return;
      }

      const bounds = panelRef.current?.getBoundingClientRect();
      if (!bounds) return;

      target.current = {
        x: Math.max(
          -1,
          Math.min(1, ((event.clientX - bounds.left) / bounds.width - 0.5) * 2),
        ),
        y: Math.max(
          -1,
          Math.min(1, ((event.clientY - bounds.top) / bounds.height - 0.5) * 2),
        ),
      };
    };

    const resetPointer = (event: PointerEvent) => {
      if (event.relatedTarget === null && !passwordFocusedRef.current) {
        target.current = { x: 0, y: 0 };
      }
    };

    const animate = () => {
      velocity.current.x =
        (velocity.current.x + (target.current.x - current.current.x) * 0.055) *
        0.78;
      velocity.current.y =
        (velocity.current.y + (target.current.y - current.current.y) * 0.055) *
        0.78;
      current.current.x += velocity.current.x;
      current.current.y += velocity.current.y;

      const x = current.current.x;
      const y = current.current.y;
      const pet = petRef.current;
      const shadow = shadowRef.current;
      const glow = glowRef.current;

      if (pet) {
        pet.style.setProperty("--x", `${x * 76 * motionScale}px`);
        pet.style.setProperty("--y", `${y * 52 * motionScale}px`);
        pet.style.setProperty("--turn", `${x * 5.5 * motionScale}deg`);
        pet.style.setProperty("--skew", `${y * -2.2 * motionScale}deg`);
        const horizontalStretch =
          1 + (Math.abs(x) * 0.11 - Math.abs(y) * 0.055) * motionScale;
        const verticalStretch =
          1 + (Math.abs(y) * 0.1 - Math.abs(x) * 0.05) * motionScale;
        pet.style.setProperty("--stretch-x", `${horizontalStretch}`);
        pet.style.setProperty("--stretch-y", `${verticalStretch}`);
        pet.style.setProperty("--eye-x", `${x * 10 * motionScale}px`);
        pet.style.setProperty("--eye-y", `${y * 5 * motionScale}px`);
        pet.style.setProperty("--face-x", `${x * 2.4 * motionScale}px`);
        pet.style.setProperty("--face-y", `${y * 1.8 * motionScale}px`);
        pet.style.setProperty("--antenna-turn", `${x * -7 * motionScale}deg`);
        pet.style.setProperty("--ear-shift", `${y * 2 * motionScale}px`);
      }

      if (shadow) {
        shadow.style.transform = `translate(calc(-50% + ${x * -16}px), ${y * -6}px) scaleX(${1 - Math.abs(y) * 0.14})`;
      }

      if (glow) {
        glow.style.setProperty("--gx", `${50 + x * 40}%`);
        glow.style.setProperty("--gy", `${50 + y * 38}%`);
      }

      frame.current = window.requestAnimationFrame(animate);
    };

    window.addEventListener("pointermove", followPointer, { passive: true });
    window.addEventListener("pointerout", resetPointer, { passive: true });
    frame.current = window.requestAnimationFrame(animate);
    return () => {
      window.removeEventListener("pointermove", followPointer);
      window.removeEventListener("pointerout", resetPointer);
      if (frame.current) window.cancelAnimationFrame(frame.current);
    };
  }, []);

  const GAME_ROUNDS = 5;
  const GAME_TARGET_LIFETIME_MS = 1100;

  function clearGameTimeout() {
    if (gameTimeoutRef.current !== null) {
      window.clearTimeout(gameTimeoutRef.current);
      gameTimeoutRef.current = null;
    }
  }

  function spawnGameTarget() {
    const x = 16 + Math.random() * 68;
    const y = 22 + Math.random() * 56;
    setGameTarget({ x, y });
    setPetMessage(
      `Round ${gameRoundRef.current + 1}/${GAME_ROUNDS} · Score ${gameScoreRef.current} — tap the pulse!`,
    );
    clearGameTimeout();
    gameTimeoutRef.current = window.setTimeout(() => {
      advanceGameRound(false);
    }, GAME_TARGET_LIFETIME_MS);
  }

  function advanceGameRound(hit: boolean) {
    clearGameTimeout();
    if (hit) gameScoreRef.current += 1;
    gameRoundRef.current += 1;
    setGameTarget(null);
    if (gameRoundRef.current >= GAME_ROUNDS) {
      endGame();
      return;
    }
    gameTimeoutRef.current = window.setTimeout(spawnGameTarget, 260);
  }

  function endGame() {
    clearGameTimeout();
    setGameActive(false);
    setGameTarget(null);
    const score = gameScoreRef.current;
    const great = score >= GAME_ROUNDS - 1;
    setMood(great ? "happy" : "idle");
    setPetMessage(
      great
        ? `Signal lock ${score}/${GAME_ROUNDS}! Reflexes like a docking computer.`
        : `Signal game: ${score}/${GAME_ROUNDS}. Tap me to run it back.`,
    );
  }

  function startGame() {
    gameRoundRef.current = 0;
    gameScoreRef.current = 0;
    setGameActive(true);
    spawnGameTarget();
  }

  function hitGameTarget(event: ReactMouseEvent) {
    event.stopPropagation();
    setMood("happy");
    advanceGameRound(true);
  }

  function interactWithPet() {
    if (busy || gameActive) return;
    if (mood === "idle") {
      setMood("happy");
      setPetMessage("Beep! Good to see you.");
    } else if (mood === "happy") {
      setMood("charging");
      setPetMessage("Charging… 84%");
    } else if (mood === "charging") {
      setPetMessage("Signal game! Tap the pulse before it fades.");
      startGame();
    } else {
      setMood("idle");
      setPetMessage("Ready for another route!");
    }
  }

  // A little autonomous life: when nobody's interacting, the pet occasionally
  // glances around on its own instead of sitting perfectly still.
  useEffect(() => {
    if (mood !== "idle" || gameActive) return;
    const glanceInterval = window.setInterval(() => {
      if (passwordFocusedRef.current) return;
      const glanceX = (Math.random() - 0.5) * 1.3;
      const glanceY = (Math.random() - 0.5) * 0.6;
      target.current = { x: glanceX, y: glanceY };
      window.setTimeout(() => {
        if (!passwordFocusedRef.current) target.current = { x: 0, y: 0 };
      }, 650 + Math.random() * 400);
    }, 4800 + Math.random() * 2200);
    return () => window.clearInterval(glanceInterval);
  }, [mood, gameActive]);

  useEffect(() => clearGameTimeout, []);

  function resetSubmitState() {
    setMessage("");
    setEmailInvalid(false);
    setPasswordInvalid(false);
    if (submitState !== "idle") setSubmitState("idle");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;

    const normalizedEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setMessage("Enter a valid work email.");
      setEmailInvalid(true);
      emailInputRef.current?.focus({ preventScroll: true });
      setMood("error");
      setPetMessage("That route looks incomplete.");
      return;
    }

    if (!password) {
      setMessage("Enter your password.");
      setPasswordInvalid(true);
      passwordInputRef.current?.focus({ preventScroll: true });
      setMood("error");
      setPetMessage("The security code is missing.");
      return;
    }

    setEmailInvalid(false);
    setPasswordInvalid(false);
    setMessage("");
    setSubmitState("loading");
    setMood("charging");
    setPetMessage("Verifying your cargo route…");

    const callbackUrl = getSafeCallbackUrl();
    await runCredentialSignIn(normalizedEmail, needsMfa ? mfaCode : undefined, callbackUrl);
  }

  async function runCredentialSignIn(
    normalizedEmail: string,
    totp: string | undefined,
    callbackUrl: string,
  ) {
    let result: Awaited<ReturnType<typeof signIn>> | undefined;
    try {
      result = await signIn("credentials", {
        email: normalizedEmail,
        password,
        rememberMe: remember ? "true" : "false",
        ...(totp ? { totp } : {}),
        redirect: false,
        callbackUrl,
      });
    } catch {
      result = undefined;
    }

    const code = (result as { code?: string } | undefined)?.code ?? result?.error ?? "";

    if (code.startsWith("account_locked")) {
      const seconds = Number(code.split(":")[1]) || 60;
      const minutes = Math.ceil(seconds / 60);
      setSubmitState("idle");
      setMood("error");
      setPetMessage("Too many attempts. Cooling down.");
      setMessage(
        `Too many failed attempts. Try again in ${minutes > 1 ? `${minutes} minutes` : `${seconds}s`}.`,
      );
      return;
    }

    if (code === "mfa_required") {
      setSubmitState("idle");
      setNeedsMfa(true);
      setMood("idle");
      setPetMessage("One more step — your verification code.");
      setMessage("Enter the 6-digit code from your authenticator app, or use a passkey.");
      return;
    }
    if (code === "mfa_invalid") {
      setSubmitState("idle");
      setNeedsMfa(true);
      setMood("error");
      setMessage("That verification code was not correct. Try again.");
      return;
    }

    if (!result || result.error) {
      setSubmitState("idle");
      setEmailInvalid(true);
      setPasswordInvalid(true);
      passwordInputRef.current?.focus({ preventScroll: true });
      setMood("error");
      setPetMessage("Access denied. Please try again.");
      setMessage("Sign in failed. Check your credentials and try again.");
      return;
    }

    clearStaleSessionData();
    setSubmitState("success");
    setMood("happy");
    setPetMessage("You’re in! Let’s get moving.");
    await wait(SUCCESS_TRANSITION_MS);
    const url = (result as { url?: string | null }).url ?? null;
    window.location.replace(getSameOriginRedirectUrl(url, callbackUrl));
  }

  async function usePasskey() {
    const normalizedEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail) || !password) {
      setMessage("Enter your email and password first, then use your passkey.");
      return;
    }
    setSubmitState("loading");
    setMessage("");
    try {
      const { startAuthentication } = await import("@simplewebauthn/browser");
      const res = await fetch("/api/auth/passkey/challenge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: normalizedEmail }),
      });
      if (!res.ok) throw new Error("challenge failed");
      const options = await res.json();
      const assertion = await startAuthentication(options);
      await runCredentialSignIn(
        normalizedEmail,
        JSON.stringify({ passkey: assertion }),
        getSafeCallbackUrl(),
      );
    } catch {
      setSubmitState("idle");
      setMood("error");
      setMessage("Passkey sign-in did not complete. Try your authenticator code.");
    }
  }

  return (
    <main
      className={`${styles.loginPage} ${submitState === "success" ? styles.success : ""}`}
      data-monolith-login
    >
      <section className={styles.loginCard} aria-label="Monolith secure login">
        <aside
          ref={panelRef}
          className={styles.mascotPanel}
          aria-label="Interactive Monolith digital pet"
        >
          <div ref={glowRef} className={styles.cursorGlow} aria-hidden="true" />

          <div className={`${styles.brand} ${styles.brandLight}`}>
            <span className={styles.brandMark} aria-hidden="true">
              <i />
              <i />
            </span>
            <span>
              <strong>MONOLITH</strong>
              <small>Intelligent logistics</small>
            </span>
          </div>

          <button
            type="button"
            className={`${styles.petButton} ${styles[`mood-${mood}`]}`}
            onClick={interactWithPet}
            aria-label={`Interact with Monolith pet. ${petMessage}`}
          >
            <span ref={petRef} className={styles.petFollower}>
              <span className={styles.speechBubble} aria-live="polite">
                {petMessage}
              </span>
              <span className={styles.petRig}>
                <MonolithPetGraphic />
              </span>
            </span>
          </button>

          <div
            ref={shadowRef}
            className={styles.petShadow}
            aria-hidden="true"
          />

          {gameTarget ? (
            <button
              type="button"
              className={styles.gameTarget}
              style={{ left: `${gameTarget.x}%`, top: `${gameTarget.y}%` }}
              onClick={hitGameTarget}
              aria-label="Tap the signal"
            />
          ) : null}

          <p className={styles.petStatus}>
            <i />
            {submitState === "success"
              ? "Route cleared. Welcome aboard."
              : password
                ? "Cargo secured. Ready to dispatch."
                : email
                  ? "Route identified. Awaiting clearance."
                  : "Your cargo command center is listening."}
          </p>
        </aside>

        <section className={styles.formPanel} aria-labelledby="login-title">
          <div className={styles.formInner}>
            <div className={`${styles.mobileBrand} ${styles.brand}`}>
              <span className={styles.brandMark} aria-hidden="true">
                <i />
                <i />
              </span>
              <strong>MONOLITH</strong>
            </div>

            <div className={styles.accountIcon} aria-hidden="true">
              <span />
              <i />
            </div>

            <header className={styles.heading}>
              <p>SECURE OPERATIONS ACCESS</p>
              <h1 id="login-title">Welcome back!</h1>
              <span>Enter your login details</span>
            </header>

            <form
              className={styles.loginForm}
              method="post"
              onSubmit={handleSubmit}
              noValidate
            >
              <label className={styles.field}>
                <span>Email</span>
                <span className={styles.inputWrap}>
                  <input
                    ref={emailInputRef}
                    type="email"
                    name="email"
                    autoComplete="username"
                    inputMode="email"
                    autoFocus
                    placeholder="name@company.com"
                    value={email}
                    disabled={busy}
                    aria-invalid={emailInvalid}
                    aria-describedby={message ? "login-message" : undefined}
                    onFocus={() => {
                      target.current = { x: 0.7, y: -0.12 };
                      setMood("happy");
                      setPetMessage("I found your route!");
                    }}
                    onBlur={() => setMood("idle")}
                    onChange={(event) => {
                      const value = event.target.value;
                      setEmail(value);
                      setMood(value ? "happy" : "idle");
                      setPetMessage(
                        value.length > 12
                          ? "Route almost identified…"
                          : value
                            ? "Reading your route…"
                            : "Tap me!",
                      );
                      resetSubmitState();
                    }}
                  />
                  {email.includes("@") ? (
                    <b className={styles.valid} aria-label="Email entered">
                      ✓
                    </b>
                  ) : null}
                </span>
              </label>

              <label className={styles.field}>
                <span>Password</span>
                <span className={styles.inputWrap}>
                  <input
                    ref={passwordInputRef}
                    type={showPassword ? "text" : "password"}
                    name="password"
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    disabled={busy}
                    aria-invalid={passwordInvalid}
                    aria-describedby={
                      message
                        ? "login-message"
                        : capsLockOn
                          ? "caps-lock-warning"
                          : undefined
                    }
                    onFocus={() => {
                      passwordFocusedRef.current = true;
                      target.current = { x: -0.8, y: -0.08 };
                      setMood("shy");
                      setPetMessage("I won’t peek. Promise.");
                    }}
                    onBlur={() => {
                      passwordFocusedRef.current = false;
                      target.current = { x: 0, y: 0 };
                      setMood("idle");
                      setCapsLockOn(false);
                    }}
                    onKeyUp={(event) => {
                      setCapsLockOn(event.getModifierState("CapsLock"));
                    }}
                    onChange={(event) => {
                      setPassword(event.target.value);
                      resetSubmitState();
                    }}
                  />
                  <button
                    className={styles.visibility}
                    type="button"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    onClick={() => setShowPassword((visible) => !visible)}
                    disabled={busy}
                  >
                    {showPassword ? "●" : "◉"}
                  </button>
                </span>
                {capsLockOn ? (
                  <span id="caps-lock-warning" className={styles.capsLockWarning} role="status">
                    Caps Lock is on
                  </span>
                ) : null}
              </label>

              {needsMfa ? (
                <label className={styles.field}>
                  <span>Verification code</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={8}
                    value={mfaCode}
                    disabled={busy}
                    onChange={(event) => setMfaCode(event.target.value.trim())}
                    aria-label="Two-factor verification code"
                  />
                  <button
                    type="button"
                    className={styles.textButton}
                    disabled={busy}
                    onClick={usePasskey}
                  >
                    Use a passkey instead
                  </button>
                </label>
              ) : null}

              <div className={styles.options}>
                <label className={styles.remember}>
                  <input
                    type="checkbox"
                    checked={remember}
                    onChange={(event) => setRemember(event.target.checked)}
                    disabled={busy}
                  />
                  <span>Remember me</span>
                </label>
                <Link href="/forgot-password" className={styles.textButton}>
                  Forgot password?
                </Link>
              </div>

              <p id="login-message" className={styles.formMessage} role="alert">
                {message}
              </p>

              <button
                className={styles.loginButton}
                type="submit"
                disabled={busy}
              >
                {submitState === "loading" ? (
                  <>
                    <i className={styles.spinner} /> Verifying route…
                  </>
                ) : submitState === "success" ? (
                  <>Access granted ✓</>
                ) : (
                  <>
                    Log in <span>→</span>
                  </>
                )}
              </button>

              <div className={styles.divider}>
                <span>or</span>
              </div>

              <button
                className={styles.ssoButton}
                type="button"
                disabled={busy}
                onClick={() =>
                  void signIn("google", {
                    callbackUrl: getSafeCallbackUrl(),
                  })
                }
              >
                <svg viewBox="0 0 48 48" width="18" height="18" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M46.5 24.5c0-1.64-.15-3.22-.42-4.73H24v9.02h12.65c-.55 2.95-2.2 5.45-4.68 7.13v5.92h7.58c4.44-4.09 7-10.12 7-17.34Z"
                  />
                  <path
                    fill="#34A853"
                    d="M24 47c6.3 0 11.6-2.09 15.46-5.66l-7.58-5.92c-2.1 1.41-4.78 2.24-7.88 2.24-6.06 0-11.2-4.09-13.03-9.59H3.13v6.1A23.99 23.99 0 0 0 24 47Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M10.97 28.07A14.4 14.4 0 0 1 10.22 24c0-1.41.25-2.78.75-4.07v-6.1H3.13A23.99 23.99 0 0 0 .5 24c0 3.87.93 7.53 2.63 10.17l7.84-6.1Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M24 10.75c3.43 0 6.5 1.18 8.92 3.49l6.69-6.69C35.6 3.87 30.3 1.5 24 1.5a23.99 23.99 0 0 0-21.37 13.1l7.84 6.1C12.8 14.84 17.94 10.75 24 10.75Z"
                  />
                </svg>
                Continue with Google
              </button>

              <p className={styles.signup}>
                Don’t have access?
                <Link href="/request-access" className={styles.textButton}>
                  Request access
                </Link>
              </p>
            </form>
          </div>
        </section>
      </section>
    </main>
  );
}
