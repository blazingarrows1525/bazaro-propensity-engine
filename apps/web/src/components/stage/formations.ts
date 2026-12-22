import type { Box, Home } from "./world";

/**
 * Where the twelve products stand in each scene, and what they stand on. Everything is laid out inside a slot: the
 * box the page keeps free for the scene, measured in world units (1 = 100 CSS pixels), with its middle at 0, 0. The
 * same code therefore fits a wide screen and a phone.
 *
 * The shop itself (shelves, counters, walls) is a picture of each slot (public/stage/set-*.webp, made from the same
 * numbers). Its boards appear here once more as plain boxes, so that things can stand on them, be hidden by them and
 * throw a shadow on them. All of these are parts of the slot's height, because that is what the pictures scale with.
 */
export type Slot = { w: number; h: number; /** the narrow screens' layout, where a scene has one (NARROW) */ narrow?: boolean };
export const FORMATIONS = ["haul", "bars", "belt", "layers", "stands", "queue", "finale", "trio"] as const;
export type Formation = (typeof FORMATIONS)[number];
/** Scenes with a layout, and a picture, of their own for narrow screens. */
export const NARROW: Partial<Record<Formation, string>> = { haul: "(max-width: 79.99rem)", finale: "(max-width: 65.99rem)" };
export type Scene = {
  /** heights for the bars (0 to 1), or null when no result is published: then all are equal */ values: readonly number[] | null;
  /** seconds, for the scenes that move on their own */ time: number;
  /** the products in a page header, by number */ cast?: readonly number[];
};

/** Rest size of each product at scale 1 (products.ts builds to these; products.test.ts checks). */
export const SIZES: readonly { w: number; h: number; d: number }[] = [
  { w: 1.15, h: 2.3, d: 1.15 }, // milk
  { w: 2.05, h: 1.02, d: 1.73 }, // cheese
  { w: 2.05, h: 1.32, d: 1.31 }, // bread
  { w: 2.12, h: 1.92, d: 1.55 }, // eggs, the box open
  { w: 1.86, h: 1.23, d: 2.0 }, // cream
  { w: 1.36, h: 2.41, d: 1.36 }, // juice
  { w: 1.66, h: 1.88, d: 1.16 }, // potatoes, in their sack
  { w: 1.68, h: 1.48, d: 1.69 }, // ice cream
  { w: 1.28, h: 2.09, d: 1.28 }, // soda
  { w: 1.59, h: 2.0, d: 0.84 }, // peas
  { w: 2.36, h: 0.6, d: 0.62 }, // wrap
  { w: 1.45, h: 2.06, d: 0.58 }, // cereal
];
/** A shopkeeper never sets things down quite straight. */
const YAW = [-0.24, 0.3, 0.12, -0.12, 0.16, 0.14, -0.14, -0.1, 0.18, -0.16, 0.1, 0.26] as const;

/** The set a scene plays in. */
export type Scenery = {
  /** the floor is seen from a little above and to one side: [rx, ry] */ tilt: readonly [number, number];
  /** how far away the eye is, in slot heights */ eye: number;
  /** boards, counters and walls: they carry, hide and take shadows */ boxes: Box[];
  /** the products stand on those (or on the bars), and weight and friction do the rest */ stands: boolean;
};
export const TILT = { bars: [0.24, 0.2], queue: [0.2, 0.3], belt: [0.13, 0.36], layers: [0.2, 0], stands: [0.2, 0] } as const;
const FLAT = [0, 0] as const;
/** From the set's own frame to the page's: turned by its tilt. */
export function tilted<P extends { x: number; y: number; z: number }>(p: P, [rx, ry]: readonly [number, number]): P {
  const x = p.x * Math.cos(ry) + p.z * Math.sin(ry);
  const z = p.z * Math.cos(ry) - p.x * Math.sin(ry);
  return { ...p, x, y: p.y * Math.cos(rx) - z * Math.sin(rx), z: p.y * Math.sin(rx) + z * Math.cos(rx) };
}
/** The thinnest a bar can be drawn, as a part of its width: its two rounded edges. */
const THIN = 0.13;
const OFF: Home = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, scale: 0 };
/** On its foot, on something whose top is at `on`. */
const standing = (i: number, x: number, on: number, z: number, scale: number, ry: number = YAW[i]!): Home => ({ x, y: on + (SIZES[i]!.h / 2) * scale, z, rx: 0, ry, rz: 0, scale });
/** How much room a turned pack takes, from side to side and from front to back. */
const across = (i: number) => SIZES[i]!.w * Math.cos(YAW[i]!) + SIZES[i]!.d * Math.abs(Math.sin(YAW[i]!));
const depth = (i: number) => SIZES[i]!.d * Math.cos(YAW[i]!) + SIZES[i]!.w * Math.abs(Math.sin(YAW[i]!));
const total = (ids: readonly number[], room = across) => ids.reduce((sum, i) => sum + room(i), 0);
/** Sets packs side by side between x0 and x1 with the same gap between all of them, not quite in line. */
function line(homes: Home[], ids: readonly number[], [x0, x1]: readonly [number, number], on: number, z: number | ((i: number) => number), scale: number, room = across) {
  const gap = (x1 - x0 - total(ids, room) * scale) / ids.length;
  let x = x0 + gap / 2;
  ids.forEach((i, k) => {
    const wide = room(i) * scale;
    homes[i] = standing(i, x + wide / 2, on, typeof z === "number" ? z + (k % 2 ? 0.05 : -0.05) * scale : z(i), scale);
    x += wide + gap;
  });
}
const nowhere = () => Array.from({ length: 12 }, () => OFF);

