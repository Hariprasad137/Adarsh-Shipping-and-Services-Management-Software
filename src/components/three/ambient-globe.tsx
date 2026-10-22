"use client";

import dynamic from "next/dynamic";

/**
 * Drop-in, SSR-free loader for AmbientGlobeScene. Server-component pages
 * import this (not ambient-globe-scene.tsx directly) so the three.js/fiber
 * bundle only ever loads client-side, lazily.
 */
export const AmbientGlobe = dynamic(
  () => import("./ambient-globe-scene").then((mod) => mod.AmbientGlobeScene),
  { ssr: false, loading: () => null },
);
