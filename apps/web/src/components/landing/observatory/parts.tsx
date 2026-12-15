"use client";

/**
 * The Signal Observatory, part by part (docs/frontend/experience-upgrade/ART_DIRECTION_V2.md).
 * Every part reads the shared `live` ref (time, per-stop emphasis, how far open, cut-off height) inside
 * useFrame, so nothing here re-renders React while the scene moves.
 */
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { MOTION, SCENE_COLORS } from "@/lib/motion";
import { ARCH_CENTER, ARCH_R, A_RANGE, B_RANGE, OPEN, RING_Y, TOP, archPoint, markAngles, type Vec3 } from "./geometry";
import type { ObservatoryMaterials } from "./materials";
import { DECIDE, ESTIMATE } from "./stops";

export interface Live {
  /** scene time in seconds; advances only while playing */
  t: number;
  /** emphasis per stop, eased towards 1 for the active stop and 0 otherwise */
  e: number[];
  /** 0 whole, 1 taken apart */
  open: number;
  /** current height of the cut-off plane */
  cutY: number;
}
type LiveRef = RefObject<Live>;
interface PartProps {
  mats: ObservatoryMaterials;
  liveRef: LiveRef;
}

/** Scratch objects for per-frame maths (used synchronously, never stored). */
const scratch = {
  o: new THREE.Object3D(),
  c: new THREE.Color(),
  tangent: new THREE.Vector3(),
  grey: new THREE.Color(SCENE_COLORS.grey),
  a: new THREE.Color(SCENE_COLORS.targetA),
  b: new THREE.Color(SCENE_COLORS.targetB),
  ink: new THREE.Color(SCENE_COLORS.ink),
};
const setOpacity = (mesh: THREE.Mesh | null, value: number) => {
  if (mesh && !Array.isArray(mesh.material)) mesh.material.opacity = value;
};

const LIFT = 0.03;
const UP = new THREE.Vector3(0, 1, 0);
const Z = new THREE.Vector3(0, 0, 1);
const v3 = (p: Vec3) => new THREE.Vector3(p[0], p[1], p[2]);

/** Creates geometries once and disposes them when the scene unmounts. */
function useDisposable<const T extends readonly { dispose(): void }[]>(make: () => T): T {
  const [items] = useState(make);
  useEffect(() => () => items.forEach((i) => i.dispose()), [items]);
  return items;
}

function setInstances(mesh: THREE.InstancedMesh | null, place: (o: THREE.Object3D, i: number) => void) {
  if (!mesh) return;
  const o = new THREE.Object3D();
  for (let i = 0; i < mesh.count; i++) {
    o.position.set(0, 0, 0);
    o.rotation.set(0, 0, 0);
    o.scale.set(1, 1, 1);
    place(o, i);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
}

/** A straight strut between two points, written into an instanced unit cylinder. */
function strut(o: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3) {
  const d = new THREE.Vector3().subVectors(b, a);
  o.position.copy(a).addScaledVector(d, 0.5);
  o.scale.set(1, d.length(), 1);
  o.quaternion.setFromUnitVectors(UP, d.normalize());
}

/** Moves and turns a geometry in place before it is joined with others. */
function placed<G extends THREE.BufferGeometry>(g: G, [x, y, z]: Vec3, rx = 0, ry = 0): G {
  if (rx) g.rotateX(rx);
  if (ry) g.rotateY(ry);
  return g.translate(x, y, z) as G;
}

/** Joins geometries into one draw call (positions, normals, indices) and disposes the sources. */
function concatGeometries(geos: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const pos: number[] = [];
  const nor: number[] = [];
  const idx: number[] = [];
  let offset = 0;
  for (const g of geos) {
    const p = g.getAttribute("position");
    const n = g.getAttribute("normal");
    for (let i = 0; i < p.count; i++) {
      pos.push(p.getX(i), p.getY(i), p.getZ(i));
      nor.push(n.getX(i), n.getY(i), n.getZ(i));
    }
    const index = g.getIndex();
    if (index) for (let i = 0; i < index.count; i++) idx.push(index.getX(i) + offset);
    else for (let i = 0; i < p.count; i++) idx.push(i + offset);
    offset += p.count;
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  out.setIndex(idx);
  return out;
}

const HALF = Math.PI / 2;

/** A solid turned on a lathe from [radius, height] pairs. */
const turned = (profile: readonly (readonly [number, number])[], segments = 64) =>
  new THREE.LatheGeometry(
    profile.map(([x, y]) => new THREE.Vector2(x, y)),
    segments,
  );

/** A flat, bevelled piece of the arch between two angles, centred on the arch centre and facing the viewer. */
function arcPlate(from: number, to: number, width: number, depth: number): THREE.BufferGeometry {
  const [lo, hi] = [Math.min(from, to), Math.max(from, to)];
  const shape = new THREE.Shape();
  shape.absarc(0, 0, ARCH_R + width / 2, lo, hi, false);
  shape.absarc(0, 0, ARCH_R - width / 2, hi, lo, true);
  const bevel = 0.007;
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: depth - bevel * 2,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: Math.max(4, Math.round(((hi - lo) / HALF) * 72)),
  });
  return g.translate(0, 0, -depth / 2 + bevel);
}

