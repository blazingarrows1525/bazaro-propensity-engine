import { MOTION } from "@/lib/motion";
import type { Vec3 } from "./geometry";
import type { View } from "./stops";

export type { View };

const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

function toSpherical(p: Vec3, t: Vec3) {
  const [x, y, z] = [p[0] - t[0], p[1] - t[1], p[2] - t[2]];
  const r = Math.hypot(x, y, z) || 1e-6;
  return { r, phi: Math.acos(Math.min(1, Math.max(-1, y / r))), theta: Math.atan2(x, z) };
}

/**
 * Camera between two views: the target moves in a straight line, the camera orbits around it
 * (radius, polar and azimuth angles interpolated along the shortest turn), so a move can never
 * pass through the object. `k` is clamped to [0, 1] and eased cubic in-out.
 */
export function rigLerp(from: View, to: View, k: number): View {
  const e = easeInOut(Math.min(1, Math.max(0, Number.isNaN(k) ? 1 : k)));
  const a = toSpherical(from.position, from.target);
  const b = toSpherical(to.position, to.target);
  let dTheta = b.theta - a.theta;
  dTheta = ((((dTheta + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI;
  const r = a.r + (b.r - a.r) * e;
  const phi = a.phi + (b.phi - a.phi) * e;
  const theta = a.theta + dTheta * e;
  const target: Vec3 = [0, 1, 2].map((i) => from.target[i]! + (to.target[i]! - from.target[i]!) * e) as unknown as Vec3;
  const s = Math.sin(phi);
  const position: Vec3 = [target[0] + r * s * Math.sin(theta), target[1] + r * Math.cos(phi), target[2] + r * s * Math.cos(theta)];
  const fit = (from.fit ?? 0) + ((to.fit ?? 0) - (from.fit ?? 0)) * e;
  return { position, target, fit };
}

/** How much further back the camera stands when the stage is narrower than the view was framed for. */
export function stepBack(fit: number | undefined, aspect: number): number {
  return Math.max(1, (fit ?? 0) / Math.max(0.1, aspect));
}

/** Keeps a visitor's drag within the allowed look-around range. */
export function clampOrbit(yaw: number, pitch: number): [number, number] {
  return [Math.min(MOTION.yawLimit, Math.max(-MOTION.yawLimit, yaw)), Math.min(MOTION.pitchMax, Math.max(MOTION.pitchMin, pitch))];
}
