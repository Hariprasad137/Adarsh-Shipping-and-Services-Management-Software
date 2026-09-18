/** Pixel companion artwork. Colours follow the active Monolith theme. */
export function MonaPetSprite({ busy, scout, aurora }: { busy: boolean; scout: boolean; aurora: boolean }) {
  return (
    <svg viewBox="0 0 64 72" width="112" height="126" shapeRendering="crispEdges" aria-hidden="true">
      <g fill={aurora ? "var(--mnx-info)" : "var(--mnx-accent)"} stroke="var(--mnx-text-strong)" strokeWidth="1">
        <path d="M20 8h6V4h12v4h8v4h6v8h4v20h-4v8h-8v6H20v-6h-8v-8H8V24h4v-8h8z" />
        <path d="M22 48h22v14h-4v8h-8v-8h-4v8h-8V58h2zM12 40H6v4H2v6h6v4h12v-8h-8zM48 42h8v-4h6v10h-6v6H44v-8h4z" />
      </g>
      {scout && <path d="M30 4V0h4v4M8 26H4v12h4M56 26h4v12h-4" fill="var(--mnx-accent-text)" />}
      <path d="M20 12h6V8h12v4h8v4H20z" fill="var(--mnx-accent-soft)" />
      <path d="M20 24h26v4h4v16h-4v4H20v-4h-4V28h4z" fill="var(--mnx-surface)" stroke="var(--mnx-text-strong)" />
      <g fill="var(--mnx-accent-text)">
        <path d={busy ? "M23 32h5v5h-5zM37 32h5v5h-5z" : "M23 30h3v3h3v3h-3v3h-3v-3h3v-3h-3zM36 37h8v3h-8z"} />
        <path d="M28 52h3v3h3v3h-3v3h-3v-3h3v-3h-3z" />
      </g>
    </svg>
  );
}