// ---------------------------------------------------------------- base, pedestals and contact shadows
/** [x, height, z, size] of each soft shadow: under the base, the basket and the two pedestals. */
const SHADOWS: readonly (readonly [number, number, number, number])[] = [
  [0, 0.002, 0.05, 4.1],
  [0, TOP + 0.003, 0.02, 1.5],
  [-ARCH_R, 0.004, ARCH_CENTER[2] + 0.02, 0.62],
  [ARCH_R, 0.004, ARCH_CENTER[2] + 0.02, 0.62],
];

export function Plinth({ mats, liveRef }: PartProps) {
  const ticks = useRef<THREE.InstancedMesh>(null);
  const shadows = useRef<THREE.InstancedMesh>(null);
  const feet = useRef<THREE.InstancedMesh>(null);
  const [base, top, inlay, tick, shadowGeo, , shadowMat, foot] = useDisposable(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const g = c.getContext("2d");
    if (g) {
      const grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
      grd.addColorStop(0, "rgba(20,33,61,0.42)");
      grd.addColorStop(0.45, "rgba(20,33,61,0.26)");
      grd.addColorStop(0.72, "rgba(20,33,61,0.07)");
      grd.addColorStop(1, "rgba(20,33,61,0)");
      g.fillStyle = grd;
      g.fillRect(0, 0, 256, 256);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return [
      turned([[0, 0], [1.36, 0], [1.385, 0.02], [1.385, 0.115], [1.355, 0.145], [0, 0.145]], 112),
      turned([[0, 0.145], [1.1, 0.145], [1.1, TOP - 0.022], [1.078, TOP], [0, TOP]], 112),
      new THREE.TorusGeometry(0.96, 0.006, 8, 160),
      new THREE.BoxGeometry(0.004, 0.003, 0.036),
      new THREE.PlaneGeometry(1, 1),
      tex,
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }),
      turned([[0, 0], [0.135, 0], [0.142, 0.012], [0.112, TOP - 0.05], [0.098, TOP - 0.028], [0, TOP - 0.028]], 40),
    ];
  });
  useEffect(() => {
    setInstances(ticks.current, (o, i) => {
      const a = (i / 60) * Math.PI * 2;
      o.position.set(Math.sin(a) * 1.01, TOP, Math.cos(a) * 1.01);
      o.rotation.y = a;
      if (i % 5 === 0) o.scale.z = 1.8;
    });
    setInstances(shadows.current, (o, i) => {
      const [x, y, z, size] = SHADOWS[i]!;
      o.position.set(x, y, z);
      o.rotation.x = -HALF;
      o.scale.setScalar(size);
    });
  }, []);
  useFrame(() => {
    const shift = OPEN.scaleX * (liveRef.current?.open ?? 0);
    const { o } = scratch;
    o.rotation.set(0, 0, 0);
    o.scale.setScalar(1);
    for (const [i, side] of [-1, 1].entries()) {
      o.position.set(side * (ARCH_R + shift), 0, ARCH_CENTER[2]);
      o.updateMatrix();
      feet.current?.setMatrixAt(i, o.matrix);
    }
    if (feet.current) feet.current.instanceMatrix.needsUpdate = true;
    // the pedestals' shadows travel with them
    o.rotation.x = -HALF;
    for (const [i, side] of [-1, 1].entries()) {
      const [, y, z, size] = SHADOWS[i + 2]!;
      o.position.set(side * (ARCH_R + shift), y, z);
      o.scale.setScalar(size);
      o.updateMatrix();
      shadows.current?.setMatrixAt(i + 2, o.matrix);
    }
    if (shadows.current) shadows.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <group>
      <mesh geometry={base} material={mats.stone} />
      <mesh geometry={top} material={mats.ceramic} />
      <mesh geometry={inlay} material={mats.metal} position={[0, TOP - 0.002, 0]} rotation={[HALF, 0, 0]} />
      <instancedMesh ref={ticks} args={[tick, mats.metal, 60]} />
      <instancedMesh ref={shadows} args={[shadowGeo, shadowMat, SHADOWS.length]} renderOrder={-1} frustumCulled={false} />
      <instancedMesh ref={feet} args={[foot, mats.stone, 2]} frustumCulled={false} />
    </group>
  );
}

