import { CompressedCubeTexture, CubeReflectionMapping, DataUtils, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, LinearSRGBColorSpace, RGBAFormat } from "three";
import { breathe } from "./breathe";

/**
 * A photo studio in code: one big soft light above, a strip on each side, a glow from below and a pale room.
 *
 * three.js could filter such a room for rough surfaces itself, but it compiles four shaders to do so and holds
 * the page up while they compile. The room is four rectangles, so the same filter (GGX, seen along the normal)
 * is a small sum here, done once a visit. The result is what PMREMGenerator returns: a cube whose smaller levels
 * hold the light as rougher surfaces see it.
 */
type Vec = readonly [number, number, number];
type Panel = { at: Vec; x: Vec; y: Vec; z: Vec; far: number; w: number; h: number; light: Vec };

/** The room: light above, dark below, so a round thing has a bright side and a shaded one. */
export const ROOM: { ceiling: Vec; wall: Vec; floor: Vec } = { ceiling: [0.8, 0.83, 0.9], wall: [0.4, 0.42, 0.48], floor: [0.13, 0.13, 0.16] };
const SOFT = 0.35; // how wide the edge of a light is, in room units: no hard line in a reflection
const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: Vec): Vec => {
  const l = Math.hypot(...a);
  return [a[0] / l, a[1] / l, a[2] / l];
};
/** A w × h light at `at`, facing the middle of the room. */
const panel = (w: number, h: number, power: number, at: Vec, tint: Vec = [1, 1, 1]): Panel => {
  const z = unit([-at[0], -at[1], -at[2]]);
  const x = unit(cross([0, 1, 0], z));
  return { at, x, y: cross(z, x), z, far: -Math.hypot(...at), w: w / 2, h: h / 2, light: [tint[0] * power, tint[1] * power, tint[2] * power] };
};
const PANELS = [
  panel(9, 5, 8.5, [-2, 9, 4]),
  panel(2.6, 11, 14, [-9, 1, 4], [1, 0.97, 0.9]), // tall and strong: the long bright line down a can or a bottle
  panel(1.3, 9, 13, [9, 2, 2], [0.88, 0.94, 1]),
  panel(8, 1.2, 0.9, [0, -9, 4]),
];

/** Adds the light that arrives from direction (x, y, z), times `k`, to `out`. */
function look(x: number, y: number, z: number, k: number, out: number[]) {
  const s = Math.min(1, Math.abs(y) * 1.25);
  const [end, m] = [y > 0 ? ROOM.ceiling : ROOM.floor, s * s * (3 - 2 * s)];
  let r = ROOM.wall[0] + (end[0] - ROOM.wall[0]) * m;
  let g = ROOM.wall[1] + (end[1] - ROOM.wall[1]) * m;
  let b = ROOM.wall[2] + (end[2] - ROOM.wall[2]) * m;
  for (const p of PANELS) {
    const facing = x * p.z[0] + y * p.z[1] + z * p.z[2];
    if (facing >= -1e-4) continue; // the light is behind us
    const t = p.far / facing;
    const [hx, hy, hz] = [x * t - p.at[0], y * t - p.at[1], z * t - p.at[2]];
    const [du, dv] = [Math.abs(hx * p.x[0] + hy * p.x[1] + hz * p.x[2]), Math.abs(hx * p.y[0] + hy * p.y[1] + hz * p.y[2])];
    const [u, v] = [(p.w - du) / SOFT + 0.5, (p.h - dv) / SOFT + 0.5];
    if (u <= 0 || v <= 0) continue;
    // cloth over a lamp: brightest in the middle
    const on = Math.min(1, u) * Math.min(1, v) * (1 - 0.34 * (dv / p.h) ** 2);
    r += (p.light[0] - r) * on;
    g += (p.light[1] - g) * on;
    b += (p.light[2] - b) * on;
  }
  out[0]! += r * k;
  out[1]! += g * k;
  out[2]! += b * k;
}

