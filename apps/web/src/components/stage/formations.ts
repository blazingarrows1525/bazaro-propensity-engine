import type { Home } from "./world";

/**
 * Where the twelve products stand in each scene. Everything is laid out inside a slot: the empty box the page
 * keeps free for the scene, measured in world units (1 = 100 CSS pixels), with its middle at 0, 0. The same
 * code therefore fits a wide screen and a phone.
 */
export type Slot = { w: number; h: number };
export const FORMATIONS = ["haul", "bars", "belt", "layers", "stands", "queue", "finale", "trio"] as const;
export type Formation = (typeof FORMATIONS)[number];
export type Scene = {
  /** heights for the bars (0 to 1), or null when no result is published: then all are equal */ values: readonly number[] | null;
  /** seconds, for the scenes that move on their own */ time: number;
  /** the products in a page header, by number */ cast?: readonly number[];
};

/** Rest size of each product at scale 1 (products.ts builds to these; products.test.ts checks). */
export const SIZES: readonly { w: number; h: number; d: number }[] = [
  { w: 1.15, h: 2.3, d: 1.15 }, // milk
  { w: 2.05, h: 1.02, d: 1.73 }, // cheese
  { w: 2.05, h: 1.3, d: 1.29 }, // bread
  { w: 1.61, h: 2.03, d: 1.61 }, // eggs
  { w: 1.86, h: 1.23, d: 2.0 }, // cream
  { w: 1.36, h: 2.41, d: 1.36 }, // juice
  { w: 2.24, h: 1.55, d: 1.7 }, // potatoes
  { w: 1.56, h: 2.79, d: 1.56 }, // ice cream
  { w: 1.28, h: 2.09, d: 1.28 }, // soda
  { w: 1.59, h: 2.0, d: 0.84 }, // peas
  { w: 2.35, h: 0.6, d: 0.6 }, // wrap
  { w: 1.45, h: 2.05, d: 0.56 }, // cereal
];
/** The angle each product shows best from: [rx, ry, rz]. */
const POSE: readonly (readonly [number, number, number])[] = [
  [0.22, -0.5, 0.04], [0.62, -0.5, 0.06], [0.3, 0.32, -0.05], [0.1, 0.12, 0.16], [0.34, -0.12, -0.06], [0.16, 0.16, 0.08],
  [0.2, 0.3, -0.1], [0.12, 0.2, -0.14], [0.26, 0.2, -0.08], [0.12, -0.34, 0.07], [0.5, 0.42, 0.1], [0.12, 0.42, -0.04],
];

const pose = (i: number, x: number, y: number, z: number, scale: number, turn: Partial<Pick<Home, "rx" | "ry" | "rz">> = {}): Home => {
  const [rx, ry, rz] = POSE[i]!;
  return { x, y, z, scale, rx, ry, rz, ...turn };
};
/** Scenes on a floor are seen from a little above and to one side: [rx, ry]. Pieces turn by the same angles. */
export const TILT = { bars: [0.24, 0.2], queue: [0.15, 0.5], belt: [0.13, 0.36] } as const;
export function tilted<P extends { x: number; y: number; z: number }>(p: P, [rx, ry]: readonly [number, number]): P {
  const x = p.x * Math.cos(ry) + p.z * Math.sin(ry);
  const z = p.z * Math.cos(ry) - p.x * Math.sin(ry);
  return { ...p, x, y: p.y * Math.cos(rx) - z * Math.sin(rx), z: p.y * Math.sin(rx) + z * Math.cos(rx) };
}
/** Stands a product on a tilted floor. */
const onFloor = (h: Home, tilt: readonly [number, number]): Home => (h.scale ? { ...tilted(h, tilt), rx: h.rx + tilt[0], ry: h.ry + tilt[1] } : h);
/** The thinnest a bar can be drawn, as a part of its width: its two rounded edges. */
const THIN = 0.13;

const OFF: Home = { x: 0, y: 0, z: -1, rx: 0, ry: 0, rz: 0, scale: 0 };