// ---------------------------------------------------------------- 1 Observe: basket and products
const RIM: readonly [number, number] = [0.44, 0.64]; // height, radius
const FOOT: readonly [number, number] = [0.03, 0.42];
const WIRES = 24;

export function Basket({ mats, liveRef }: PartProps) {
  const group = useRef<THREE.Group>(null);
  const struts = useRef<THREE.InstancedMesh>(null);
  const [metal, strutGeo, bottle, carton, can, jar, fruit] = useDisposable(() => {
    const hoop = (u: number, wire: number) => placed(new THREE.TorusGeometry(FOOT[1] + (RIM[1] - FOOT[1]) * u, wire, 10, 112), [0, FOOT[0] + (RIM[0] - FOOT[0]) * u, 0], HALF);
    const handle = (side: number) => {
      const g = new THREE.TorusGeometry(0.15, 0.014, 10, 32, Math.PI);
      return placed(g, [0, RIM[0] + 0.005, side * RIM[1]], side * 0.45);
    };
    return [
      // everything made of dark metal is one draw call: folded rim, hoops, floor, handles, jar lid, label
      concatGeometries([
        hoop(1, 0.024),
        hoop(0.93, 0.009),
        hoop(0.62, 0.011),
        hoop(0.31, 0.011),
        hoop(0, 0.018),
        placed(new THREE.CylinderGeometry(0.41, 0.41, 0.014, 56), [0, 0.02, 0]),
        handle(1),
        handle(-1),
        placed(new THREE.CylinderGeometry(0.118, 0.118, 0.045, 40), [-0.03, 0.262, 0.23]),
        placed(new THREE.CylinderGeometry(0.0925, 0.0925, 0.07, 40, 1, true), [0.235, 0.16, 0.16]),
      ]),
      new THREE.CylinderGeometry(0.0095, 0.0095, 1, 8, 1),
      turned([[0, 0], [0.098, 0], [0.108, 0.014], [0.108, 0.34], [0.092, 0.4], [0.052, 0.46], [0.044, 0.49], [0.044, 0.575], [0.054, 0.58], [0.054, 0.625], [0.046, 0.634], [0, 0.634]], 48),
      new RoundedBoxGeometry(0.25, 0.54, 0.16, 4, 0.026),
      turned([[0, 0], [0.084, 0], [0.09, 0.01], [0.09, 0.262], [0.078, 0.276], [0.074, 0.268], [0, 0.268]], 40),
      turned([[0, 0], [0.102, 0], [0.116, 0.02], [0.116, 0.19], [0.1, 0.222], [0.1, 0.24], [0, 0.24]], 40),
      new THREE.SphereGeometry(0.1, 36, 22),
    ];
  });

  useEffect(() => {
    setInstances(struts.current, (o, i) => {
      const a = (i / WIRES) * Math.PI * 2;
      const at = ([y, r]: readonly [number, number]) => new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
      strut(o, at(FOOT), at(RIM));
    });
  }, []);
  useFrame(() => {
    if (group.current) group.current.position.y = TOP + LIFT * (liveRef.current?.e[0] ?? 0);
  });

  return (
    <group ref={group} position={[0, TOP, 0]}>
      <mesh geometry={metal} material={mats.metal} />
      <instancedMesh ref={struts} args={[strutGeo, mats.metal, WIRES]} />
      <group position={[0, 0.028, 0]}>
        <mesh geometry={bottle} material={mats.ceramic} position={[-0.22, 0, 0.04]} />
        <mesh geometry={carton} material={mats.sand} position={[0.07, 0.27, -0.18]} rotation={[0, 0.35, 0]} />
        <mesh geometry={can} material={mats.stone} position={[0.235, 0, 0.16]} />
        <mesh geometry={jar} material={mats.clay} position={[-0.03, 0, 0.23]} />
        <mesh geometry={fruit} material={mats.ceramic} position={[0.3, 0.1, -0.06]} />
      </group>
    </group>
  );
}