/** What a surface of this roughness facing `n` sees, from `samples` directions spread over its highlight. */
export function seen(n: Vec, roughness: number, samples: number): Vec {
  const out = [0, 0, 0];
  if (samples === 1) {
    look(...n, 1, out);
    return [out[0]!, out[1]!, out[2]!];
  }
  const a2 = roughness ** 4;
  const tangent = unit(cross(Math.abs(n[2]) < 0.999 ? [0, 0, 1] : [1, 0, 0], n));
  const other = cross(n, tangent);
  let weight = 0;
  for (let i = 0; i < samples; i++) {
    // the GGX highlight seen along the normal, as three.js samples it (PMREMGenerator)
    const s = (i + 0.5) / samples;
    const q = 1 / (1 - s + a2 * s);
    const up = (1 - s - a2 * s) * q;
    if (up <= 0) break; // the rest would point into the surface
    const side = 2 * roughness * roughness * Math.sqrt(s * (1 - s)) * q;
    const phi = i * 2.399963229; // the golden angle spreads them evenly round the normal
    const [c, d] = [Math.cos(phi) * side, Math.sin(phi) * side];
    look(n[0] * up + tangent[0] * c + other[0] * d, n[1] * up + tangent[1] * c + other[1] * d, n[2] * up + tangent[2] * c + other[2] * d, up, out);
    weight += up;
  }
  return [out[0]! / weight, out[1]! / weight, out[2]! / weight];
}

/**
 * The six faces of a cube map: the direction of the point (u, v), each from -1 to 1. three.js mirrors x when it
 * reads a cube that was not drawn on the graphics card, so each face stores the light from (-x, y, z).
 */
const FACES: readonly ((u: number, v: number) => Vec)[] = [
  (u, v) => [1, -v, -u],
  (u, v) => [-1, -v, u],
  (u, v) => [u, 1, v],
  (u, v) => [u, -1, -v],
  (u, v) => [u, -v, 1],
  (u, v) => [-u, -v, -1],
];
/** Face size and directions summed per pixel, from a mirror to a fully rough surface. */
const LEVELS = [[128, 1], [64, 24], [32, 40], [16, 96], [8, 256]] as const;

type Level = { width: number; height: number; data: Uint16Array<ArrayBuffer> };
type Face = { width: number; height: number; mipmaps: Level[] };
/** One level of one face: what a surface of that level's roughness sees through each pixel. */
function paint(direction: (u: number, v: number) => Vec, level: number): Level {
  const [size, samples] = LEVELS[level]!;
  const roughness = 1 - Math.sqrt(1 - level / (LEVELS.length - 1)); // three.js's ladder (PMREMGenerator.lodToRoughness)
  const data = new Uint16Array(size * size * 4);
  for (let y = 0, i = 0; y < size; y++) {
    for (let x = 0; x < size; x++, i += 4) {
      const [dx, dy, dz] = direction(((x + 0.5) / size) * 2 - 1, ((y + 0.5) / size) * 2 - 1);
      const c = seen(unit([-dx, dy, dz]), roughness, samples);
      for (let k = 0; k < 3; k++) data[i + k] = DataUtils.toHalfFloat(c[k]!);
      data[i + 3] = 15360; // 1, as a half float
    }
  }
  return { width: size, height: size, data };
}
const SIZE = LEVELS[0][0];

let faces: Face[] | null = null;
/** Does the sums ahead of time, one level of one face per task, so the page keeps answering. Once a visit. */
export async function bakeStudio() {
  const done: Face[] = [];
  for (const direction of FACES) {
    const mipmaps: Level[] = [];
    for (let level = 0; level < LEVELS.length; level++) {
      if (faces) return;
      mipmaps.push(paint(direction, level));
      await breathe();
    }
    done.push({ width: SIZE, height: SIZE, mipmaps });
  }
  faces ??= done;
}

/** The studio as a texture for `scene.environment`: each renderer gets its own, all share the sums. */
export function studioLight() {
  faces ??= FACES.map((direction) => ({ width: SIZE, height: SIZE, mipmaps: LEVELS.map((_, level) => paint(direction, level)) }));
  const t = new CompressedCubeTexture(faces as unknown as ConstructorParameters<typeof CompressedCubeTexture>[0], RGBAFormat as never, HalfFloatType);
  Object.assign(t, { mapping: CubeReflectionMapping, colorSpace: LinearSRGBColorSpace, magFilter: LinearFilter, minFilter: LinearMipmapLinearFilter, isPMREMTexture: true });
  t.needsUpdate = true;
  return t;
}