// ---------------------------------------------------------------- shelves: the opening, the closing row, the page headers
/** The tops of the boards, and how far they reach back and forward, in slot heights. The set pictures use the same numbers. */
export const SHELVES = {
  three: { tops: [0.191, -0.127, -0.445], back: -0.168, front: 0.14 },
  two: { tops: [0.05, -0.43], back: -0.32, front: 0.4 },
  one: { tops: [-0.4], back: -0.5, front: 0.62 },
  small: { tops: [-0.37], back: -0.3, front: 0.36 },
} as const;
/** Every pack once, tall ones at the back. Product numbers, tier by tier. */
const STOCK: Record<Exclude<Shelving, "small">, readonly { back: readonly number[]; front?: readonly number[] }[]> = {
  three: [{ back: [5, 7, 3, 11] }, { back: [2, 8, 1, 9] }, { back: [6, 0, 4] }],
  two: [{ back: [5, 9, 0, 11], front: [1, 10, 4] }, { back: [8, 6, 3], front: [2, 7] }],
  one: [{ back: [5, 9, 0, 11, 8, 6, 3], front: [1, 10, 4, 2, 7] }],
};
type Shelving = keyof typeof SHELVES;
/** Beside the headline there is room for three boards; under it, on narrow screens, for two, two packs deep. */
export const shelving = (name: Formation, slot: Slot): Shelving => (name === "trio" ? "small" : slot.narrow ? "two" : name === "haul" ? "three" : "one");
const THICK = 0.02;
/** Where the shelf beside the headline, and the small one in a page header, begin: left of the middle, in slot heights. */
const [POST, SMALL] = [0.462, 0.735];
function shelves(name: Formation, slot: Slot): Scenery {
  const { tops, back, front } = SHELVES[shelving(name, slot)];
  const { w, h } = slot;
  const far = 2 * Math.max(w, h);
  const start = name === "haul" && !slot.narrow ? -POST * h : name === "trio" ? -SMALL * h : -far; // where the boards begin
  const boxes: Box[] = tops.map((top) => ({ x: (start + far) / 2, y: (top - THICK / 2) * h, z: ((back + front) / 2) * h, w: far - start, h: THICK * h, d: (front - back) * h }));
  // nothing falls down behind the shelf; in a page header there is a wall
  // the wall behind. In a page header it takes shadows, but only over the board: under it lies the board's own
  boxes.push({ x: 0, y: name === "trio" ? (tops[0]! + 2) * h : 0, z: back * h - 0.5, w: 2 * far, h: 4 * h, d: 1, bare: name !== "trio", shade: 0.4 });
  // nor rolls off behind the headline, or out of the window
  if (name === "haul") for (const x of [start === -far ? -w / 2 - 0.5 : start - 0.5, w / 2 + 0.5]) boxes.push({ x, y: 0, z: 0, w: 1, h: 4 * h, d: h, bare: true });
  return { tilt: FLAT, eye: name === "trio" ? 4 : name === "finale" && !slot.narrow ? 3.4 : 2.2, boxes, stands: true };
}
function stock(name: "haul" | "finale", slot: Slot): Home[] {
  const kind = shelving(name, slot) as Exclude<Shelving, "small">;
  const { tops } = SHELVES[kind];
  const { h } = slot;
  // a row is as wide as its board is high, not as wide as the window: so it stays where the picture of the shelf has it
  const w = Math.min(slot.w * 0.97, h * { three: 0.83, two: 1.3, one: 3.3 }[kind]);
  const room = (kind === "three" ? tops[0] - tops[1]! - 0.055 : kind === "two" ? tops[0] - tops[1]! - 0.07 : 0.82) * h;
  // the long box lies in front of the potatoes, so the two share one place
  const wide = (i: number) => (kind === "three" && i === 6 ? SIZES[10]!.w : across(i));
  const tiers = STOCK[kind];
  const scale = Math.min(room / 2.41, ...tiers.flatMap(({ back, front = [] }) => [(w * 0.985) / total(back, wide), front.length ? (w * (1 - 1 / back.length / 1.3) * 0.99) / total(front) : Infinity]));
  const homes = nowhere();
  tiers.forEach(({ back, front }, t) => {
    const [on, span] = [tops[t]! * h, [-w / 2, w / 2] as const];
    line(homes, back, span, on, front ? (i) => -(depth(i) / 2 + 0.04) * scale : 0, scale, wide);
    // the low ones in front, one in each gap between the tall ones
    const inset = front ? w / back.length / 2.6 : 0;
    if (front) line(homes, front, [inset - w / 2, w / 2 - inset], on, (i) => (depth(i) / 2 + 0.04) * scale, scale, wide);
  });
  if (kind === "three") {
    const { x } = homes[6]!;
    homes[6] = standing(6, x, tops[2]! * h, -0.42 * scale, scale);
    homes[10] = standing(10, x, tops[2]! * h, 0.72 * scale, scale);
  }
  return homes;
}
/** Three groceries in a page header, on a small board. */
function trio({ w, h }: Slot, { cast = [0, 2, 7] }: Scene): Home[] {
  const scale = Math.min((w * 0.86) / (total(cast) + 0.18 * cast.length), (h * 0.8) / 2.41);
  const half = ((total(cast) + 0.18 * cast.length) * scale) / 2;
  const homes = nowhere();
  line(homes, cast, [-half, half], SHELVES.small.tops[0] * h, 0, scale);
  return homes;
}