// ---------------------------------------------------------------- 2 Validate: glass ring with ticks
const RING_R = 0.5;

export function ValidationRing({ mats, liveRef }: PartProps) {
  const group = useRef<THREE.Group>(null);
  const glassRef = useRef<THREE.Mesh>(null);
  const ticks = useRef<THREE.InstancedMesh>(null);
  const [glass, bands, tick] = useDisposable(() => [
    // a thick, round-cornered glass washer
    turned([[0.43, 0.012], [0.442, 0], [0.588, 0], [0.6, 0.012], [0.6, 0.068], [0.588, 0.08], [0.442, 0.08], [0.43, 0.068], [0.43, 0.012]], 128),
    concatGeometries([
      placed(new THREE.TorusGeometry(0.43, 0.007, 8, 120), [0, 0.08, 0], HALF),
      placed(new THREE.TorusGeometry(0.606, 0.009, 8, 128), [0, 0.04, 0], HALF),
    ]),
    new THREE.BoxGeometry(0.05, 0.005, 0.007),
  ]);
  useEffect(() => {
    setInstances(ticks.current, (o, k) => {
      const a = (k / 72) * Math.PI * 2;
      const long = k % 6 === 0;
      o.position.set(Math.cos(a) * (RING_R + (long ? 0.03 : 0.052)), 0.082, Math.sin(a) * (RING_R + (long ? 0.03 : 0.052)));
      o.rotation.y = -a;
      if (long) o.scale.set(1.9, 1, 1.5);
    });
  }, []);
  useFrame(() => {
    const l = liveRef.current;
    if (!l || !group.current) return;
    const e = l.e[1] ?? 0;
    group.current.position.y = RING_Y - 0.04 + LIFT * e + OPEN.ring * l.open;
    group.current.rotation.y = l.t * MOTION.ringTurn;
    setOpacity(glassRef.current, 0.34 + 0.16 * Math.max(e, l.open));
  });
  return (
    <group ref={group} position={[0, RING_Y, 0]}>
      <mesh ref={glassRef} geometry={glass} material={mats.glass} renderOrder={2} />
      <mesh geometry={bands} material={mats.metal} />
      <instancedMesh ref={ticks} args={[tick, mats.metal, 72]} />
    </group>
  );
}