// ---------------------------------------------------------------- haul: the opening pile
/** Each nudged off the grid so it reads as a pile. Product numbers, row by row: four across in a wide box, three in a tall one. */
const HAUL = { wide: [5, 1, 9, 3, 0, 8, 2, 4, 11, 7, 6, 10], tall: [5, 1, 3, 0, 8, 9, 11, 2, 4, 7, 6, 10] } as const;
function haul(slot: Slot): Home[] {
  const tall = slot.w < slot.h * 1.1;
  const [across, down] = tall ? [3, 4] : [4, 3];
  const cell = tall ? Math.min(slot.w / 3.1, slot.h / 3.9) : Math.min(slot.w / 4.05, slot.h / 3.1);
  const spread = tall ? 0.95 : 1.03 * Math.min(1.3, slot.w / (4.05 * cell));
  const pile = POSE.map((_, i) => {
    const order = (HAUL[tall ? "tall" : "wide"] as readonly number[]).indexOf(i);
    const [c, r] = [order % across, Math.floor(order / across)];
    const x = ((c - (across - 1) / 2) * spread + (r % 2 ? 0.13 : -0.1)) * cell;
    const y = (((down - 1) / 2 - r) * (tall ? 0.93 : 1.02) + (c % 2 ? 0.15 : -0.12)) * cell;
    const front = i === 0 || i === 2 ? 0.5 : 0; // the milk and the bread come forward
    const size = (i === 10 ? 0.42 : i === 0 ? 0.52 : 0.48) * (slot.w < 5 ? 1.14 : 1);
    return pose(i, x, y, (front + (i % 3) * 0.1) * cell, cell * size, { rz: ((i * 7) % 5) * 0.09 - 0.18 });
  });
  // the whole pile inside its box and a little in from each side (a headline may reach into the box from the left):
  // a turned product is at most as wide as its diagonal
  const reach = Math.max(
    ...pile.map((h, i) => (Math.abs(h.x) + (Math.hypot(SIZES[i]!.w, SIZES[i]!.d) / 2) * h.scale) / (slot.w * 0.43)),
    ...pile.map((h, i) => (Math.abs(h.y) + (SIZES[i]!.h / 2) * h.scale) / (slot.h * 0.475)),
  );
  const k = Math.min(1, 1 / reach);
  return pile.map((h) => ({ ...h, x: h.x * k, y: h.y * k, z: h.z * k, scale: h.scale * k }));
}

// ---------------------------------------------------------------- bars: a group photo
export type Bar = { x: number; z: number; foot: number; width: number; height: number };
/** Six tall ones behind, six short ones in front, half a step to the side, so every one is seen. */
export function barLayout(slot: Slot, values: readonly number[] | null, count = 12): Bar[] {
  const columns = count / 2;
  const pitch = Math.min(slot.w / (columns + 0.75), slot.h / 4.1);
  const width = pitch * 0.82;
  const tallest = Math.min(slot.h - pitch * 2.36, slot.h * 0.62);
  const top = Math.max(...(values ?? [1]));
  // high enough that the tilt does not bring the front feet out under the slot, onto the caption below
  const foot = -slot.h / 2 + pitch * 0.6;
  return Array.from({ length: count }, (_, i) => {
    const back = i < columns;
    const c = back ? i : i - columns;
    const height = Math.max(width * THIN, values ? (tallest * values[i]!) / top : tallest * 0.34);
    return { x: (c - (columns - 1) / 2) * pitch + (back ? -0.25 : 0.25) * pitch, z: back ? -pitch * 0.7 : pitch * 0.7, foot, width, height };
  });
}
/** Where the price of a front bar goes: on its face, just under the edge, as on a shelf. Above the product it would hide the one behind. */
export function priceEdge(slot: Slot, values: readonly number[] | null, i: number) {
  const bar = barLayout(slot, values)[i]!;
  return tilted({ x: bar.x, y: bar.foot + bar.height - Math.min(bar.width * 0.3, bar.height * 0.5), z: bar.z + bar.width / 2 }, TILT.bars);
}
function bars(slot: Slot, { values }: Scene): Home[] {
  return barLayout(slot, values).map((bar, i) => {
    const size = SIZES[i]!;
    const scale = (bar.width * (i === 10 ? 1.3 : 0.94)) / Math.max(size.w, size.h * 0.86, size.d); // the long box may overhang
    return onFloor(pose(i, bar.x, bar.foot + bar.height + (size.h / 2) * scale, bar.z, scale, { rx: 0, rz: 0, ry: POSE[i]![1] * 0.7 - 0.1 }), TILT.bars);
  });
}