// ---------------------------------------------------------------- a painted corner of the shop: a counter against a wall
/** The counter's top, how far it reaches back to the wall and forward to its edge, in slot heights. */
export const COUNTER = { top: -0.335, back: -0.36, front: 0.31 };
const LOW = { ...COUNTER, top: -0.4 };
/** The panel behind the counter ends at a ledge; over it the picture shows the shop, out of reach. */
const LEDGE = 0.04;
const corner = ({ h }: Slot, { top, back, front }: typeof COUNTER): Box[] => [
  { x: 0, y: (top - 0.15) * h, z: ((back + front) / 2) * h, w: 6 * h, h: 0.3 * h, d: (front - back) * h },
  { x: 0, y: ((top + LEDGE) / 2) * h, z: back * h - 0.5, w: 6 * h, h: (LEDGE - top) * h, d: 1, shade: 0.3 },
  { x: 0, y: (LEDGE + 1) * h, z: back * h - 0.5, w: 6 * h, h: 2 * h, d: 1, bare: true },
];

export type Bar = { x: number; z: number; foot: number; width: number; height: number };
/** Six tall ones behind, six short ones in front, so every one is seen. */
export function barLayout(slot: Slot, values: readonly number[] | null, count = 12): Bar[] {
  const columns = count / 2;
  const pitch = Math.min(slot.w / (columns + 0.65), slot.h / 5.5);
  const width = pitch * 0.82;
  const tallest = Math.min(slot.h * 0.8 - pitch * 1.12, slot.h * 0.54);
  const top = Math.max(...(values ?? [1]));
  return Array.from({ length: count }, (_, i) => {
    const back = i < columns;
    const c = back ? i : i - columns;
    const height = Math.max(width * THIN, values ? (tallest * values[i]!) / top : tallest * 0.56);
    // seen turned a little to one side, this is what puts the back row in the gaps of the front row
    return { x: (c - (columns - 1) / 2) * pitch + (back ? -0.13 : 0.11) * pitch, z: (back ? -0.7 : 0.62) * pitch, foot: COUNTER.top * slot.h, width, height };
  });
}
/** Where the price of a front bar goes: on its face, just under the edge, as on a shelf. Above the product it would hide the one behind. */
export function priceEdge(slot: Slot, values: readonly number[] | null, i: number) {
  const bar = barLayout(slot, values)[i]!;
  return { x: bar.x, y: bar.foot + bar.height - Math.min(bar.width * 0.3, bar.height * 0.5), z: bar.z + bar.width / 2 };
}
const fitting = (i: number, width: number) => (width * (i === 10 ? 1.25 : 0.94)) / Math.max(SIZES[i]!.w, SIZES[i]!.h * 0.86, SIZES[i]!.d); // the long box may overhang
function bars(slot: Slot, { values }: Scene): Home[] {
  return barLayout(slot, values).map((bar, i) => standing(i, bar.x, bar.foot + bar.height, bar.z, fitting(i, bar.width), YAW[i]! * 0.8 - 0.1));
}

