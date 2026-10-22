"use client";

import * as React from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Points, PointMaterial } from "@react-three/drei";
import * as THREE from "three";

/**
 * Decorative "global ops" node-sphere: a wireframe icosahedron with
 * scattered points, slowly rotating. Purely ambient — no interaction, no
 * competing with real data. Shared across module dashboards (CHA, FF, CRM,
 * HRMS, ...) with a per-module accent color so the app reads as one system
 * instead of nine different 3D experiments.
 */
function usePrefersReducedMotion() {
  const [reduced, setReduced] = React.useState(false);
  React.useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const listener = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener("change", listener);
    return () => mq.removeEventListener("change", listener);
  }, []);
  return reduced;
}

function usePageVisible() {
  const [visible, setVisible] = React.useState(true);
  React.useEffect(() => {
    const onChange = () => setVisible(!document.hidden);
    document.addEventListener("visibilitychange", onChange);
    return () => document.removeEventListener("visibilitychange", onChange);
  }, []);
  return visible;
}

function useNodePositions() {
  return React.useMemo(() => {
    const count = 220;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const vec = new THREE.Vector3().setFromSphericalCoords(
        1.6,
        Math.acos(2 * Math.random() - 1),
        Math.random() * Math.PI * 2,
      );
      positions.set([vec.x, vec.y, vec.z], i * 3);
    }
    return positions;
  }, []);
}

function RotatingRig({
  color,
  spin,
}: {
  color: string;
  spin: boolean;
}) {
  const groupRef = React.useRef<THREE.Group>(null);
  const positions = useNodePositions();

  useFrame((_state, delta) => {
    if (!spin || !groupRef.current) return;
    groupRef.current.rotation.y += delta * 0.12;
    groupRef.current.rotation.x += delta * 0.03;
  });

  return (
    <group ref={groupRef}>
      <mesh>
        <icosahedronGeometry args={[1.6, 1]} />
        <meshBasicMaterial color={color} wireframe transparent opacity={0.35} />
      </mesh>
      <Points positions={positions} stride={3}>
        <PointMaterial color={color} size={0.035} sizeAttenuation transparent opacity={0.85} />
      </Points>
    </group>
  );
}

class CanvasErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed) return null;
    return this.props.children;
  }
}

export function AmbientGlobeScene({
  accentColor = "#4f46e5",
  className,
}: {
  accentColor?: string;
  className?: string;
}) {
  const reducedMotion = usePrefersReducedMotion();
  const visible = usePageVisible();
  const spin = !reducedMotion && visible;

  return (
    <CanvasErrorBoundary>
      <div className={className} aria-hidden="true">
        <Canvas
          dpr={[1, 1.5]}
          frameloop={spin ? "always" : "demand"}
          camera={{ position: [0, 0, 4.2], fov: 40 }}
          gl={{ antialias: true, alpha: true }}
        >
          <ambientLight intensity={0.6} />
          <pointLight position={[3, 3, 3]} intensity={0.8} />
          <RotatingRig color={accentColor} spin={spin} />
        </Canvas>
      </div>
    </CanvasErrorBoundary>
  );
}
