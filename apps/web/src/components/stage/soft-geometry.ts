import { BufferAttribute, BufferGeometry, Vector3 } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/**
 * Soft-edged shapes for the groceries, built in code (no model files). Every shape carries enough
 * subdivisions to bend, and its texture coordinates point into one shared label sheet (labels.ts), so a
 * whole product is a single mesh with a single material.
 */

/** A rectangle of the label sheet: left, bottom, right, top, 0 to 1. */
export type Region = readonly [number, number, number, number];
export type Shape = (p: Vector3) => void;
/** What a part is made of. surfaces.ts says how each of them answers to light, in this order. */
export const SKINS = ["plastic", "card", "metal", "can", "bottle", "crust", "shell", "tuber", "cheese", "pulp", "kraft", "film", "foil", "wood", "oak", "brass"] as const;
export type Skin = (typeof SKINS)[number];
export type Finish = { skin?: Skin };

let coarse = false;
/**
 * Whatever `make` builds comes out in about a quarter of the triangles. For drawing on the processor: there a
 * product is small, most fine triangles would be less than a pixel, and each still costs a block of four.
 */
export function coarsely<T>(make: () => T): T {
  coarse = true;
  try {
    return make();
  } finally {
    coarse = false;
  }
}
const fewer = (steps: number, least = 1) => (coarse ? Math.max(least, Math.floor(steps / 2)) : steps);

/** `edges`: how far round a folded edge each point lies, 0 on a flat face; that is where print wears off first. */
function build(positions: number[], uvs: number[], indices: number[], { skin = "plastic" }: Finish = {}, edges?: number[]) {
  const n = positions.length / 3;
  const made = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) made.set([SKINS.indexOf(skin), edges?.[i] ?? 0], i * 2);
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  g.setAttribute("uv", new BufferAttribute(new Float32Array(uvs), 2));
  g.setAttribute("made", new BufferAttribute(made, 2));
  g.setIndex(indices);
  return smoothNormals(g);
}

/** Names the material of a shape that was made elsewhere, such as a tube. */
export function madeOf<G extends BufferGeometry>(g: G, skin: Skin) {
  const n = g.getAttribute("position").count;
  g.setAttribute("made", new BufferAttribute(Float32Array.from({ length: n * 2 }, (_, i) => (i % 2 ? 0 : SKINS.indexOf(skin))), 2));
  return g;
}

/** Normals averaged over every vertex at the same place, so seams between patches never show as edges. */
export function smoothNormals(g: BufferGeometry) {
  const pos = g.getAttribute("position");
  const index = g.getIndex()!;
  const sums = new Map<string, Vector3>();
  const key = (i: number) => `${Math.round(pos.getX(i) * 2e3)},${Math.round(pos.getY(i) * 2e3)},${Math.round(pos.getZ(i) * 2e3)}`;
  const [a, b, c] = [new Vector3(), new Vector3(), new Vector3()];
  for (let t = 0; t < index.count; t += 3) {
    const ids = [index.getX(t), index.getX(t + 1), index.getX(t + 2)];
    a.fromBufferAttribute(pos, ids[0]!);
    b.fromBufferAttribute(pos, ids[1]!).sub(a);
    c.fromBufferAttribute(pos, ids[2]!).sub(a);
    b.cross(c); // length = twice the area, so large faces count for more
    for (const i of ids) {
      const k = key(i);
      const s = sums.get(k);
      if (s) s.add(b);
      else sums.set(k, b.clone());
    }
  }
  const normals = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) (sums.get(key(i)) ?? a.set(0, 1, 0)).clone().normalize().toArray(normals, i * 3);
  g.setAttribute("normal", new BufferAttribute(normals, 3));
  return g;
}

/** Coordinates along one axis: dense where the edge is rounded, sparse across the flat middle. */
function ruler(half: number, r: number, corner: number, middle: number) {
  const inner = half - r;
  const out: number[] = [];
  for (let i = 0; i < corner; i++) out.push(-inner - r * Math.tan((Math.PI / 4) * (1 - i / corner)));
  for (let i = 0; i <= middle; i++) out.push(-inner + (2 * inner * i) / middle);
  for (let i = corner - 1; i >= 0; i--) out.push(inner + r * Math.tan((Math.PI / 4) * (1 - i / corner)));
  return out;
}