export const QUEUE = 10;
/** Ranked, best score first. */
export function queueLayout(slot: Slot, values: readonly number[] | null): Bar[] {
  const pitch = Math.min(slot.w / (QUEUE + 0.8), slot.h / 8.6);
  const tallest = Math.min(slot.h * 0.8 - pitch * 1.2, slot.h * 0.52);
  const top = Math.max(...(values ?? [1]));
  return Array.from({ length: QUEUE }, (_, i) => ({
    // a little to the right: its near end, on the left, looks larger
    x: (i - (QUEUE - 1) / 2 + 0.2) * pitch, z: 0, foot: COUNTER.top * slot.h, width: pitch * 0.86,
    // a published rate, or an even staircase that claims nothing
    height: Math.max(pitch * 0.86 * THIN, values ? (tallest * values[i]!) / top : tallest * (0.7 - i * 0.055)),
  }));
}
function queue(slot: Slot, { values }: Scene): Home[] {
  const steps = queueLayout(slot, values);
  return SIZES.map((_, i) => {
    const step = steps[i];
    return step ? standing(i, step.x, step.foot + step.height, step.z, fitting(i, step.width) * 1.06, YAW[i]! * 0.7 - 0.2) : OFF;
  });
}

// ---------------------------------------------------------------- layers: the carton, opened
export type Layer = { y: number; height: number; width: number };
export const LAYERS = 5;
/** `open` runs from 0 (a closed carton) to 1 (five layers apart). The lowest one stands on the counter. */
export function layersLayout(slot: Slot, open: number): Layer[] {
  const width = Math.min(slot.w * 0.37, slot.h * 0.32);
  const height = Math.min(slot.h / 9.8, width * 0.32);
  const gap = height * 1.02 + open * Math.min(height * 0.62, slot.h * 0.075);
  return Array.from({ length: LAYERS }, (_, i) => ({ y: LOW.top * slot.h + height * 0.5 + i * gap, height, width }));
}
/** The other eleven stand round it on the counter, tall ones at the back. */
const ROUND = [
  { side: -1, rows: [[5, 3], [4, 2], [1]] },
  { side: 1, rows: [[11, 8], [6, 9], [7, 10]] },
] as const;
function layers(slot: Slot): Home[] {
  const [near, far] = [layersLayout(slot, 1)[0]!.width * 0.74, Math.min(slot.w, slot.h * 0.86) * 0.49];
  const scale = (far - near) / 4.3;
  const homes = nowhere();
  for (const { side, rows } of ROUND) {
    rows.forEach((ids, r) => line(homes, ids, side < 0 ? [-far, -near] : [near, far], LOW.top * slot.h, (r - 0.9) * 2.15 * scale, scale));
  }
  return homes;
}

