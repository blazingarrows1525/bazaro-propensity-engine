"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, type RefObject } from "react";
import * as THREE from "three";
import { MOTION } from "@/lib/motion";
import { CUT_DEFAULT, cutHeight, type Vec3 } from "./geometry";
import type { Live } from "./parts";
import { clampOrbit, rigLerp, type View } from "./rig-math";
import { DECIDE, STOPS } from "./stops";

const MAX_DT = 1 / 20;
const viewOf = (i: number): View => {
  const s = STOPS[i] ?? STOPS[0]!;
  return { position: s.camera.position, target: s.camera.target };
};

/** Scratch objects for per-frame maths (used synchronously, never stored). */
const scratch = { off: new THREE.Vector3(), sph: new THREE.Spherical(), target: new THREE.Vector3(), v: new THREE.Vector3() };

/**
 * Advances scene time (only while playing), eases per-stop emphasis and sets the cut-off height.
 * Mount it before the parts so their useFrame callbacks read this frame's values.
 */
export function Director({ liveRef, active, paused, cut }: { liveRef: RefObject<Live>; active: number; paused: boolean; cut: number }) {
  useFrame((state, delta) => {
    const l = liveRef.current;
    if (!l) return;
    const dt = Math.min(delta, MAX_DT);
    if (!paused) l.t += dt;
    let moving = false;
    l.e = l.e.map((v, i) => {
      const goal = i === active ? 1 : 0;
      if (Math.abs(goal - v) < 1e-3) return goal;
      moving = true;
      return v + (goal - v) * (1 - Math.exp(-MOTION.emphasisRate * dt));
    });
    // Until the visitor moves the slider, the Decide stop sweeps the plane gently ("how far down").
    const sweep = cut === CUT_DEFAULT ? (l.e[DECIDE] ?? 0) * (0.5 - 0.5 * Math.cos(l.t * MOTION.cutSweepRate)) * MOTION.cutSweep : 0;
    l.cutY = cutHeight(cut) - sweep;
    if (moving) state.invalidate();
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

function introRig(active: number, instant: boolean): RigState {
  const to = viewOf(active);
  const far = [0, 1, 2].map((i) => to.target[i]! + (to.position[i]! - to.target[i]!) * MOTION.introDistance) as unknown as Vec3;
  const from = instant ? to : { position: far, target: to.target };
  return { from, to, cur: from, k: instant ? 1 : 0, dur: MOTION.introS, yaw: 0, pitch: 0, yawGoal: 0, pitchGoal: 0 };
}

/**
 * Moves the camera between stop views (around the target, never through the object), adds the
 * visitor's drag within limits and a slow idle sway, and plays the intro unless paused.
 */
export function CameraRig({ liveRef, active, paused }: { liveRef: RefObject<Live>; active: number; paused: boolean }) {
  const get = useThree((s) => s.get);
  const rigRef = useRef<RigState | null>(null);
  const startRef = useRef({ active, paused });

  useEffect(() => {
    const r = rigRef.current;
    if (!r) {
      rigRef.current = introRig(startRef.current.active, startRef.current.paused);
    } else {
      // retarget from wherever the camera is now, so quick changes never snap back
      r.from = r.cur;
      r.to = viewOf(active);
      r.k = 0;
      r.dur = MOTION.cameraMoveS;
      r.yawGoal = 0;
      r.pitchGoal = 0;
    }
    get().invalidate();
  }, [active, get]);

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
    sph.setFromVector3(off);
    sph.theta += r.yaw + MOTION.swayRad * Math.sin(l.t * MOTION.swayRate);
    sph.phi = THREE.MathUtils.clamp(sph.phi - r.pitch, 0.2, 1.53);
    off.setFromSpherical(sph);
    state.camera.position.copy(target).add(off);
    state.camera.lookAt(target);
    if (busy) state.invalidate();
  });
  return null;
}

export type AnchorPoint = { x: number; y: number; visible: boolean };
export type AnchorSink = (points: ReadonlyArray<AnchorPoint>) => void;

/** Projects the five stop anchors to canvas pixels every rendered frame. */
export function AnchorProjector({ liveRef, onAnchors }: { liveRef: RefObject<Live>; onAnchors: AnchorSink }) {
  useFrame((state) => {
    const { v } = scratch;
    const points = STOPS.map((s, i) => {
      v.set(s.anchor[0], i === DECIDE ? (liveRef.current?.cutY ?? s.anchor[1]) : s.anchor[1], s.anchor[2]).project(state.camera);
      return {
        x: ((v.x + 1) / 2) * state.size.width,
        y: ((1 - v.y) / 2) * state.size.height,
        visible: v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05,
      };
    });
    onAnchors(points);
  });
  return null;
}