// ---------------------------------------------------------------- belt: through the scanner
export type Belt = { length: number; depth: number; top: number; scale: number; speed: number };
export function beltLayout(slot: Slot): Belt {
  const depth = Math.min(slot.h * 0.3, slot.w * 0.24, 2.4);
  return { length: slot.w * 1.45, depth, top: -slot.h * 0.2, scale: depth * 0.44, speed: Math.min(1.1, slot.w * 0.13) };
}
function belt(slot: Slot, { time }: Scene): Home[] {
  const b = beltLayout(slot);
  const gap = Math.max(b.depth * 1.02, b.length / 7);
  const track = gap * 12;
  return POSE.map((_, i) => {
    const x = ((((i * gap - time * b.speed) % track) + track) % track) - track / 2;
    const size = SIZES[i]!;
    const edge = b.length / 2 + 0.35; // beyond the ends they shrink away and come round again
    const scale = b.scale * Math.min(1, Math.max(0, (edge - Math.abs(x)) / 0.5));
    return onFloor(pose(i, x, b.top + (size.h / 2) * scale, 0, scale, { rx: 0, rz: 0, ry: POSE[i]![1] * 0.6 - 0.3 }), TILT.belt);
  });
}

/** Whether the arch at `x` reads this product: it stands in the arch, in sight, and is not flying past to another place. */
export const underArch = ({ p, home }: { p: { x: number }; home: { x: number; scale: number } }, x: number) =>
  home.scale > 0 && Math.abs(p.x - home.x) < 0.3 && Math.abs(p.x - x) < 0.12;

// ---------------------------------------------------------------- layers: the carton, opened
export type Layer = { y: number; height: number; width: number };
export const LAYERS = 5;
/** `open` runs from 0 (a closed carton) to 1 (five layers apart). */
export function layersLayout(slot: Slot, open: number): Layer[] {
  const width = Math.min(slot.w * 0.42, slot.h * 0.34);
  const height = Math.min(slot.h / 9.4, width * 0.34);
  const gap = height * 1.02 + open * Math.min(height * 0.72, slot.h * 0.09);
  return Array.from({ length: LAYERS }, (_, i) => ({ y: (i - 2) * gap - height * 0.35, height, width }));
}
function layers(slot: Slot, { time }: Scene): Home[] {
  const [rx, ry] = [slot.w * 0.4, slot.h * 0.3];
  const scale = Math.min(slot.w, slot.h) * 0.062;
  return POSE.map((_, i) => {
    if (i === 0) return OFF; // the milk is the carton that opened
    const a = (i / 11) * Math.PI * 2 + time * 0.22;
    return pose(i, Math.cos(a) * rx, Math.sin(a) * ry * 0.5 + Math.sin(a * 2) * 0.12, Math.sin(a) * rx * 0.75, scale, { rz: Math.sin(a) * 0.2 });
  });
}