// ---------------------------------------------------------------- 3 Understand: paths, history, signals
const DEG = Math.PI / 180;
const Y0 = TOP + 0.028;
const SOURCES: Record<string, Vec3> = {
  bottle: [-0.22, 0.63, 0.04],
  jar: [-0.03, 0.28, 0.23],
  carton: [0.07, 0.54, -0.18],
  can: [0.235, 0.27, 0.16],
  fruit: [0.3, 0.2, -0.06],
};
/** Left products feed the Target A scale, right products feed Target B; the carton feeds both. */
const ROUTES = [
  { src: "bottle", toA: true, land: 139, phi: 160 },
  { src: "jar", toA: true, land: 123, phi: 185 },
  { src: "carton", toA: true, land: 108, phi: 212 },
  { src: "carton", toA: false, land: 72, phi: -32 },
  { src: "can", toA: false, land: 57, phi: -6 },
  { src: "fruit", toA: false, land: 41, phi: 20 },
] as const;
const SIGNALS_PER_PATH = 2;
const HISTORY_T = [0.1, 0.17, 0.24, 0.31];

/** The six paths, whole (open = 0) or stretched between the separated parts (open = 1). */
function buildCurves(open: 0 | 1) {
  const ringY = RING_Y + OPEN.ring * open;
  return ROUTES.map(({ src, toA, land, phi }) => {
    const s = SOURCES[src]!;
    const start = new THREE.Vector3(s[0], Y0 + s[1], s[2]);
    const l = v3(archPoint(land * DEG, ARCH_R - 0.05));
    l.x += (toA ? -1 : 1) * OPEN.scaleX * open;
    const p = phi * DEG;
    return new THREE.CatmullRomCurve3(
      [
        start,
        start.clone().add(new THREE.Vector3(0, 0.14 + 0.1 * open, 0)),
        new THREE.Vector3(Math.cos(p) * 0.28, ringY - 0.14, Math.sin(p) * 0.28),
        new THREE.Vector3(Math.cos(p) * 0.24, ringY + 0.14, Math.sin(p) * 0.24),
        new THREE.Vector3(l.x * 0.52, (RING_Y + l.y) / 2 + 0.14 + 0.2 * open, (l.z + Math.sin(p) * 0.2) / 2),
        l,
      ],
      false,
      "centripetal",
    );
  });
}

export function SignalPaths({ mats, liveRef }: PartProps) {
  const [whole, apart] = useMemo(() => [buildCurves(0), buildCurves(1)], []);
  const history = useRef<THREE.InstancedMesh>(null);
  const signals = useRef<THREE.InstancedMesh>(null);
  const tubesRef = useRef<THREE.Mesh>(null);
  const [tubes, dot, bead] = useDisposable(() => {
    const tube = (curves: typeof whole) => concatGeometries(curves.map((c) => new THREE.TubeGeometry(c, 96, 0.0075, 7)));
    const merged = tube(whole);
    // the opened paths are a morph target of the closed ones: same points, so they stretch with the parts
    const to = tube(apart);
    merged.morphAttributes.position = [to.getAttribute("position") as THREE.BufferAttribute];
    to.dispose();
    return [merged, new THREE.SphereGeometry(0.017, 12, 10), new THREE.SphereGeometry(0.029, 18, 14)];
  });

  useEffect(() => {
    const s = signals.current;
    if (s) for (let i = 0; i < s.count; i++) s.setColorAt(i, scratch.ink);
  }, []);

  useFrame(() => {
    const l = liveRef.current;
    const s = signals.current;
    const h = history.current;
    if (!l || !s || !h) return;
    const e = Math.max(l.e[2] ?? 0, 0.6 * l.open);
    setOpacity(tubesRef.current, 0.34 + 0.5 * e);
    if (tubesRef.current?.morphTargetInfluences) tubesRef.current.morphTargetInfluences[0] = l.open;
    const { o, tangent } = scratch;
    o.rotation.set(0, 0, 0);
    const at = (p: number, u: number) => {
      whole[p]!.getPointAt(u, o.position);
      if (l.open > 0.001) o.position.lerp(apart[p]!.getPointAt(u, tangent), l.open);
    };
    h.visible = e > 0.01;
    for (let p = 0; p < ROUTES.length; p++) {
      if (h.visible)
        for (let k = 0; k < HISTORY_T.length; k++) {
          at(p, HISTORY_T[k]!);
          o.scale.setScalar(Math.max(0.001, e));
          o.updateMatrix();
          h.setMatrixAt(p * HISTORY_T.length + k, o.matrix);
        }
      for (let b = 0; b < SIGNALS_PER_PATH; b++) {
        const u = (l.t * MOTION.signalRate + b / SIGNALS_PER_PATH + p * 0.17) % 1;
        at(p, u);
        o.scale.setScalar(Math.max(0.001, Math.min(1, u / 0.06, (1 - u) / 0.06)));
        o.updateMatrix();
        const i = p * SIGNALS_PER_PATH + b;
        s.setMatrixAt(i, o.matrix);
        s.setColorAt(i, u < 0.42 ? scratch.ink : ROUTES[p]!.toA ? scratch.a : scratch.b);
      }
    }
    h.instanceMatrix.needsUpdate = true;
    s.instanceMatrix.needsUpdate = true;
    if (s.instanceColor) s.instanceColor.needsUpdate = true;
  });

  return (
    <group>
      {/* built with its geometry (args), so three sets up the morph target before the first draw */}
      <mesh ref={tubesRef} args={[tubes, mats.path]} frustumCulled={false} />
      <instancedMesh ref={history} args={[dot, mats.metal, ROUTES.length * HISTORY_T.length]} frustumCulled={false} />
      <instancedMesh ref={signals} args={[bead, mats.tinted, ROUTES.length * SIGNALS_PER_PATH]} frustumCulled={false} />
    </group>
  );
}

