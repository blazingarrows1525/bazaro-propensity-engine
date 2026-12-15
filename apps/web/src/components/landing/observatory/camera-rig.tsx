"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, type RefObject } from "react";
import * as THREE from "three";
import { MOTION } from "@/lib/motion";
import { cutHeight, type Vec3 } from "./geometry";
import type { Live } from "./parts";
import { clampOrbit, rigLerp, stepBack, type View } from "./rig-math";
import { DECIDE, HOME_VIEW, OPEN_VIEW, STOPS } from "./stops";

/** What the camera frames: the whole instrument, the opened one, or one stop. */
export interface Framing {
  active: number;
  home: boolean;
  open: boolean;
}

const MAX_DT = 1 / 20;
const viewOf = ({ active, home, open }: Framing): View => (open ? OPEN_VIEW : home ? HOME_VIEW : (STOPS[active] ?? STOPS[0]!).camera);

/** Scratch objects for per-frame maths (used synchronously, never stored). */
const scratch = { off: new THREE.Vector3(), sph: new THREE.Spherical(), target: new THREE.Vector3(), v: new THREE.Vector3() };

/**
 * Advances scene time (only while playing), eases per-stop emphasis, the opening and the cut-off height.
 * Mount it before the parts so their useFrame callbacks read this frame's values.
 */
export function Director({ liveRef, active, open, paused, cut }: { liveRef: RefObject<Live>; active: number; open: boolean; paused: boolean; cut: number }) {
  useFrame((state, delta) => {
    const l = liveRef.current;
    if (!l) return;
    const dt = Math.min(delta, MAX_DT);
    if (!paused) l.t += dt;
    let moving = false;
    const ease = (v: number, goal: number, rate: number) => {
      if (Math.abs(goal - v) < 1e-3) return goal;
      moving = true;
      return v + (goal - v) * (1 - Math.exp(-rate * dt));
    };
    for (let i = 0; i < l.e.length; i++) l.e[i] = ease(l.e[i]!, i === active ? 1 : 0, MOTION.emphasisRate);
    l.open = ease(l.open, open ? 1 : 0, MOTION.openRate);
    l.cutY = ease(l.cutY, cutHeight(cut), MOTION.cutRate);
    // while playing, the frame cap asks for frames; asking here too would defeat it
    if (moving && paused) state.invalidate();
  });
  return null;
}

interface RigState {
  from: View;
  to: View;
  cur: View;
  k: number;
  dur: number;
  yaw: number;
  pitch: number;
  yawGoal: number;
  pitchGoal: number;
}

function introRig(framing: Framing, instant: boolean): RigState {
  const to = viewOf(framing);
  const far = [0, 1, 2].map((i) => to.target[i]! + (to.position[i]! - to.target[i]!) * MOTION.introDistance) as unknown as Vec3;
  const from = instant ? to : { position: far, target: to.target };
  return { from, to, cur: from, k: instant ? 1 : 0, dur: MOTION.introS, yaw: 0, pitch: 0, yawGoal: 0, pitchGoal: 0 };
}

/**
 * Moves the camera between stop views (around the target, never through the object), adds the
 * visitor's drag within limits and a slow idle sway, and plays the intro unless paused.
 */