// ---------------------------------------------------------------- stands: real and simulated
export type Stand = { x: number; y: number; radius: number };
export function standLayout(slot: Slot): [Stand, Stand] {
  const radius = Math.min(slot.w * 0.205, slot.h * 0.36);
  // a platform reaches 0.62 of its radius below the stand's centre (pieces.ts): it rests just above the slot's floor
  const y = Math.max(-slot.h * 0.27, -slot.h / 2 + 0.62 * radius + 0.22);
  return [{ x: -slot.w * 0.25, y, radius }, { x: slot.w * 0.25, y, radius }];
}
function stands(slot: Slot): Home[] {
  return POSE.map((_, i) => {
    const { x, y, radius } = standLayout(slot)[i < 6 ? 0 : 1];
    const k = i % 6;
    const back = k < 3;
    const scale = radius * 0.43;
    const size = SIZES[i]!;
    const across = ((back ? k : k - 3) - 1) * radius * 0.66;
    return pose(i, x + across, y + (size.h / 2) * scale + (back ? radius * 0.62 : 0.02), back ? -radius * 0.42 : radius * 0.42, scale, { rx: 0.05, rz: 0 });
  });
}

// ---------------------------------------------------------------- queue: ranked, best score first
export const QUEUE = 10;
export function queueLayout(slot: Slot, values: readonly number[] | null): Bar[] {
  const pitch = Math.min(slot.w / (QUEUE - 0.4), slot.h / 3);
  const tallest = Math.min(slot.h - pitch * 2.1, slot.h * 0.6);
  const top = Math.max(...(values ?? [1]));
  return Array.from({ length: QUEUE }, (_, i) => ({
    x: (i - (QUEUE - 1) / 2) * pitch, z: 0, foot: -slot.h * 0.36, width: pitch * 0.86,
    // a published rate, or an even staircase that claims nothing
    height: Math.max(pitch * 0.86 * THIN, values ? (tallest * values[i]!) / top : tallest * (0.7 - i * 0.055)),
  }));
}
function queue(slot: Slot, { values }: Scene): Home[] {
  const steps = queueLayout(slot, values);
  return POSE.map((_, i) => {
    const step = steps[i];
    if (!step) return OFF;
    const size = SIZES[i]!;
    const scale = (step.width * 1.02) / Math.max(size.w, size.h * 0.8, size.d);
    return onFloor(pose(i, step.x, step.foot + step.height + (size.h / 2) * scale, step.z, scale, { rx: 0, rz: 0, ry: POSE[i]![1] * 0.5 - 0.4 }), TILT.queue);
  });
}

// ---------------------------------------------------------------- finale: everyone takes a bow
/** One row of twelve, or two rows of six where a phone has no width for them. */
function finale(slot: Slot): Home[] {
  const rows = slot.w < slot.h * 2.6 ? 2 : 1;
  const across = 12 / rows;
  const pitch = slot.w / (across + 0.4);
  const scale = Math.min(pitch * (rows === 1 ? 0.62 : 0.56), slot.h * (rows === 1 ? 0.34 : 0.2));
  return POSE.map((_, i) => {
    const row = rows === 1 ? 0 : (i < across ? 0.25 : -0.25) * slot.h;
    const step = (i % 2 ? 0.16 : -0.14) * slot.h * (rows === 1 ? 0.6 : 0.12);
    return pose(i, ((i % across) - (across - 1) / 2) * pitch, row + step, (i % 3) * 0.2 * scale, scale, { rz: ((i * 5) % 7) * 0.06 - 0.18 });
  });
}

// ---------------------------------------------------------------- trio: a page header in the workspace
function trio(slot: Slot, { cast = [0, 2, 7] }: Scene): Home[] {
  const scale = Math.min(slot.w / 7, slot.h / 3.5);
  const apart = Math.min(slot.w / 3.05, scale * 2.6);
  return POSE.map((_, i) => {
    const k = cast.indexOf(i);
    if (k < 0) return OFF;
    const across = k - (cast.length - 1) / 2;
    return pose(i, across * apart, (k % 2 ? 0.72 : 0.46) * scale, (k % 2 ? 0.5 : 0) * scale, scale * (i === 7 ? 0.84 : 0.96), { rz: across * -0.13 });
  });
}

const MAKE: Record<Formation, (slot: Slot, scene: Scene) => Home[]> = { haul, bars, belt, layers, stands, queue, finale, trio };
export const formation = (name: Formation, slot: Slot, scene: Scene) => MAKE[name](slot, scene);
