"use client";

/**
 * The Signal Observatory, part by part (docs/frontend/visual-upgrade/3D_SCENE_STORYBOARD.md).
 * Every part reads the shared `live` ref (time, per-stop emphasis, cut-off height) inside
 * useFrame, so nothing here re-renders React while the scene moves.
 */
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { MOTION, SCENE_COLORS } from "@/lib/motion";
import { ARCH_CENTER, ARCH_R, A_RANGE, B_RANGE, RING_Y, TOP, archPoint, markAngles, type Vec3 } from "./geometry";
import type { ObservatoryMaterials } from "./materials";
import { DECIDE, ESTIMATE } from "./stops";

export interface Live {
  /** scene time in seconds; advances only while playing */
  t: number;
  /** emphasis per stop, eased towards 1 for the active stop and 0 otherwise */
  e: number[];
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

/** Joins tube geometries into one draw call (positions, normals, indices). */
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
    offset += p.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  out.setIndex(idx);
  return out;
}

class ArcCurve3 extends THREE.Curve<THREE.Vector3> {
  constructor(
    private readonly from: number,
    private readonly to: number,
    private readonly r = ARCH_R,
  ) {
    super();
  }
  override getPoint(t: number, target = new THREE.Vector3()) {
    const [x, y, z] = archPoint(this.from + (this.to - this.from) * t, this.r);
    return target.set(x, y, z);
  }
}