export type Faces = { front: Region; back?: Region; side?: Region; top?: Region; bottom?: Region };

/** A box with rounded edges. `shape` then pushes its points into a loaf, a carton or a wedge. */
export function softBox(
  [w, h, d]: readonly [number, number, number],
  r: number,
  faces: Faces,
  { corner = 3, middle = [2, 8, 2] as readonly [number, number, number], shape, ...finish }: Finish & { corner?: number; middle?: readonly [number, number, number]; shape?: Shape } = {},
) {
  const half = [w / 2, h / 2, d / 2] as const;
  const rulers = half.map((x, i) => ruler(x, r, fewer(corner), fewer(middle[i]!)));
  const [positions, uvs, indices, edges] = [[] as number[], [] as number[], [] as number[], [] as number[]];
  const [p, q] = [new Vector3(), new Vector3()];
  const side = faces.side ?? faces.front;
  // [fixed axis, its sign, axis across, its direction, axis up, region]
  const sides: [number, number, number, number, number, Region][] = [
    [2, 1, 0, 1, 1, faces.front],
    [2, -1, 0, -1, 1, faces.back ?? faces.front],
    [0, 1, 2, -1, 1, side],
    [0, -1, 2, 1, 1, side],
    [1, 1, 0, 1, 2, faces.top ?? side],
    [1, -1, 0, 1, 2, faces.bottom ?? side],
  ];
  for (const [axis, sign, across, dir, up, [u0, v0, u1, v1]] of sides) {
    const start = positions.length / 3;
    const [A, B] = [rulers[across]!, rulers[up]!];
    for (const bValue of B) {
      for (const aValue of A) {
        p.setComponent(axis, sign * half[axis]!).setComponent(across, aValue).setComponent(up, bValue);
        for (let k = 0; k < 3; k++) q.setComponent(k, Math.min(half[k]! - r, Math.max(r - half[k]!, p.getComponent(k))));
        const s = (dir * aValue) / (2 * half[across]!) + 0.5;
        const t = bValue / (2 * half[up]!) + 0.5;
        p.sub(q).setLength(r);
        edges.push(1 - Math.max(Math.abs(p.x), Math.abs(p.y), Math.abs(p.z)) / r);
        p.add(q);
        shape?.(p);
        positions.push(p.x, p.y, p.z);
        uvs.push(u0 + (u1 - u0) * s, v0 + (v1 - v0) * (axis === 1 && sign > 0 ? 1 - t : t));
      }
    }
    // faces whose two in-plane axes make a left-handed pair with the outward normal are wound the other way
    const flip = (axis === 1 ? -sign : axis === 0 ? -sign : sign) < 0;
    const n = A.length;
    for (let j = 0; j < B.length - 1; j++) {
      for (let i = 0; i < n - 1; i++) {
        const [a, b, c, e] = [start + j * n + i, start + j * n + i + 1, start + (j + 1) * n + i, start + (j + 1) * n + i + 1];
        if (flip) indices.push(a, c, b, b, c, e);
        else indices.push(a, b, c, b, e, c);
      }
    }
  }
  return build(positions, uvs, indices, finish, edges);
}

/** Rounds the corners of a profile so a turned shape has no knife edges. */
export function rounded(points: readonly (readonly [number, number])[], r: number, fine = 4) {
  const steps = fewer(fine);
  const out: [number, number][] = [];
  points.forEach(([x, y], i) => {
    const [before, after] = [points[i - 1], points[i + 1]];
    if (!before || !after) {
      out.push([x, y]);
      return;
    }
    const to = ([px, py]: readonly [number, number]) => {
      const len = Math.hypot(px - x, py - y) || 1;
      const cut = Math.min(r, len / 2) / len;
      return [x + (px - x) * cut, y + (py - y) * cut] as const;
    };
    const [a, b] = [to(before), to(after)];
    for (let k = 0; k <= steps; k++) {
      const t = k / steps;
      out.push([(1 - t) ** 2 * a[0] + 2 * t * (1 - t) * x + t * t * b[0], (1 - t) ** 2 * a[1] + 2 * t * (1 - t) * y + t * t * b[1]]);
    }
  });
  return out;
}

