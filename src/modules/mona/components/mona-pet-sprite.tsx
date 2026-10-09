import styles from "./mona-pet.module.css";

/** Cute 3D-ish blob companion, inspired by the Codex desktop pet. */
export function MonaPetSprite({ busy, scout, aurora }: { busy: boolean; scout: boolean; aurora: boolean }) {
  const bodyId = aurora ? "monaBodyAurora" : "monaBodyClassic";
  return (
    <svg viewBox="0 0 64 64" width="56" height="56" aria-hidden="true">
      <defs>
        <radialGradient id={bodyId} cx="35%" cy="28%" r="75%">
          <stop offset="0%" stopColor={aurora ? "color-mix(in srgb, var(--mnx-info) 35%, white)" : "var(--mnx-accent-soft)"} />
          <stop offset="55%" stopColor={aurora ? "var(--mnx-info)" : "var(--mnx-accent)"} />
          <stop offset="100%" stopColor={aurora ? "var(--mnx-info-strong, var(--mnx-info))" : "var(--mnx-accent-strong, var(--mnx-accent))"} />
        </radialGradient>
        <filter id="monaSoftShadow" x="-40%" y="-20%" width="180%" height="160%">
          <feDropShadow dx="0" dy="2" stdDeviation="2" floodOpacity="0.28" />
        </filter>
      </defs>

      {scout && (
        <g className={styles.antenna} fill="none" stroke={aurora ? "var(--mnx-info)" : "var(--mnx-accent)"} strokeWidth="2.5" strokeLinecap="round">
          <path d="M22 10 L18 2" />
          <path d="M42 10 L46 2" />
          <circle cx="18" cy="2" r="2.2" fill={aurora ? "var(--mnx-info)" : "var(--mnx-accent)"} stroke="none" />
          <circle cx="46" cy="2" r="2.2" fill={aurora ? "var(--mnx-info)" : "var(--mnx-accent)"} stroke="none" />
        </g>
      )}

      <g className={styles.body} filter="url(#monaSoftShadow)">
        <path
          d="M32 6c13 0 22 8.5 22 21 0 13.5-9.5 23-22 23S10 40.5 10 27C10 14.5 19 6 32 6z"
          fill={`url(#${bodyId})`}
          stroke="var(--mnx-text-strong)"
          strokeOpacity="0.15"
        />
        <ellipse cx="23" cy="18" rx="7" ry="4.5" fill="#fff" opacity="0.35" />

        <g className={busy ? styles.eyesBusy : styles.eyes}>
          <rect x="22" y="26" width="6" height="8" rx="3" fill="var(--mnx-accent-text)" />
          <rect x="36" y="26" width="6" height="8" rx="3" fill="var(--mnx-accent-text)" />
        </g>

        {!busy && <path d="M27 42q5 4 10 0" fill="none" stroke="var(--mnx-accent-text)" strokeWidth="2.4" strokeLinecap="round" />}
      </g>
    </svg>
  );
}