// ---------------------------------------------------------------- plinth and pedestals
export function Plinth({ mats }: { mats: ObservatoryMaterials }) {
  const [base, top, seam, shadowGeo, , shadowMat, ped] = useDisposable(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const g = c.getContext("2d");
    if (g) {
      const grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
      grd.addColorStop(0, "rgba(20,33,61,0.34)");
      grd.addColorStop(0.5, "rgba(20,33,61,0.14)");
      grd.addColorStop(1, "rgba(20,33,61,0)");
      g.fillStyle = grd;
      g.fillRect(0, 0, 256, 256);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return [
      new THREE.CylinderGeometry(1.2, 1.25, 0.16, 96),
      new THREE.CylinderGeometry(1.02, 1.05, 0.1, 96),
      new THREE.TorusGeometry(1.02, 0.005, 8, 180),
      new THREE.PlaneGeometry(3.6, 3.6),
      tex,
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }),
      new THREE.CylinderGeometry(0.07, 0.085, TOP, 32),
    ];
  });
  return (
    <group>
      <mesh geometry={base} material={mats.stone} position={[0, 0.08, 0]} />
      <mesh geometry={top} material={mats.ceramic} position={[0, 0.21, 0]} />
      <mesh geometry={seam} material={mats.metal} position={[0, TOP, 0]} rotation={[Math.PI / 2, 0, 0]} />
      <mesh geometry={shadowGeo} material={shadowMat} position={[0, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={-1} />
      <mesh geometry={ped} material={mats.stone} position={[-ARCH_R, TOP / 2, ARCH_CENTER[2]]} />
      <mesh geometry={ped} material={mats.stone} position={[ARCH_R, TOP / 2, ARCH_CENTER[2]]} />
    </group>
  );
}

// ---------------------------------------------------------------- 1 Observe: basket and products
const LEVELS: [number, number][] = [
  [0.02, 0.4],
  [0.19, 0.48],
  [0.36, 0.56],
];

export function Basket({ mats, liveRef }: PartProps) {
  const group = useRef<THREE.Group>(null);
  const struts = useRef<THREE.InstancedMesh>(null);
  const geos = useDisposable(() => {
    const bottle = new THREE.LatheGeometry(
      [[0, 0], [0.08, 0], [0.085, 0.015], [0.085, 0.3], [0.06, 0.37], [0.034, 0.41], [0.034, 0.5], [0.04, 0.505], [0.04, 0.53], [0, 0.53]].map(
        ([x, y]) => new THREE.Vector2(x, y),
      ),
      48,
    );
    return [
      new THREE.TorusGeometry(LEVELS[0]![1], 0.011, 8, 120),
      new THREE.TorusGeometry(LEVELS[1]![1], 0.011, 8, 120),
      new THREE.TorusGeometry(LEVELS[2]![1], 0.011, 8, 120),
      new THREE.CylinderGeometry(0.4, 0.4, 0.016, 64),
      new THREE.CylinderGeometry(0.0065, 0.0065, 1, 6, 1),
      bottle,
      new RoundedBoxGeometry(0.2, 0.42, 0.14, 4, 0.022),
      new THREE.CylinderGeometry(0.075, 0.075, 0.22, 40),
      new THREE.CylinderGeometry(0.1, 0.1, 0.17, 48),
      new THREE.CylinderGeometry(0.104, 0.104, 0.03, 48),
      new THREE.SphereGeometry(0.085, 32, 20),
    ];
  });
  const [r0, r1, r2, floor, strutGeo, bottle, carton, can, jar, lid, fruit] = geos;

  useEffect(() => {
    setInstances(struts.current, (o, i) => {
      const a = (i / 22) * Math.PI * 2;
      strut(o, new THREE.Vector3(Math.cos(a) * 0.4, 0.02, Math.sin(a) * 0.4), new THREE.Vector3(Math.cos(a) * 0.56, 0.36, Math.sin(a) * 0.56));
    });
  }, []);
  useFrame(() => {
    if (group.current) group.current.position.y = TOP + LIFT * (liveRef.current?.e[0] ?? 0);
  });

  return (
    <group ref={group} position={[0, TOP, 0]}>
      {[r0, r1, r2].map((g, i) => (
        <mesh key={i} geometry={g} material={mats.metal} position={[0, LEVELS[i]![0], 0]} rotation={[Math.PI / 2, 0, 0]} />
      ))}
      <mesh geometry={floor} material={mats.metal} position={[0, 0.01, 0]} />
      <instancedMesh ref={struts} args={[strutGeo, mats.metal, 22]} />
      <group position={[0, 0.018, 0]}>
        <mesh geometry={bottle} material={mats.ceramic} position={[-0.2, 0, 0.06]} />
        <mesh geometry={carton} material={mats.sand} position={[0.06, 0.21, -0.17]} rotation={[0, 0.35, 0]} />
        <mesh geometry={can} material={mats.stone} position={[0.2, 0.11, 0.18]} />
        <mesh geometry={jar} material={mats.clay} position={[-0.02, 0.085, 0.22]} />
        <mesh geometry={lid} material={mats.metal} position={[-0.02, 0.185, 0.22]} />
        <mesh geometry={fruit} material={mats.ceramic} position={[0.26, 0.085, -0.04]} />
      </group>
    </group>
  );
}

// ---------------------------------------------------------------- 2 Validate: glass ring with ticks
export function ValidationRing({ mats, liveRef }: PartProps) {
  const group = useRef<THREE.Group>(null);
  const haloRef = useRef<THREE.Mesh>(null);
  const ticks = useRef<THREE.InstancedMesh>(null);
  const [halo, band, tick] = useDisposable(() => [
    new THREE.TorusGeometry(0.46, 0.028, 16, 128),
    new THREE.TorusGeometry(0.46, 0.005, 6, 128),
    new THREE.BoxGeometry(0.016, 0.034, 0.004),
  ]);
  useEffect(() => {
    setInstances(ticks.current, (o, k) => {
      const a = (k / 72) * Math.PI * 2;
      o.position.set(Math.cos(a) * 0.505, 0, Math.sin(a) * 0.505);
      o.rotation.y = -a;
      if (k % 6 === 0) o.scale.y = 1.7;
    });
  }, []);
  useFrame(() => {
    const l = liveRef.current;
    if (!l || !group.current) return;
    const e = l.e[1] ?? 0;
    group.current.position.y = RING_Y + LIFT * e;
    group.current.rotation.y = l.t * MOTION.ringTurn;
    setOpacity(haloRef.current, 0.22 + 0.36 * e);
  });
  return (
    <group ref={group} position={[0, RING_Y, 0]}>
      <mesh ref={haloRef} geometry={halo} material={mats.glass} rotation={[Math.PI / 2, 0, 0]} />
      <mesh geometry={band} material={mats.metal} position={[0, 0.032, 0]} rotation={[Math.PI / 2, 0, 0]} />
      <instancedMesh ref={ticks} args={[tick, mats.metal, 72]} />
    </group>
  );
}

// ---------------------------------------------------------------- 3 Understand: paths, history, signals
const DEG = Math.PI / 180;
const Y0 = TOP + 0.018;
const SOURCES: Record<string, Vec3> = {
  bottle: [-0.2, 0.53, 0.06],
  jar: [-0.02, 0.2, 0.22],
  carton: [0.06, 0.42, -0.17],
  can: [0.2, 0.22, 0.18],
  fruit: [0.26, 0.17, -0.04],
};
/** Left products feed the Target A scale, right products feed Target B; the carton feeds both. */
const ROUTES = [
  { src: "bottle", toA: true, land: 136, phi: 160 },
  { src: "jar", toA: true, land: 122, phi: 185 },
  { src: "carton", toA: true, land: 109, phi: 212 },
  { src: "carton", toA: false, land: 71, phi: -32 },
  { src: "can", toA: false, land: 58, phi: -6 },
  { src: "fruit", toA: false, land: 44, phi: 20 },
] as const;
const SIGNALS_PER_PATH = 2;
const HISTORY_T = [0.1, 0.17, 0.24, 0.31];

function buildCurves() {
  return ROUTES.map(({ src, toA, land, phi }) => {
    const s = SOURCES[src]!;
    const start = new THREE.Vector3(s[0], Y0 + s[1], s[2]);
    const l = v3(archPoint(land * DEG, ARCH_R - 0.035));
    const p = phi * DEG;
    const curve = new THREE.CatmullRomCurve3(
      [
        start,
        start.clone().add(new THREE.Vector3(0, 0.16, 0)),
        new THREE.Vector3(Math.cos(p) * 0.26, RING_Y - 0.1, Math.sin(p) * 0.26),
        new THREE.Vector3(Math.cos(p) * 0.2, RING_Y + 0.12, Math.sin(p) * 0.2),
        new THREE.Vector3(l.x * 0.5, (RING_Y + l.y) / 2 + 0.12, (l.z + Math.sin(p) * 0.2) / 2),
        l,
      ],
      false,
      "centripetal",
    );
    return { curve, toA };
  });
}

export function SignalPaths({ mats, liveRef }: PartProps) {
  const curves = useMemo(() => buildCurves(), []);
  const history = useRef<THREE.InstancedMesh>(null);
  const signals = useRef<THREE.InstancedMesh>(null);
  const [tubes, dot, bead] = useDisposable(() => {
    const parts = curves.map(({ curve }) => new THREE.TubeGeometry(curve, 120, 0.0045, 6));
    const merged = concatGeometries(parts);
    parts.forEach((g) => g.dispose());
    return [merged, new THREE.SphereGeometry(0.012, 10, 8), new THREE.SphereGeometry(0.019, 14, 10)];
  });
  const tubesRef = useRef<THREE.Mesh>(null);

  useEffect(() => {
    setInstances(history.current, (o, k) => {
      curves[Math.floor(k / HISTORY_T.length)]!.curve.getPointAt(HISTORY_T[k % HISTORY_T.length]!, o.position);
    });
    const s = signals.current;
    if (s) for (let i = 0; i < s.count; i++) s.setColorAt(i, scratch.ink);
  }, [curves]);

  useFrame(() => {
    const l = liveRef.current;
    const s = signals.current;
    if (!l || !s) return;
    const e = l.e[2] ?? 0;
    setOpacity(tubesRef.current, 0.2 + 0.66 * e);
    setOpacity(history.current, 0.9 * e);
    if (history.current) history.current.visible = e > 0.01;
    const o = scratch.o;
    o.rotation.set(0, 0, 0);
    curves.forEach(({ curve, toA }, p) => {
      for (let b = 0; b < SIGNALS_PER_PATH; b++) {
        const u = (l.t * MOTION.signalRate + b / SIGNALS_PER_PATH + p * 0.17) % 1;
        curve.getPointAt(u, o.position);
        o.scale.setScalar(Math.max(0.001, Math.min(1, u / 0.06, (1 - u) / 0.06) * (1 + 0.35 * (l.e[0] ?? 0))));
        o.updateMatrix();
        const i = p * SIGNALS_PER_PATH + b;
        s.setMatrixAt(i, o.matrix);
        s.setColorAt(i, u < 0.42 ? scratch.ink : toA ? scratch.a : scratch.b);
      }
    });
    s.instanceMatrix.needsUpdate = true;
    if (s.instanceColor) s.instanceColor.needsUpdate = true;
  });

  return (
    <group>
      <mesh ref={tubesRef} geometry={tubes} material={mats.path} />
      <instancedMesh ref={history} args={[dot, mats.history, curves.length * HISTORY_T.length]} />
      <instancedMesh ref={signals} args={[bead, mats.tinted, curves.length * SIGNALS_PER_PATH]} />
    </group>
  );
}

// ---------------------------------------------------------------- 4 Estimate: two separate scales
const B_DASHES = 24;
const B_LOW_TO_HIGH = [B_RANGE[1], B_RANGE[0]] as const;

export function Scales({ mats, liveRef }: PartProps) {
  const group = useRef<THREE.Group>(null);
  const ticksA = useRef<THREE.InstancedMesh>(null);
  const ticksB = useRef<THREE.InstancedMesh>(null);
  const dashes = useRef<THREE.InstancedMesh>(null);
  const [archA, dash, tickA, tickB, cap] = useDisposable(() => [
    new THREE.TubeGeometry(new ArcCurve3(A_RANGE[0], A_RANGE[1]), 180, 0.017, 10),
    new THREE.CylinderGeometry(0.017, 0.017, 1, 10, 1),
    // 20% thinner than the prototype's ticks
    new THREE.BoxGeometry(0.0064, 0.065, 0.0096),
    new THREE.BoxGeometry(0.0036, 0.042, 0.0072),
    new THREE.SphereGeometry(0.03, 20, 14),
  ]);
  useEffect(() => {
    const span = (B_RANGE[0] - B_RANGE[1]) / B_DASHES;
    setInstances(dashes.current, (o, k) => {
      const s0 = B_RANGE[0] - k * span;
      strut(o, v3(archPoint(s0)), v3(archPoint(s0 - span * 0.64)));
    });
    const placeTicks = (mesh: THREE.InstancedMesh | null, from: number, to: number, n: number, r: number) =>
      setInstances(mesh, (o, k) => {
        const ang = from + (k + 0.5) * ((to - from) / n);
        const [x, y, z] = archPoint(ang, r);
        o.position.set(x, y, z);
        o.rotation.z = ang - Math.PI / 2;
      });
    // ticks count the outcome window: 30 on Target A, 90 on Target B
    placeTicks(ticksA.current, A_RANGE[0], A_RANGE[1], 30, ARCH_R + 0.062);
    placeTicks(ticksB.current, B_RANGE[0], B_RANGE[1], 90, ARCH_R + 0.052);
  }, []);
  useFrame(() => {
    if (group.current) group.current.position.y = LIFT * (liveRef.current?.e[ESTIMATE] ?? 0);
  });
  const capA = archPoint(A_RANGE[1]);
  const capB = archPoint(B_RANGE[0]);
  return (
    <group ref={group}>
      <mesh geometry={archA} material={mats.a} />
      <instancedMesh ref={dashes} args={[dash, mats.b, B_DASHES]} />
      <instancedMesh ref={ticksA} args={[tickA, mats.a, 30]} />
      <instancedMesh ref={ticksB} args={[tickB, mats.b, 90]} />
      <mesh geometry={cap} material={mats.a} position={capA} />
      <mesh geometry={cap} material={mats.b} position={capB} />
      <Marks mats={mats} liveRef={liveRef} />
    </group>
  );
}

const MARKS_A: readonly number[] = markAngles(11, 14, A_RANGE);
const MARKS_B: readonly number[] = markAngles(23, 14, B_LOW_TO_HIGH);

/** Illustrative ranked marks (fixed seeds): spheres on Target A, threaded rings on Target B. */
function Marks({ mats, liveRef }: PartProps) {
  const a = useRef<THREE.InstancedMesh>(null);
  const b = useRef<THREE.InstancedMesh>(null);
  const [sphere, ring] = useDisposable(() => [new THREE.SphereGeometry(0.03, 18, 12), new THREE.TorusGeometry(0.031, 0.01, 8, 24)]);
  const tmp = scratch;
  useFrame(() => {
    const l = liveRef.current;
    if (!l) return;
    const scale = 0.82 + 0.32 * (l.e[ESTIMATE] ?? 0) + 0.1 * (l.e[DECIDE] ?? 0);
    const greyOut = 0.85 * (l.e[DECIDE] ?? 0);
    const place = (mesh: THREE.InstancedMesh | null, angles: readonly number[], base: THREE.Color, threaded: boolean) => {
      if (!mesh) return;
      angles.forEach((ang, i) => {
        const [x, y, z] = archPoint(ang);
        tmp.o.position.set(x, y, z);
        if (threaded) tmp.o.quaternion.setFromUnitVectors(Z, tmp.tangent.set(-Math.sin(ang), Math.cos(ang), 0));
        else tmp.o.quaternion.identity();
        tmp.o.scale.setScalar(scale);
        tmp.o.updateMatrix();
        mesh.setMatrixAt(i, tmp.o.matrix);
        mesh.setColorAt(i, tmp.c.copy(base).lerp(tmp.grey, y > l.cutY ? 0 : greyOut));
      });
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    };
    place(a.current, MARKS_A, scratch.a, false);
    place(b.current, MARKS_B, scratch.b, true);
  });
  return (
    <>
      <instancedMesh ref={a} args={[sphere, mats.tinted, MARKS_A.length]} />
      <instancedMesh ref={b} args={[ring, mats.tinted, MARKS_B.length]} />
    </>
  );
}

// ---------------------------------------------------------------- 5 Decide: the gold cut-off plane
export function CutOff({ mats, liveRef }: PartProps) {
  const group = useRef<THREE.Group>(null);
  const sheetRef = useRef<THREE.Mesh>(null);
  const [sheet, edge] = useDisposable(() => [new THREE.PlaneGeometry(2.4, 1.0), new THREE.BoxGeometry(2.4, 0.008, 0.008)]);
  useFrame(() => {
    const l = liveRef.current;
    if (!l || !group.current) return;
    group.current.position.y = l.cutY;
    setOpacity(sheetRef.current, 0.05 + 0.2 * (l.e[DECIDE] ?? 0));
  });
  return (
    <group ref={group} position={[0, 1.69, ARCH_CENTER[2]]}>
      <mesh ref={sheetRef} geometry={sheet} material={mats.sheet} rotation={[-Math.PI / 2, 0, 0]} />
      <mesh geometry={edge} material={mats.gold} position={[0, 0, 0.5]} />
      <mesh geometry={edge} material={mats.gold} position={[0, 0, -0.5]} />
    </group>
  );
}