// ---------------------------------------------------------------- stands: real and simulated
/** Two steps, the back one higher. `y` is the top of the front step. */
export type Stand = { x: number; y: number; radius: number };
export const STEP_UP = 0.62;
export function standLayout(slot: Slot): [Stand, Stand] {
  const radius = Math.min(slot.w * 0.205, slot.h * 0.45);
  return [-1, 1].map((side) => ({ x: side * slot.w * 0.26, y: -slot.h * 0.36 + radius * 0.16, radius })) as [Stand, Stand];
}
/** A table on either side with two steps on it. The right one is only drawn: nothing throws a shadow there. */
const steps = (slot: Slot): Box[] =>
  standLayout(slot).flatMap(({ x, y, radius: r }, side) => [
    { x, y: y - r * 0.1, z: r * 0.42, w: r * 2.3, h: r * 0.2, d: r * 0.9, bare: side === 1 },
    { x, y: y + r * (STEP_UP / 2 - 0.1), z: -r * 0.42, w: r * 2.3, h: r * (STEP_UP + 0.2), d: r * 0.8, bare: side === 1 },
    { x: x * 1.1, y: y - r * 0.7, z: 0.05 * r, w: slot.w * 0.47, h: r, d: 3.6 * r, bare: side === 1, shade: 0 }, // the steps' own shadow is in the picture
  ]);
function stands(slot: Slot): Home[] {
  const homes = nowhere();
  standLayout(slot).forEach(({ x, y, radius: r }, side) => {
    const span = [x - r * 1.12, x + r * 1.12] as const;
    line(homes, side ? [6, 8, 11] : [0, 2, 5], span, y + r * STEP_UP, -0.42 * r, r * 0.32); // the tall ones on the upper step
    line(homes, side ? [10, 7, 9] : [4, 1, 3], span, y, 0.42 * r, r * 0.32);
  });
  return homes;
}

// ---------------------------------------------------------------- belt: through the scanner
export type Belt = { length: number; depth: number; top: number; scale: number; speed: number };
export function beltLayout(slot: Slot): Belt {
  const depth = Math.min(slot.h * 0.34, slot.w * 0.27, 2.6);
  return { length: slot.w * 1.45, depth, top: -slot.h * 0.2, scale: depth * 0.46, speed: Math.min(1.1, slot.w * 0.13) };
}
function belt(slot: Slot, { time }: Scene): Home[] {
  const b = beltLayout(slot);
  const gap = Math.max(b.depth * 1.02, b.length / 7);
  const track = gap * 12;
  return SIZES.map((_, i) => {
    const x = ((((i * gap - time * b.speed) % track) + track) % track) - track / 2;
    const edge = b.length / 2 + 0.35; // beyond the ends they shrink away and come round again
    return standing(i, x, b.top, 0, b.scale * Math.min(1, Math.max(0, (edge - Math.abs(x)) / 0.5)), YAW[i]! - 0.2);
  });
}
/** Whether the arch reads this product: it stands in the arch, in sight, and is not flying past to another place. */
export const underArch = ({ p, home }: { p: { x: number }; home: { x: number; scale: number } }) => home.scale > 0 && Math.abs(p.x - home.x) < 0.3 && Math.abs(p.x) < 0.12;

const MAKE: Record<Formation, (slot: Slot, scene: Scene) => Home[]> = { haul: (s) => stock("haul", s), finale: (s) => stock("finale", s), bars, belt, layers, stands, queue, trio };
/** Where each product stands, in the set's own frame. */
export const formation = (name: Formation, slot: Slot, scene: Scene) => MAKE[name](slot, scene);

export function scenery(name: Formation, slot: Slot): Scenery {
  if (name === "bars" || name === "queue") return { tilt: TILT[name], eye: 2.6, boxes: corner(slot, COUNTER), stands: true };
  if (name === "layers") {
    const { width } = layersLayout(slot, 1)[0]!;
    const carton: Box = { x: 0, y: (LOW.top + 0.4) * slot.h, z: 0, w: width * 1.15, h: 0.8 * slot.h, d: width * 1.15, bare: true };
    return { tilt: TILT.layers, eye: 2.6, boxes: [...corner(slot, LOW), carton], stands: true };
  }
  if (name === "stands") return { tilt: TILT.stands, eye: 3.4, boxes: steps(slot), stands: true };
  if (name === "belt") return { tilt: TILT.belt, eye: 4, boxes: [], stands: false };
  return shelves(name, slot);
}