// ---------------------------------------------------------------- 4 Estimate: two separate scales
const B_DASHES = 18;
const B_LOW_TO_HIGH = [B_RANGE[1], B_RANGE[0]] as const;
const SCALE_WIDTH = 0.084;
const SCALE_DEPTH = 0.07;

export function Scales({ mats, liveRef }: PartProps) {
  const a = useRef<THREE.Group>(null);
  const b = useRef<THREE.Group>(null);
  const ticksA = useRef<THREE.InstancedMesh>(null);
  const ticksB = useRef<THREE.InstancedMesh>(null);
  const dashes = useRef<THREE.InstancedMesh>(null);
  const span = (B_RANGE[0] - B_RANGE[1]) / B_DASHES;
  const [plateA, dash, tickA, tickB] = useDisposable(() => [
    arcPlate(A_RANGE[0], A_RANGE[1], SCALE_WIDTH, SCALE_DEPTH),
    arcPlate(0, span * 0.6, SCALE_WIDTH, SCALE_DEPTH),
    new THREE.BoxGeometry(0.011, 0.085, 0.014),
    new THREE.BoxGeometry(0.0055, 0.05, 0.011),
  ]);
  useEffect(() => {
    setInstances(dashes.current, (o, k) => {
      o.rotation.z = B_RANGE[1] + k * span + span * 0.2;
    });
    const placeTicks = (mesh: THREE.InstancedMesh | null, from: number, to: number, n: number, r: number) =>
      setInstances(mesh, (o, k) => {
        const ang = from + (k + 0.5) * ((to - from) / n);
        const long = k % 5 === 2 ? 1.5 : 1;
        const [x, y, z] = archPoint(ang, r + (long - 1) * 0.04);
        o.position.set(x, y, z);
        o.rotation.z = ang - HALF;
        o.scale.y = long;
      });
    // ticks count the outcome window: 30 on Target A, 90 on Target B
    placeTicks(ticksA.current, A_RANGE[0], A_RANGE[1], 30, ARCH_R + 0.098);
    placeTicks(ticksB.current, B_RANGE[0], B_RANGE[1], 90, ARCH_R + 0.078);
  }, [span]);
  useFrame(() => {
    const l = liveRef.current;
    if (!l || !a.current || !b.current) return;
    const y = LIFT * (l.e[ESTIMATE] ?? 0);
    a.current.position.set(-OPEN.scaleX * l.open, y, 0);
    b.current.position.set(OPEN.scaleX * l.open, y, 0);
  });
  const centre: THREE.Vector3Tuple = [...ARCH_CENTER];
  return (
    <>
      <group ref={a}>
        <mesh geometry={plateA} material={mats.a} position={centre} />
        <instancedMesh ref={ticksA} args={[tickA, mats.a, 30]} />
        <Marks mats={mats} liveRef={liveRef} kind="a" />
      </group>
      <group ref={b}>
        <group position={centre}>
          <instancedMesh ref={dashes} args={[dash, mats.b, B_DASHES]} frustumCulled={false} />
        </group>
        <instancedMesh ref={ticksB} args={[tickB, mats.b, 90]} />
        <Marks mats={mats} liveRef={liveRef} kind="b" />
      </group>
    </>
  );
}

