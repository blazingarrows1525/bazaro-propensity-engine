"use client";

/**
 * The 3D hero: one procedural composition, no downloaded models or textures, no shadows or
 * post-processing. A slow turn while visible and a small pointer parallax on fine pointers.
 * Geometries and materials are created once and disposed on unmount.
 */
import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

const INK = "#14213d";
const PAPER = "#f4f1e8";
const BLUE = "#2a6f97";
const BLUE_TINT = "#9fc3da";
const PLUM = "#7a4f8c";
const GOLD = "#c08a2a";

function useAssets() {
  const assets = useMemo(() => {
    const strut = new THREE.BoxGeometry(1, 1, 1);
    const box = new THREE.BoxGeometry(1, 1, 1);
    const cyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 32);
    const arc = new THREE.TorusGeometry(1.55, 0.045, 12, 64, Math.PI / 2);
    const dot = new THREE.SphereGeometry(0.05, 12, 12);
    const m = (color: string, rough = 0.55, metal = 0.05) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
    const mats = { ink: m(INK, 0.4, 0.2), paper: m(PAPER), blue: m(BLUE), blueTint: m(BLUE_TINT), plum: m(PLUM), gold: m(GOLD, 0.3, 0.55) };
    return { geos: { strut, box, cyl, arc, dot }, mats };
  }, []);
  useEffect(
    () => () => {
      Object.values(assets.geos).forEach((g) => g.dispose());
      Object.values(assets.mats).forEach((m) => m.dispose());
    },
    [assets],
  );
  return assets;
}

/** An open cube frame: 12 thin struts. */
function BasketFrame({ geo, mat }: { geo: THREE.BufferGeometry; mat: THREE.Material }) {
  const s = 1.6;
  const h = s / 2;
  const t = 0.05;
  const struts: [number, number, number, number, number, number][] = [];
  for (const y of [-h, h]) for (const z of [-h, h]) struts.push([0, y, z, s + t, t, t]);
  for (const x of [-h, h]) for (const z of [-h, h]) struts.push([x, 0, z, t, s + t, t]);
  for (const x of [-h, h]) for (const y of [-h, h]) struts.push([x, y, 0, t, t, s + t]);
  return (
    <group>
      {struts.map(([x, y, z, sx, sy, sz], i) => (
        <mesh key={i} geometry={geo} material={mat} position={[x, y, z]} scale={[sx, sy, sz]} />
      ))}
    </group>
  );
}

function Composition({ reduced }: { reduced: boolean }) {
  const { geos, mats } = useAssets();
  const root = useRef<THREE.Group>(null);
  const orbit = useRef<THREE.Group>(null);
  const dots = useMemo(
    () => Array.from({ length: 16 }, (_, i) => {
      const a = (i / 16) * Math.PI * 2;
      const r = 1.9 + (i % 3) * 0.18;
      return [Math.cos(a) * r, Math.sin(i * 1.7) * 0.5, Math.sin(a) * r] as [number, number, number];
    }),
    [],
  );

  useFrame((state, delta) => {
    if (reduced) return;
    const g = root.current;
    if (g) {
      g.rotation.y += delta * 0.12;
      // low-amplitude parallax from the pointer (fine pointers only; zero on touch)
      g.rotation.x += ((state.pointer.y * 0.08) - g.rotation.x) * 0.05;
    }
    if (orbit.current) orbit.current.rotation.y -= delta * 0.08;
  });

  return (
    <group ref={root} position={[0, 0.35, 0]} rotation={[0.35, -0.6, 0]}>
      <BasketFrame geo={geos.strut} mat={mats.ink} />
      {/* unbranded products resting in and around the basket */}
      <mesh geometry={geos.box} material={mats.paper} position={[-0.35, -0.5, 0.2]} scale={[0.55, 0.55, 0.45]} />
      <mesh geometry={geos.box} material={mats.blueTint} position={[0.32, -0.42, -0.25]} scale={[0.42, 0.72, 0.38]} />
      <mesh geometry={geos.cyl} material={mats.blue} position={[0.3, -0.55, 0.38]} scale={[0.34, 0.45, 0.34]} />
      <mesh geometry={geos.box} material={mats.plum} position={[-0.3, -0.05, -0.32]} scale={[0.3, 0.42, 0.3]} />
      <mesh geometry={geos.cyl} material={mats.paper} position={[1.35, -0.72, 0.5]} scale={[0.28, 0.32, 0.28]} />
      <mesh geometry={geos.box} material={mats.blue} position={[-1.3, -0.7, -0.45]} scale={[0.36, 0.28, 0.36]} />
      {/* the outcome window: a rising quarter arc */}
      <mesh geometry={geos.arc} material={mats.gold} position={[-0.2, -0.8, 0]} rotation={[0, 0, 0]} />
      <mesh geometry={geos.dot} material={mats.gold} position={[-0.2, 0.75, 0]} scale={2.4} />
      {/* household signals */}
      <group ref={orbit}>
        {dots.map((p, i) => (
          <mesh key={i} geometry={geos.dot} material={i % 4 === 0 ? mats.plum : mats.blue} position={p} />
        ))}
      </group>
    </group>
  );
}

export default function HeroScene({ onReady, onContextLost }: { onReady: () => void; onContextLost: () => void }) {
  const reduced = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const dpr: [number, number] = typeof window !== "undefined" && window.innerWidth < 1024 ? [1, 1.5] : [1, 2];
  return (
    <Canvas
      dpr={dpr}
      camera={{ position: [0, 0.4, 4.8], fov: 38 }}
      gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
      frameloop={reduced ? "demand" : "always"}
      onCreated={({ gl }) => {
        gl.domElement.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
          onContextLost();
        });
        onReady();
      }}
      aria-hidden
    >
      <ambientLight intensity={1.1} />
      <hemisphereLight args={["#ffffff", "#d9d4c7", 0.6]} />
      <directionalLight position={[3, 4, 5]} intensity={1.6} />
      <directionalLight position={[-4, 1, -2]} intensity={0.4} color="#c9d9e6" />
      <Composition reduced={reduced} />
    </Canvas>
  );
}
