import { Data3DTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping } from "three";
import { breathe } from "./breathe";

/**
 * Smooth noise in a block that repeats: each voxel holds the noise's slope (red, green, blue) and its value
 * (alpha). Worked out in the shader instead, every layer would add some sixty instructions, and Windows' shader
 * compiler took 16 seconds over them; as a texture a layer is one look-up, and distance blurs it away by itself.
 */
export const CELLS = 16; // the noise repeats after this many cells
const PER_CELL = 4;
const SIZE = CELLS * PER_CELL;
/** Slopes are stored from -SLOPE to SLOPE. */
export const SLOPE = 2;

let random = 1779033703;
const next = () => {
  random = Math.imul(random ^ (random >>> 15), random | 1);
  random ^= random + Math.imul(random ^ (random >>> 7), random | 61);
  return ((random ^ (random >>> 14)) >>> 0) / 4294967296;
};
const lattice = Float32Array.from({ length: CELLS ** 3 }, next);
const at = (x: number, y: number, z: number) => lattice[((z % CELLS) * CELLS + (y % CELLS)) * CELLS + (x % CELLS)]!;

/** One flat slice of the block. */
function slice(data: Uint8Array, k: number) {
  const byte = (v: number) => Math.max(0, Math.min(255, Math.round(v * 255)));
  const part = (v: number) => {
    const c = (v + 0.5) / PER_CELL;
    const i = Math.floor(c);
    const f = c - i;
    return [i, f * f * (3 - 2 * f), 6 * f * (1 - f)] as const;
  };
  const [z, w, dw] = part(k);
  for (let j = 0, o = k * SIZE * SIZE * 4; j < SIZE; j++) {
    const [y, v, dv] = part(j);
    for (let i = 0; i < SIZE; i++, o += 4) {
      const [x, u, du] = part(i);
      const [a, b, c, d, e, f, g, h] = [at(x, y, z), at(x + 1, y, z), at(x, y + 1, z), at(x + 1, y + 1, z), at(x, y, z + 1), at(x + 1, y, z + 1), at(x, y + 1, z + 1), at(x + 1, y + 1, z + 1)];
      const [k1, k2, k3, k4, k5, k6, k7] = [b - a, c - a, e - a, a - b - c + d, a - c - e + g, a - b - e + f, -a + b + c - d + e - f - g + h];
      data[o] = byte((du * (k1 + k4 * v + k6 * w + k7 * v * w)) / (2 * SLOPE) + 0.5);
      data[o + 1] = byte((dv * (k2 + k5 * w + k4 * u + k7 * w * u)) / (2 * SLOPE) + 0.5);
      data[o + 2] = byte((dw * (k3 + k6 * u + k5 * v + k7 * u * v)) / (2 * SLOPE) + 0.5);
      data[o + 3] = byte(a + k1 * u + k2 * v + k3 * w + k4 * u * v + k5 * v * w + k6 * w * u + k7 * u * v * w);
    }
  }
}

let block: Uint8Array<ArrayBuffer> | null = null;
/** Fills the block ahead of time, a few slices per task, so the page keeps answering meanwhile. Once a visit. */
export async function bakeNoise() {
  if (block) return;
  const data = new Uint8Array(SIZE ** 3 * 4);
  for (let k = 0; k < SIZE; k++) {
    slice(data, k);
    if (k % 8 === 7) await breathe();
  }
  block ??= data;
}

let texture: Data3DTexture | null = null;
/** The block as a texture. One object for every material; each drawing context uploads its own copy. */
export function noiseTexture() {
  if (texture) return texture;
  if (!block) {
    block = new Uint8Array(SIZE ** 3 * 4);
    for (let k = 0; k < SIZE; k++) slice(block, k);
  }
  texture = new Data3DTexture(block, SIZE, SIZE, SIZE);
  Object.assign(texture, { wrapS: RepeatWrapping, wrapT: RepeatWrapping, wrapR: RepeatWrapping, magFilter: LinearFilter, minFilter: LinearMipmapLinearFilter, generateMipmaps: true });
  texture.needsUpdate = true;
  return texture;
}