export function CameraRig({ liveRef, active, home, open, paused, resets }: Framing & { liveRef: RefObject<Live>; paused: boolean; resets: number }) {
  const get = useThree((s) => s.get);
  const rigRef = useRef<RigState | null>(null);
  const startRef = useRef({ framing: { active, home, open }, paused });

  useEffect(() => {
    const r = rigRef.current;
    if (!r) {
      rigRef.current = introRig(startRef.current.framing, startRef.current.paused);
    } else {
      // retarget from wherever the camera is now, so quick changes never snap back
      r.from = r.cur;
      r.to = viewOf({ active, home, open });
      r.k = 0;
      r.dur = MOTION.cameraMoveS;
      r.yawGoal = 0;
      r.pitchGoal = 0;
    }
    get().invalidate();
  }, [active, home, open, resets, get]);

  useEffect(() => {
    const { gl, invalidate } = get();
    const dom = gl.domElement;
    let drag: { x: number; y: number; yaw: number; pitch: number } | null = null;
    const down = (e: PointerEvent) => {
      const r = rigRef.current;
      if (!r) return;
      drag = { x: e.clientX, y: e.clientY, yaw: r.yawGoal, pitch: r.pitchGoal };
      dom.setPointerCapture?.(e.pointerId);
      dom.style.cursor = "grabbing";
    };
    const move = (e: PointerEvent) => {
      const r = rigRef.current;
      if (!drag || !r) return;
      const w = dom.clientWidth || 1;
      [r.yawGoal, r.pitchGoal] = clampOrbit(drag.yaw - ((e.clientX - drag.x) / w) * 2.2, drag.pitch + ((e.clientY - drag.y) / w) * 1.2);
      invalidate();
    };
    const up = (e: PointerEvent) => {
      if (!drag) return;
      drag = null;
      dom.style.cursor = "grab";
      if (dom.hasPointerCapture?.(e.pointerId)) dom.releasePointerCapture(e.pointerId);
    };
    dom.style.cursor = "grab";
    dom.style.touchAction = "pan-y";
    dom.addEventListener("pointerdown", down);
    dom.addEventListener("pointermove", move);
    dom.addEventListener("pointerup", up);
    dom.addEventListener("pointercancel", up);
    return () => {
      dom.removeEventListener("pointerdown", down);
      dom.removeEventListener("pointermove", move);
      dom.removeEventListener("pointerup", up);
      dom.removeEventListener("pointercancel", up);
    };
  }, [get]);

  useFrame((state, delta) => {
    const r = rigRef.current;
    const l = liveRef.current;
    if (!r || !l) return;
    const dt = Math.min(delta, MAX_DT);
    let busy = false;
    if (r.k < 1) {
      r.k = Math.min(1, r.k + dt / r.dur);
      r.cur = rigLerp(r.from, r.to, r.k);
      busy = true;
    }
    const ease = 1 - Math.exp(-6 * dt);
    if (Math.abs(r.yawGoal - r.yaw) > 1e-4 || Math.abs(r.pitchGoal - r.pitch) > 1e-4) {
      r.yaw += (r.yawGoal - r.yaw) * ease;
      r.pitch += (r.pitchGoal - r.pitch) * ease;
      busy = true;
    }
    const { off, sph, target } = scratch;
    target.set(r.cur.target[0], r.cur.target[1], r.cur.target[2]);
    off.set(r.cur.position[0], r.cur.position[1], r.cur.position[2]).sub(target);
    off.multiplyScalar(stepBack(r.cur.fit, state.size.width / Math.max(1, state.size.height)));
    sph.setFromVector3(off);
    sph.theta += r.yaw + MOTION.swayRad * Math.sin(l.t * MOTION.swayRate);
    sph.phi = THREE.MathUtils.clamp(sph.phi - r.pitch, 0.2, 1.53);
    off.setFromSpherical(sph);
    state.camera.position.copy(target).add(off);
    state.camera.lookAt(target);
    state.camera.updateMatrixWorld(); // so the part names are projected from this frame, not the last one
    if (busy && paused) state.invalidate();
  });
  return null;
}

export type AnchorPoint = { x: number; y: number; visible: boolean };
export type AnchorSink = (points: ReadonlyArray<AnchorPoint>) => void;

/** Projects the five part anchors to canvas pixels every rendered frame (one reused array, no React state). */
export function AnchorProjector({ liveRef, onAnchors }: { liveRef: RefObject<Live>; onAnchors: AnchorSink }) {
  const points = useRef<AnchorPoint[]>(STOPS.map(() => ({ x: 0, y: 0, visible: false })));
  useFrame(({ camera, size }) => {
    const { v } = scratch;
    const l = liveRef.current;
    const open = l?.open ?? 0;
    for (let i = 0; i < STOPS.length; i++) {
      const { anchor, lift } = STOPS[i]!;
      v.set(anchor[0] + lift[0] * open, (i === DECIDE && l ? l.cutY : anchor[1]) + lift[1] * open, anchor[2] + lift[2] * open).project(camera);
      const p = points.current[i]!;
      p.x = ((v.x + 1) / 2) * size.width;
      p.y = ((1 - v.y) / 2) * size.height;
      p.visible = v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1;
    }
    onAnchors(points.current);
  });
  return null;
}