/**
 * A shape turned on a wheel: [radius, height] from bottom to top. The label is printed twice round it, so its
 * middle faces the front and the back.
 */
export function turned(profile: readonly (readonly [number, number])[], [u0, v0, u1, v1]: Region, { around = 40, shape, ...finish }: Finish & { around?: number; shape?: Shape } = {}) {
  const [positions, uvs, indices] = [[] as number[], [] as number[], [] as number[]];
  const [low, high] = [profile[0]![1], profile[profile.length - 1]![1]];
  const p = new Vector3();
  const cols = fewer(around / 2, 3);
  for (let half = 0; half < 2; half++) {
    const start = positions.length / 3;
    for (const [r, y] of profile) {
      for (let i = 0; i <= cols; i++) {
        const angle = (i / cols - 0.5 + half) * Math.PI;
        p.set(Math.sin(angle) * r, y, Math.cos(angle) * r);
        shape?.(p);
        positions.push(p.x, p.y, p.z);
        uvs.push(u0 + (u1 - u0) * (i / cols), v0 + (v1 - v0) * ((y - low) / (high - low || 1)));
      }
    }
    for (let j = 0; j < profile.length - 1; j++) {
      for (let i = 0; i < cols; i++) {
        const [a, b, c, e] = [start + j * (cols + 1) + i, start + j * (cols + 1) + i + 1, start + (j + 1) * (cols + 1) + i, start + (j + 1) * (cols + 1) + i + 1];
        indices.push(a, b, c, b, e, c);
      }
    }
  }
  return build(positions, uvs, indices, finish);
}

/** An oval ring lying flat: the pull tab of a can. */
export function ring(rx: number, rz: number, thick: number, [u0, v0, u1, v1]: Region, { around: round = 28, ...finish }: Finish & { around?: number } = {}) {
  const [positions, uvs, indices] = [[] as number[], [] as number[], [] as number[]];
  const [around, sides] = [fewer(round), fewer(8)];
  for (let i = 0; i <= around; i++) {
    const a = (i / around) * Math.PI * 2;
    for (let j = 0; j <= sides; j++) {
      const b = (j / sides) * Math.PI * 2;
      const out = Math.cos(b) * thick;
      positions.push(Math.sin(a) * (rx + out), Math.sin(b) * thick, Math.cos(a) * (rz + out));
      uvs.push((u0 + u1) / 2, (v0 + v1) / 2);
      if (i < around && j < sides) {
        const [p, q] = [i * (sides + 1) + j, (i + 1) * (sides + 1) + j];
        indices.push(p, q, p + 1, p + 1, q, q + 1);
      }
    }
  }
  return build(positions, uvs, indices, finish);
}

/** A ball, pushed into an egg, a potato or a scoop by `shape`. */
export function ball(r: number, region: Region, { rows: high = 22, ...options }: Finish & { around?: number; rows?: number; shape?: Shape } = {}) {
  const rows = fewer(high);
  const profile = Array.from({ length: rows + 1 }, (_, i) => {
    const a = (i / rows - 0.5) * Math.PI;
    return [Math.max(1e-4, Math.cos(a) * r), Math.sin(a) * r] as const;
  });
  return turned(profile, region, options);
}

export function moved(g: BufferGeometry, x: number, y: number, z: number) {
  return g.translate(x, y, z);
}

export function joined(parts: BufferGeometry[]) {
  const g = mergeGeometries(parts);
  parts.forEach((p) => p.dispose());
  g.computeBoundingBox();
  const box = g.boundingBox!;
  g.translate(-(box.min.x + box.max.x) / 2, -(box.min.y + box.max.y) / 2, -(box.min.z + box.max.z) / 2); // turns about its middle
  g.computeBoundingBox();
  g.computeBoundingSphere();
  return g;
}
