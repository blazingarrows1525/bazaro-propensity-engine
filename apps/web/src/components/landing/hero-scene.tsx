"use client";

/**
 * The Signal Observatory (docs/frontend/experience-upgrade/ART_DIRECTION_V2.md): one procedural
 * object, no downloaded models, textures or HDRIs, no shadow maps or post-processing. Loaded lazily
 * by HeroVisual only when the gates pass. The canvas is decorative (aria-hidden): every word and
 * control is HTML in HeroVisual.
 */
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { AnchorProjector, CameraRig, Director, type AnchorSink } from "./observatory/camera-rig";
import { createFrameCap } from "./observatory/frame-cap";
import { cutHeight } from "./observatory/geometry";
import { StudioLight, useObservatoryMaterials } from "./observatory/materials";
import { Basket, CutOff, Plinth, Scales, SignalPaths, ValidationRing, type Live } from "./observatory/parts";
import { HOME_VIEW, STOPS } from "./observatory/stops";
import { MOTION } from "@/lib/motion";

export type { AnchorSink };

export interface HeroSceneProps {
  active: number;
  /** before the first chapter: frame the whole instrument */
  home: boolean;
  /** taken apart into its five named parts */
  open: boolean;
  paused: boolean;
  /** how often Reset was pressed */
  resets: number;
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

/** While playing, asks for frames at no more than the cap, whatever the display can do (E-05). */
function Ticker({ playing }: { playing: boolean }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    if (!playing) return;
    const due = createFrameCap(MOTION.maxFps);
    let id = requestAnimationFrame(function tick(now) {
      id = requestAnimationFrame(tick);
      if (due(now)) invalidate();
    });
    return () => cancelAnimationFrame(id);
  }, [playing, invalidate]);
  return null;
}

/**
 * Compiles every material once, in the background, on the second frame (after the studio light's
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

function Observatory({ active, home, open, paused, resets, cut, onAnchors }: Pick<HeroSceneProps, "active" | "home" | "open" | "paused" | "resets" | "cut" | "onAnchors">) {
  const mats = useObservatoryMaterials();
  const liveRef = useRef<Live>({ t: 0, e: STOPS.map((_, i) => (i === active ? 1 : 0)), open: open ? 1 : 0, cutY: cutHeight(cut) });
  return (
    <>
      <Director liveRef={liveRef} active={active} open={open} paused={paused} cut={cut} />
      <StudioLight />
      <Plinth mats={mats} liveRef={liveRef} />
      <Basket mats={mats} liveRef={liveRef} />
      <ValidationRing mats={mats} liveRef={liveRef} />
      <SignalPaths mats={mats} liveRef={liveRef} />
      <Scales mats={mats} liveRef={liveRef} />
      <CutOff mats={mats} liveRef={liveRef} />
      <CameraRig liveRef={liveRef} active={active} home={home} open={open} paused={paused} resets={resets} />
      <AnchorProjector liveRef={liveRef} onAnchors={onAnchors} />
      <Invalidate deps={[active, home, open, cut, paused, resets]} />
      <Precompile />
    </>
  );
}

export default function HeroScene({ active, home, open, paused, resets, cut, visible, onReady, onContextLost, onAnchors }: HeroSceneProps) {
  // R3F forces a context loss when the canvas unmounts; that is not a failure to report.
  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);
  const dpr: [number, number] = typeof window !== "undefined" && window.innerWidth < 1024 ? [1, 1.5] : [1, 2];
  const start = HOME_VIEW;
  return (
    <Canvas
      dpr={dpr}
      camera={{ position: [...start.position], fov: 28, near: 0.1, far: 60 }}
      gl={{ antialias: true, alpha: true, powerPreference: "default" }}
      // drawn on request: by the ticker while playing, by changes while paused, never while off screen
      frameloop={visible ? "demand" : "never"}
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
      <directionalLight position={[3.5, 6, 4.5]} intensity={1.7} color="#fff1dc" />
      <directionalLight position={[-4.5, 3, -3]} intensity={0.8} color="#dbe9f4" />
      <hemisphereLight args={["#f9f9fb", "#d8cfbf", 0.5]} />
      <Ticker playing={visible && !paused} />
      <Observatory active={active} home={home} open={open} paused={paused} resets={resets} cut={cut} onAnchors={onAnchors} />
    </Canvas>
  );
}
