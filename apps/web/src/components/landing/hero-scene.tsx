"use client";

/**
 * The Signal Observatory (docs/frontend/visual-upgrade/3D_SCENE_STORYBOARD.md): one procedural
 * object, no downloaded models, textures or HDRIs, no shadow maps or post-processing. Loaded lazily
 * by HeroVisual only when the gates pass. The canvas is decorative (aria-hidden): every word and
 * control is HTML in HeroVisual.
 */
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { AnchorProjector, CameraRig, Director, type AnchorSink } from "./observatory/camera-rig";
import { CUT_DEFAULT, cutHeight } from "./observatory/geometry";
import { RoomLight, useObservatoryMaterials } from "./observatory/materials";
import { Basket, CutOff, Plinth, Scales, SignalPaths, ValidationRing, type Live } from "./observatory/parts";
import { STOPS } from "./observatory/stops";

export type { AnchorSink };

export interface HeroSceneProps {
  active: number;
  paused: boolean;
  /** cut-off slider position in [0, 1] */
  cut: number;
  /** false while the hero is far off-screen: the canvas stays mounted but stops rendering */
  visible: boolean;
  onReady(): void;
  onContextLost(): void;
  /** called every rendered frame with the stops' canvas positions; must not set React state */
  onAnchors: AnchorSink;
}

function Invalidate({ deps }: { deps: unknown[] }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => invalidate(), [invalidate, ...deps]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

/**
 * Compiles every material once, in the background, on the second frame (after the room light's
 * environment exists, so each program matches the one later drawn). three's compile walks invisible
 * objects too, so a part that first appears at a later stop (the history marks at Understand) no longer
 * stalls that camera move with a shader compile (A-01).
 */
function Precompile() {
  const frames = useRef(0);
  useFrame(({ gl, scene, camera }) => {
    if (++frames.current !== 2) return;
    gl.compileAsync(scene, camera).catch(() => undefined);
  });
  return null;
}

function Observatory({ active, paused, cut, onAnchors }: Pick<HeroSceneProps, "active" | "paused" | "cut" | "onAnchors">) {
  const mats = useObservatoryMaterials();
  const liveRef = useRef<Live>({ t: 0, e: STOPS.map((_, i) => (i === active ? 1 : 0)), cutY: cutHeight(CUT_DEFAULT) });
  return (
    <>
      <Director liveRef={liveRef} active={active} paused={paused} cut={cut} />
      <RoomLight />
      <Plinth mats={mats} />
      <Basket mats={mats} liveRef={liveRef} />
      <ValidationRing mats={mats} liveRef={liveRef} />
      <SignalPaths mats={mats} liveRef={liveRef} />
      <Scales mats={mats} liveRef={liveRef} />
      <CutOff mats={mats} liveRef={liveRef} />
      <CameraRig liveRef={liveRef} active={active} paused={paused} />
      <AnchorProjector liveRef={liveRef} onAnchors={onAnchors} />
      <Invalidate deps={[active, cut, paused]} />
      <Precompile />
    </>
  );
}

export default function HeroScene({ active, paused, cut, visible, onReady, onContextLost, onAnchors }: HeroSceneProps) {
  // R3F forces a context loss when the canvas unmounts; that is not a failure to report.
  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);
  const dpr: [number, number] = typeof window !== "undefined" && window.innerWidth < 1024 ? [1, 1.5] : [1, 2];
  const start = STOPS[0]!.camera;
  return (
    <Canvas
      dpr={dpr}
      camera={{ position: [...start.position], fov: 30, near: 0.1, far: 60 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      frameloop={!visible ? "never" : paused ? "demand" : "always"}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.NeutralToneMapping;
        gl.toneMappingExposure = 1;
        gl.setClearColor(0x000000, 0);
        gl.domElement.setAttribute("aria-hidden", "true");
        gl.domElement.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
          if (mountedRef.current && gl.domElement.isConnected) onContextLost();
        });
        onReady();
      }}
      aria-hidden
    >
      <directionalLight position={[3, 6, 4]} intensity={1.5} color="#fff3e2" />
      <directionalLight position={[-4, 3, -3]} intensity={0.6} color="#e3eef5" />
      <hemisphereLight args={["#f7f8fa", "#d9d3c7", 0.55]} />
      <Observatory active={active} paused={paused} cut={cut} onAnchors={onAnchors} />
    </Canvas>
  );
}