const MARKS = {
  a: { angles: markAngles(11, 12, A_RANGE), color: scratch.a },
  b: { angles: markAngles(23, 12, B_LOW_TO_HIGH), color: scratch.b },
};

/** Illustrative ranked marks (fixed seeds): spheres on Target A, threaded rings on Target B. */
function Marks({ mats, liveRef, kind }: PartProps & { kind: "a" | "b" }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const { angles, color } = MARKS[kind];
  const [geo] = useDisposable(() => [kind === "a" ? new THREE.SphereGeometry(0.058, 26, 18) : new THREE.TorusGeometry(0.066, 0.017, 12, 32)]);
  useFrame(() => {
    const l = liveRef.current;
    const mesh = ref.current;
    if (!l || !mesh) return;
    const { o, c, tangent, grey } = scratch;
    const scale = 0.88 + 0.2 * (l.e[ESTIMATE] ?? 0) + 0.12 * (l.e[DECIDE] ?? 0);
    const greyOut = 0.9 * (l.e[DECIDE] ?? 0);
    for (let i = 0; i < angles.length; i++) {
      const ang = angles[i]!;
      const y = ARCH_CENTER[1] + Math.sin(ang) * ARCH_R;
      o.position.set(ARCH_CENTER[0] + Math.cos(ang) * ARCH_R, y, ARCH_CENTER[2] + (kind === "a" ? SCALE_DEPTH * 0.45 : 0));
      if (kind === "b") o.quaternion.setFromUnitVectors(Z, tangent.set(-Math.sin(ang), Math.cos(ang), 0));
      else o.quaternion.identity();
      o.scale.setScalar(scale);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
      mesh.setColorAt(i, c.copy(color).lerp(grey, y > l.cutY ? 0 : greyOut));
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[geo, mats.tinted, angles.length]} />;
}

// ---------------------------------------------------------------- 5 Decide: the gold cut-off plate
const PLATE: readonly [number, number] = [3.0, 1.04];

export function CutOff({ mats, liveRef }: PartProps) {
  const group = useRef<THREE.Group>(null);
  const sheetRef = useRef<THREE.Mesh>(null);
  const frameRef = useRef<THREE.Mesh>(null);
  const [sheet, frame] = useDisposable(() => {
    const [w, d] = PLATE;
    const bar = (x: number, z: number, lx: number, lz: number) => placed(new THREE.BoxGeometry(lx, 0.03, lz), [x, 0, z]);
    return [
      new THREE.BoxGeometry(w, 0.012, d),
      concatGeometries([bar(0, d / 2, w + 0.022, 0.022), bar(0, -d / 2, w + 0.022, 0.022), bar(w / 2, 0, 0.022, d), bar(-w / 2, 0, 0.022, d)]),
    ];
  });
  useFrame(() => {
    const l = liveRef.current;
    if (!l || !group.current) return;
    group.current.position.y = l.cutY + OPEN.cut * l.open;
    // at Validate the camera looks down through the ring: the plate above it steps aside
    const shown = 1 - 0.94 * (l.e[1] ?? 0) * (1 - l.open);
    setOpacity(sheetRef.current, (0.14 + 0.2 * Math.max(l.e[DECIDE] ?? 0, 0.7 * l.open)) * shown);
    setOpacity(frameRef.current, shown);
  });
  return (
    <group ref={group} position={[0, 1.69, ARCH_CENTER[2]]}>
      <mesh ref={sheetRef} geometry={sheet} material={mats.sheet} renderOrder={3} />
      <mesh ref={frameRef} geometry={frame} material={mats.gold} />
    </group>
  );
}
