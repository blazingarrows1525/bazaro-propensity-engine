import { Euler, Quaternion, Vector3 } from "three";

/**
 * The physics of the groceries. Each one is a stiff body with weight, corners and friction: it stands on a shelf,
 * tips over when it is pushed near the top, rolls when it is round, and bumps into its neighbours. A few springs on
 * top of that give soft packs a little give: a lean, a squash and one dent under a finger.
 *
 * Collisions compare points spread over one shape with the distance to the other ("how far inside am I, and which
 * way is out?") 240 times a second, and solve all the contacts together. That is plenty for twelve products, needs no
 * library, and lets boxes stand still.
 *
 * Units: 1 = 100 CSS pixels, seconds. Everything is relative to the set the products stand in, so the page can scroll
 * without anything noticing.
 */
export type Home = { x: number; y: number; z: number; rx: number; ry: number; rz: number; scale: number };
/** Something that stays put: a shelf board, a bar, a counter. Its middle, its size, and how fast it is rising. */
export type Box = { x: number; y: number; z: number; w: number; h: number; d: number; vy?: number; /** holds things back, but there is nothing to see there, so no shadow falls on it */ bare?: boolean; /** how strongly a shadow shows on it, 1 unless told otherwise: a wall is far from what throws it */ shade?: number };
/** What a product is to the touch, at scale 1. `soft`: 0 for a can, 1 for a loaf. */
export type Solid = { kind: "box" | "drum"; w: number; h: number; d: number; soft: number };
export type Mood = {
  /** there is something to stand on; without it springs hold every product at its place */ stands: boolean;
  /** those springs (1/s²) and their damping ratio */ pull: number;
  calm: number;
};
type State = "held up" | "flying" | "loose";

/** Gravity. A real carton falls 150 of these units a second squared; at that size it would be over before it is seen. */
export const G = 58;
const STEP = 1 / 240;
const ROUNDS = 8;
const EDGE = 0.05; // how round the corners are
const [GRIP, SLIP] = [0.55, 0.34]; // friction on a board, and between two packs
const BOUNCE = 0.24;
const KNOCK = 1.1; // slower contacts than this do not bounce
const PATIENCE = 6; // seconds before a product that was knocked over is put back
const [TOP_SPEED, TOP_SPIN] = [42, 26];
/** natural frequency (rad/s) and damping ratio of each kind of softness */
const LEAN = { w: 17, z: 0.16, gain: 2.6, max: 0.3 };
const SQUASH = { w: 21, z: 0.17, gain: 2.6, max: 0.24 };
const DENT = { w: 27, z: 0.17 };
const TURN = { k: 40, z: 0.5 };
const POP = { w: 14, z: 0.75 };
const HAND = { k: 320, z: 0.75 };

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const [a, local] = [new Vector3(), new Vector3()];
const [inverse, error, spin] = [new Quaternion(), new Quaternion(), new Quaternion()];
const euler = new Euler();
/** where the last distance was measured to: the way out of the shape */
const out = new Vector3();

/** Points spread over the shape, a corner's rounding inside its surface. */
function shell({ kind, w, h, d }: Solid) {
  const [x, y, z] = [w / 2 - EDGE, h / 2 - EDGE, d / 2 - EDGE];
  const points: number[] = [];
  if (kind === "box") {
    for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) for (const k of [-1, 0, 1]) if (i || j || k) points.push(i * x, j * y, k * z);
  } else {
    for (const j of [-1, 0, 1]) for (let n = 0; n < 12; n++) points.push(Math.sin((n * Math.PI) / 6) * x, j * y, Math.cos((n * Math.PI) / 6) * z);
    points.push(0, y, 0, 0, -y, 0);
  }
  return points;
}

/** Distance from (x, y, z) to a box of half size (hx, hy, hz) round the origin, negative inside; `out` gets the way out. */
function toBox(x: number, y: number, z: number, hx: number, hy: number, hz: number) {
  const [qx, qy, qz] = [Math.abs(x) - hx, Math.abs(y) - hy, Math.abs(z) - hz];
  const [sx, sy, sz] = [x < 0 ? -1 : 1, y < 0 ? -1 : 1, z < 0 ? -1 : 1];
  if (qx <= 0 && qy <= 0 && qz <= 0) {
    if (qy >= qx && qy >= qz) out.set(0, sy, 0);
    else if (qx >= qz) out.set(sx, 0, 0);
    else out.set(0, 0, sz);
    return Math.max(qx, qy, qz);
  }
  out.set(qx > 0 ? qx * sx : 0, qy > 0 ? qy * sy : 0, qz > 0 ? qz * sz : 0);
  const far = out.length();
  out.divideScalar(far);
  return far;
}
/** The same for a drum standing on its end. */
function toDrum(x: number, y: number, z: number, r: number, hy: number) {
  const across = Math.hypot(x, z) || 1e-6;
  const [qr, qy] = [across - r, Math.abs(y) - hy];
  const [cx, cz, sy] = [x / across, z / across, y < 0 ? -1 : 1];
  if (qr <= 0 && qy <= 0) {
    if (qy > qr) out.set(0, sy, 0);
    else out.set(cx, 0, cz);
    return Math.max(qr, qy);
  }
  const [ur, uy] = [Math.max(qr, 0), Math.max(qy, 0)];
  const far = Math.hypot(ur, uy);
  out.set((cx * ur) / far, (sy * uy) / far, (cz * ur) / far);
  return far;
}

type Flight = { t: number; time: number; from: Vector3; rise: number; q: Quaternion; axis: Vector3; turns: number; bulge: number; /** its height when the flight was planned */ aimed: number; /** another place than home */ to: Vector3 | null };

export class Body {
  readonly p = new Vector3();
  readonly v = new Vector3();
  readonly q = new Quaternion();
  readonly w = new Vector3();
  state: State = "held up";
  scale = 0;
  private scaleV = 0;
  readonly bend = new Vector3();
  readonly bendV = new Vector3();
  squash = 0;
  squashV = 0;
  poke = 0;
  private pokeV = 0;
  /** where the dent is, in object space */
  readonly pokeAt = new Vector3(0, 0, 1);
  dim = 0;
  dimTo = 0;
  ghost = 0;
  ghostTo = 0;
  home: Home = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, scale: 1 };
  readonly homeQ = new Quaternion();
  /** the point the hand is holding it at, while held */
  held: Vector3 | null = null;
  /** when somebody last had a hand in this, in world seconds */
  touched = -1e9;
  flight: Flight | null = null;
  /** seconds without moving; asleep when long enough */
  quiet = 0;
  asleep = false;
  /** against something, in this step */ touching = false;
  /** the inverse of its mass and inertia, for this step */ private light = 0;
  private readonly turns = [0, 0, 0, 0, 0, 0];
  readonly shell: number[];
  /** how far its furthest corner is from its middle */
  readonly reach: number;
  private readonly before = new Vector3();

  constructor(
    readonly solid: Solid,
    readonly seed: number,
  ) {
    this.shell = shell(solid);
    this.reach = Math.hypot(solid.w, solid.h, solid.d) / 2;
  }

  setHome(h: Home) {
    this.home = h;
    this.homeQ.setFromEuler(euler.set(h.rx, h.ry, h.rz));
  }
  /** Stands at its place with no motion left over. */
  settle() {
    this.p.set(this.home.x, this.home.y, this.home.z);
    this.q.copy(this.homeQ);
    this.v.set(0, 0, 0);
    this.w.set(0, 0, 0);
    this.scale = this.home.scale;
    this.scaleV = this.squash = this.squashV = this.poke = this.pokeV = this.quiet = 0;
    this.bend.set(0, 0, 0);
    this.bendV.set(0, 0, 0);
    this.dim = this.dimTo;
    this.ghost = this.ghostTo;
    this.flight = this.held = null;
    this.asleep = false;
    if (this.state === "flying") this.state = "loose";
  }
  wake() {
    this.asleep = false;
    this.quiet = 0;
  }
  /** How far it is from where it belongs: distance (up and down only when someone moved it: a bar may still be rising), and radians. */
  off() {
    return [Math.hypot(this.home.x - this.p.x, this.touched < 0 ? 0 : this.home.y - this.p.y, this.home.z - this.p.z), this.q.angleTo(this.homeQ)] as const;
  }

  /** The distance from a point to this body's surface, negative inside; `out` gets the way out, in the set's frame. */
  distance(x: number, y: number, z: number) {
    const { w, h, d, kind } = this.solid;
    const s = this.scale;
    const e = EDGE * s;
    local.set(x, y, z).sub(this.p).applyQuaternion(inverse.copy(this.q).invert());
    const far = (kind === "box" ? toBox(local.x, local.y, local.z, (w / 2) * s - e, (h / 2) * s - e, (d / 2) * s - e) : toDrum(local.x, local.y, local.z, (Math.min(w, d) / 2) * s - e, (h / 2) * s - e)) - e;
    out.applyQuaternion(this.q);
    return far;
  }

  /** Works out, once a step, how easily it is moved and turned: the inverse of its mass, and of its inertia as it lies now. */
  ready() {
    const { w, h, d, kind } = this.solid;
    const s = Math.max(0.05, this.scale);
    const I = this.turns;
    if (this.held || this.asleep || this.state === "flying") {
      this.light = 0;
      I.fill(0);
    } else {
      this.light = 1 / (w * h * d * s ** 3);
      const k = (12 * this.light) / (s * s);
      const [ix, iy, iz] = kind === "box" ? [k / (h * h + d * d), k / (w * w + d * d), k / (w * w + h * h)] : [k / (0.75 * w * w + h * h), k / (1.5 * w * w), k / (0.75 * w * w + h * h)];
      const { x, y, z, w: o } = this.q;
      const [r0, r1, r2] = [1 - 2 * (y * y + z * z), 2 * (x * y - o * z), 2 * (x * z + o * y)];
      const [r3, r4, r5] = [2 * (x * y + o * z), 1 - 2 * (x * x + z * z), 2 * (y * z - o * x)];
      const [r6, r7, r8] = [2 * (x * z - o * y), 2 * (y * z + o * x), 1 - 2 * (x * x + y * y)];
      I[0] = r0 * r0 * ix + r1 * r1 * iy + r2 * r2 * iz;
      I[1] = r0 * r3 * ix + r1 * r4 * iy + r2 * r5 * iz;
      I[2] = r0 * r6 * ix + r1 * r7 * iy + r2 * r8 * iz;
      I[3] = r3 * r3 * ix + r4 * r4 * iy + r5 * r5 * iz;
      I[4] = r3 * r6 * ix + r4 * r7 * iy + r5 * r8 * iz;
      I[5] = r6 * r6 * ix + r7 * r7 * iy + r8 * r8 * iz;
    }
  }
  /** Pushes at a point (relative to its middle) with the impulse (x, y, z). */
  hit(rx: number, ry: number, rz: number, x: number, y: number, z: number) {
    const { v, w, light, turns: I } = this;
    v.x += x * light;
    v.y += y * light;
    v.z += z * light;
    const [tx, ty, tz] = [ry * z - rz * y, rz * x - rx * z, rx * y - ry * x];
    w.x += I[0]! * tx + I[1]! * ty + I[2]! * tz;
    w.y += I[1]! * tx + I[3]! * ty + I[4]! * tz;
    w.z += I[2]! * tx + I[4]! * ty + I[5]! * tz;
  }
  /** How easily that point gives way along n. */
  gives(rx: number, ry: number, rz: number, x: number, y: number, z: number) {
    const I = this.turns;
    const [tx, ty, tz] = [ry * z - rz * y, rz * x - rx * z, rx * y - ry * x];
    return this.light + tx * (I[0]! * tx + I[1]! * ty + I[2]! * tz) + ty * (I[1]! * tx + I[3]! * ty + I[4]! * tz) + tz * (I[2]! * tx + I[4]! * ty + I[5]! * tz);
  }

  /** A finger lands at `point`, pushing along `dir`: a shove where it hits, and a dent if the pack is soft. */
  pokeFrom(point: Vector3, dir: Vector3, strength: number) {
    const { soft } = this.solid;
    this.wake();
    a.copy(point).sub(this.p);
    this.ready();
    const push = (4.6 * strength) / (this.light || Infinity);
    this.hit(a.x, a.y, a.z, dir.x * push, dir.y * push, dir.z * push);
    this.touched = Infinity; // the world notes the time
    inverse.copy(this.q).invert();
    this.pokeAt.copy(point).sub(this.p).applyQuaternion(inverse).divideScalar(this.scale || 1);
    this.pokeV += 6 * strength * soft;
    local.copy(dir).applyQuaternion(inverse);
    this.bendV.x += local.x * 4 * strength * soft;
    this.bendV.z += local.z * 4 * strength * soft;
    this.squashV -= 2 * strength * soft;
  }
  /** Inside, a pack feels a knock along (nx, ny, nz), `power` in units per second. */
  jar(nx: number, ny: number, nz: number, power: number) {
    const { soft } = this.solid;
    if (!soft) return;
    local.set(nx, ny, nz).applyQuaternion(inverse.copy(this.q).invert());
    const hit = clamp(power, 0, 12) * soft;
    this.squashV -= Math.abs(local.y) * hit * 0.26;
    this.bendV.x += local.x * hit * 0.2;
    this.bendV.z += local.z * hit * 0.2;
  }

  /** Springs towards its home: the way things move while carried, on the belt, or held in the air. */
  private spring(h: number, x: number, y: number, z: number, k: number, damp: number) {
    const c = 2 * damp * Math.sqrt(k);
    this.v.x += (k * (x - this.p.x) - c * this.v.x) * h;
    this.v.y += (k * (y - this.p.y) - c * this.v.y) * h;
    this.v.z += (k * (z - this.p.z) - c * this.v.z) * h;
  }
  /** Turns it towards the angle it has at home. */
  straighten(h: number, k: number, damp: number) {
    error.copy(this.homeQ).multiply(inverse.copy(this.q).invert());
    if (error.w < 0) error.set(-error.x, -error.y, -error.z, -error.w);
    const angle = 2 * Math.acos(clamp(error.w, -1, 1));
    if (angle > 1e-5) this.w.addScaledVector(a.set(error.x, error.y, error.z).normalize(), angle * k * h);
    this.w.multiplyScalar(Math.exp(-2 * damp * Math.sqrt(k) * h));
  }

  /** What acts on it before anything touches it. */
  accelerate(h: number, mood: Mood) {
    this.before.copy(this.v);
    const { home, v } = this;
    if (this.held) {
      this.spring(h, this.held.x, this.held.y, this.held.z, HAND.k, HAND.z);
      this.straighten(h, TURN.k * 0.4, TURN.z);
    } else if (this.state === "held up") {
      this.spring(h, home.x, home.y, home.z, mood.pull, mood.calm);
      this.straighten(h, TURN.k, TURN.z);
    } else if (this.state === "loose") {
      v.y -= G * h;
      this.w.multiplyScalar(Math.exp(-0.9 * h));
      v.multiplyScalar(Math.exp(-0.12 * h));
    }
  }
  move(h: number) {
    if (this.v.lengthSq() > TOP_SPEED ** 2) this.v.setLength(TOP_SPEED);
    if (this.w.lengthSq() > TOP_SPIN ** 2) this.w.setLength(TOP_SPIN);
    this.p.addScaledVector(this.v, h);
    const turn = this.w.length() * h;
    if (turn > 1e-7) this.q.premultiply(spin.setFromAxisAngle(a.copy(this.w).normalize(), turn)).normalize();
  }
  /** Along the arc from where it was to its home. True when it has arrived. */
  fly(h: number) {
    const f = this.flight!;
    const { p, v } = this;
    const to = f.to ?? this.home;
    f.t += h;
    if (f.t <= 0) return false; // waiting its turn
    const u = Math.min(1, f.t / f.time);
    a.copy(p);
    const left = (1 - u) ** 1.7;
    p.x = to.x + (f.from.x - to.x) * left;
    p.z = to.z + (f.from.z - to.z) * left + f.bulge * Math.sin(Math.PI * u) * (1 - u * 0.4);
    p.y = f.from.y + f.rise * f.t - (G / 2) * f.t * f.t + (to.y - f.aimed) * u;
    v.copy(p).sub(a).divideScalar(h);
    this.q.copy(f.q).slerp(this.homeQ, 1 - (1 - u) ** 2).premultiply(spin.setFromAxisAngle(f.axis, f.turns * Math.PI * 2 * (1 - (1 - u) ** 1.5)));
    return u >= 1;
  }

  /** Softness: what the inside feels when the outside changes speed. */
  soften(h: number) {
    const { home, p } = this;
    const { soft } = this.solid;
    if (soft && this.state !== "flying" && !this.asleep) {
      a.copy(this.v).sub(this.before).divideScalar(h).clampLength(0, 80).applyQuaternion(inverse.copy(this.q).invert()).multiplyScalar(soft);
      this.bendV.x -= LEAN.gain * a.x * h;
      this.bendV.z -= LEAN.gain * a.z * h;
      this.squashV -= SQUASH.gain * a.y * h;
    }
    if (soft) {
      this.bendV.x += (-LEAN.w * LEAN.w * this.bend.x - 2 * LEAN.z * LEAN.w * this.bendV.x) * h;
      this.bendV.z += (-LEAN.w * LEAN.w * this.bend.z - 2 * LEAN.z * LEAN.w * this.bendV.z) * h;
      this.squashV += (-SQUASH.w * SQUASH.w * this.squash - 2 * SQUASH.z * SQUASH.w * this.squashV) * h;
      this.pokeV += (-DENT.w * DENT.w * this.poke - 2 * DENT.z * DENT.w * this.pokeV) * h;
      this.bend.addScaledVector(this.bendV, h).clampLength(0, LEAN.max);
      this.squash = clamp(this.squash + this.squashV * h, -SQUASH.max, SQUASH.max);
      this.poke = clamp(this.poke + this.pokeV * h, -0.3, 0.3);
    }
    this.scaleV += (POP.w * POP.w * (home.scale - this.scale) - 2 * POP.z * POP.w * this.scaleV) * h;
    this.scale = Math.max(0, this.scale + this.scaleV * h);
    const ease = 1 - Math.exp(-7 * h);
    this.dim += (this.dimTo - this.dim) * ease;
    this.ghost += (this.ghostTo - this.ghost) * ease;
    if (!Number.isFinite(p.x + p.y + p.z + this.q.w + this.squash + this.bend.x + this.scale)) this.settle();
  }
}

/** Two things touching at one point, and the pushes that keep them apart. */
class Contact {
  A!: Body;
  B: Body | null = null;
  private readonly r = [0, 0, 0, 0, 0, 0];
  private readonly n = [0, 0, 0];
  private readonly drag = [0, 0, 0];
  private want = 0;
  private stiff = 1;
  private push = 0;
  private rising = 0;
  /** `n` points away from B (or the board), out of which A has to come by `depth`. Returns how fast they meet. */
  set(A: Body, B: Body | null, x: number, y: number, z: number, nx: number, ny: number, nz: number, depth: number, rising: number) {
    const { r, n } = this;
    this.A = A;
    this.B = B;
    [r[0], r[1], r[2]] = [x - A.p.x, y - A.p.y, z - A.p.z];
    if (B) [r[3], r[4], r[5]] = [x - B.p.x, y - B.p.y, z - B.p.z];
    [n[0], n[1], n[2]] = [nx, ny, nz];
    this.drag.fill(0);
    this.push = 0;
    this.rising = rising;
    const s = this.speed();
    const closing = s.x * nx + s.y * ny + s.z * nz;
    // out of the overlap, gently; a fast meeting bounces
    this.want = Math.max(closing < -KNOCK ? -closing * BOUNCE : 0, Math.min(4, Math.max(0, depth - 0.007 * A.scale) * 26));
    this.stiff = A.gives(r[0]!, r[1]!, r[2]!, nx, ny, nz) + (B ? B.gives(r[3]!, r[4]!, r[5]!, nx, ny, nz) : 0);
    return -closing;
  }
  private speed() {
    const { A, B, r } = this;
    a.set(A.v.x + A.w.y * r[2]! - A.w.z * r[1]!, A.v.y + A.w.z * r[0]! - A.w.x * r[2]! - this.rising, A.v.z + A.w.x * r[1]! - A.w.y * r[0]!);
    if (B) {
      a.x -= B.v.x + B.w.y * r[5]! - B.w.z * r[4]!;
      a.y -= B.v.y + B.w.z * r[3]! - B.w.x * r[5]!;
      a.z -= B.v.z + B.w.x * r[4]! - B.w.y * r[3]!;
    }
    return a;
  }
  private apply(x: number, y: number, z: number) {
    const { A, B, r } = this;
    A.hit(r[0]!, r[1]!, r[2]!, x, y, z);
    B?.hit(r[3]!, r[4]!, r[5]!, -x, -y, -z);
  }
  solve() {
    const { n, drag, stiff } = this;
    if (stiff < 1e-9) return;
    const [nx, ny, nz] = n as [number, number, number];
    let s = this.speed();
    let along = s.x * nx + s.y * ny + s.z * nz;
    // the push may shrink again when the others have done their part, but never pull
    const push = Math.max(0, this.push + (this.want - along) / stiff);
    const more = push - this.push;
    this.push = push;
    this.apply(nx * more, ny * more, nz * more);
    // friction: against the slide, at most in proportion to the push
    s = this.speed();
    along = s.x * nx + s.y * ny + s.z * nz;
    const most = push * (this.B ? SLIP : GRIP);
    const [x, y, z] = [drag[0]! - (s.x - along * nx) / stiff, drag[1]! - (s.y - along * ny) / stiff, drag[2]! - (s.z - along * nz) / stiff];
    const size = Math.hypot(x, y, z);
    const k = size > most ? most / size : 1;
    const [dx, dy, dz] = [x * k - drag[0]!, y * k - drag[1]!, z * k - drag[2]!];
    [drag[0], drag[1], drag[2]] = [x * k, y * k, z * k];
    this.apply(dx, dy, dz);
  }
}

export class World {
  mood: Mood = { stands: true, pull: 60, calm: 0.6 };
  /** the shelves, bars and counters of the set */
  boxes: Box[] = [];
  /** whatever drops below this has fallen out of the scene */
  floor = -10;
  /** from this height it comes in again */
  ceiling = 8;
  time = 0;
  private readonly pool: Contact[] = [];
  private contacts = 0;

  constructor(readonly bodies: Body[]) {}

  /** Sends a product to its place, or to another: a hop off where it is, one arc, and it lands on its foot. */
  launch(body: Body, { delay = 0, hop = 0.8, bulge = 0, turns = 0, to = null as Vector3 | null } = {}) {
    const { p } = body;
    const goal = to ?? body.home;
    const top = Math.max(p.y, goal.y) + hop;
    const rise = Math.sqrt(2 * G * (top - p.y));
    const n = Math.sin(body.seed * 91.7);
    body.flight = {
      t: -delay, time: Math.max(0.12, rise / G + Math.sqrt((2 * (top - goal.y)) / G)), from: p.clone(), rise, aimed: goal.y, to, q: body.q.clone(), turns, bulge,
      axis: new Vector3(Math.cos(body.seed * 5), 0.25 * n, Math.sin(body.seed * 5)).normalize(),
    };
    body.state = "flying";
    body.held = null;
    body.wake();
  }
  /** The whole set gets a jolt, `power` in units a second: everything hops and rocks a little, each in its own way. */
  jolt(power: number) {
    this.bodies.forEach((body, i) => {
      if (body.state === "flying" || body.held || body.scale < 0.05) return;
      const [a1, a2] = [Math.sin(i * 12.9 + this.time * 31), Math.cos(i * 7.7 + this.time * 23)];
      if (this.mood.stands) {
        body.wake();
        body.v.y += power * (0.55 + 0.45 * a1 * a2);
        body.w.x += a1 * power * 0.5;
        body.w.z += a2 * power * 0.5;
      }
      body.squashV -= power * 0.9 * body.solid.soft;
    });
  }
  release(body: Body) {
    body.held = null;
    body.touched = this.time;
    body.state = this.mood.stands ? "loose" : "held up";
    body.wake();
  }

  step(dt: number) {
    const total = clamp(dt, 0, 1 / 4); // slow frames take more steps, so the scene never plays in slow motion
    const moving = this.boxes.some((box) => box.vy);
    for (const body of this.bodies) {
      if (body.touched === Infinity) body.touched = this.time;
      if (moving && body.asleep) body.wake();
    }
    const steps = Math.max(1, Math.round(total / STEP));
    if (total > 0) for (let i = 0; i < steps; i++) this.substep(total / steps);
    this.tidy(total);
  }

  private substep(h: number) {
    this.time += h;
    const { bodies, mood } = this;
    for (const body of bodies) {
      if (body.asleep || body.scale < 0.02) continue;
      if (body.state === "flying" && !body.held) {
        if (body.fly(h)) this.land(body);
      } else body.accelerate(h, mood);
    }
    for (const body of bodies) body.ready();
    this.contacts = 0;
    for (let i = 0; i < bodies.length; i++) {
      const body = bodies[i]!;
      if (body.scale < 0.05 || body.state === "flying") continue;
      if (body.state === "loose" && !body.asleep && !body.held) this.support(body);
      for (let j = i + 1; j < bodies.length; j++) this.bump(body, bodies[j]!);
    }
    for (let round = 0; round < ROUNDS; round++) for (let i = 0; i < this.contacts; i++) this.pool[i]!.solve();
    // what stands and barely moves comes to rest: cardboard on wood does not tremble
    for (let i = 0; i < this.contacts; i++) this.pool[i]!.A.touching = true;
    for (const body of bodies) {
      if (body.touching && body.v.lengthSq() < 0.25 && body.w.lengthSq() < 0.7) {
        body.w.multiplyScalar(0.94);
        body.v.multiplyScalar(0.97);
      }
      body.touching = false;
    }
    for (const body of bodies) {
      if (!body.asleep && (body.state !== "flying" || body.held)) body.move(h);
      body.soften(h);
    }
  }
  private meet(A: Body, B: Body | null, x: number, y: number, z: number, nx: number, ny: number, nz: number, depth: number, rising = 0) {
    const contact = (this.pool[this.contacts++] ??= new Contact());
    const speed = contact.set(A, B, x, y, z, nx, ny, nz, depth, rising);
    if (speed > KNOCK) {
      A.jar(nx, ny, nz, speed);
      B?.jar(-nx, -ny, -nz, speed);
    }
    if (!B || speed < 0.3) return;
    // pushed by something somebody pushed
    if (A.touched < 0 && B.touched >= 0) A.touched = this.time;
    else if (B.touched < 0 && A.touched >= 0) B.touched = this.time;
  }

  private land(body: Body) {
    const drop = body.v.y;
    const { x, y, z } = body.flight!.to ?? body.home;
    body.touched = body.flight!.to ? this.time : -1e9; // put down somewhere else, it goes home after a while
    body.p.set(x, y + 0.01, z);
    body.q.copy(body.homeQ);
    body.flight = null;
    body.v.set(0, Math.max(-10, drop), 0);
    // never quite flat: it rocks before it stands
    body.w.set(Math.sin(body.seed * 7 + this.time) * 0.45, 0, Math.cos(body.seed * 3 + this.time) * 0.45);
    body.state = this.mood.stands ? "loose" : "held up";
  }

  /** The boards under, over and beside a product. */
  private support(body: Body) {
    const { p, scale, shell: points, reach } = body;
    const far = reach * scale;
    for (const box of this.boxes) {
      const [hx, hy, hz] = [box.w / 2, box.h / 2, box.d / 2];
      const [cx, cy, cz] = [p.x - box.x, p.y - box.y, p.z - box.z];
      if (Math.abs(cx) > hx + far || Math.abs(cy) > hy + far || Math.abs(cz) > hz + far) continue;
      // boards are thin: a point that got inside one leaves on the side the product's middle is on
      const [ax, ay, az] = [Math.abs(cx) - hx, Math.abs(cy) - hy, Math.abs(cz) - hz];
      const side = Math.max(ax, ay, az) < 0 ? -1 : ay >= ax && ay >= az ? 1 : ax >= az ? 0 : 2;
      for (let i = 0; i < points.length; i += 3) {
        local.set(points[i]! * scale, points[i + 1]! * scale, points[i + 2]! * scale).applyQuaternion(body.q).add(p);
        const [x, y, z] = [local.x, local.y, local.z];
        const [dx, dy, dz] = [x - box.x, y - box.y, z - box.z];
        let gap = toBox(dx, dy, dz, hx, hy, hz);
        if (gap < 0 && side >= 0) {
          const up = side === 0 ? cx : side === 1 ? cy : cz;
          gap = (side === 0 ? dx : side === 1 ? dy : dz) * Math.sign(up) - (side === 0 ? hx : side === 1 ? hy : hz);
          out.set(side === 0 ? Math.sign(up) : 0, side === 1 ? Math.sign(up) : 0, side === 2 ? Math.sign(up) : 0);
        }
        const depth = EDGE * scale - gap;
        if (depth > 0) this.meet(body, null, x - out.x * EDGE * scale, y - out.y * EDGE * scale, z - out.z * EDGE * scale, out.x, out.y, out.z, depth, box.vy);
      }
      // the board's own long edges, against the product's faces: this is what it tips over
      const from = Math.max(box.x - hx, p.x - far);
      const to = Math.min(box.x + hx, p.x + far);
      for (const [ey, ez] of [[hy, hz], [hy, -hz], [-hy, hz]] as const) {
        const [y, z] = [box.y + ey, box.z + ez];
        if (Math.abs(p.y - y) > far || Math.abs(p.z - z) > far) continue;
        for (let k = 0; k <= 4; k++) {
          const x = from + ((to - from) * k) / 4;
          const depth = -body.distance(x, y, z);
          if (depth > 0) this.meet(body, null, x, y, z, -out.x, -out.y, -out.z, Math.min(depth, 0.1), box.vy);
        }
      }
    }
  }

  private bump(A: Body, B: Body) {
    if (B.scale < 0.05 || B.state === "flying" || A.state === "flying") return;
    if ((A.asleep && B.asleep) || (A.state === "held up" && B.state === "held up")) return;
    if (A.p.distanceToSquared(B.p) > (A.reach * A.scale + B.reach * B.scale) ** 2) return;
    for (const [one, other] of [[A, B], [B, A]] as const) {
      if (!one.asleep || other.v.lengthSq() + other.w.lengthSq() < 0.5) continue;
      one.wake(); // before it is hit, or it would stand like a wall
      one.ready();
    }
    this.probe(A, B);
    this.probe(B, A);
  }
  /** Tests A's points against B's shape. */
  private probe(A: Body, B: Body) {
    const { scale, shell: points } = A;
    for (let i = 0; i < points.length; i += 3) {
      local.set(points[i]! * scale, points[i + 1]! * scale, points[i + 2]! * scale).applyQuaternion(A.q).add(A.p);
      const [x, y, z] = [local.x, local.y, local.z];
      const depth = EDGE * scale - B.distance(x, y, z);
      if (depth <= 0) continue;
      this.meet(A, B, x, y, z, out.x, out.y, out.z, Math.min(depth, 0.12));
    }
  }

  /** Lets what has stopped moving sleep, and puts back what was knocked over or thrown out. */
  private tidy(dt: number) {
    for (const body of this.bodies) {
      if (body.held || body.state !== "loose" || body.scale < 0.05) continue;
      if (body.p.y < this.floor) {
        // it fell out of the picture: in again from above, in front of everything
        body.p.set(body.home.x + Math.sin(body.seed * 11) * 0.6, Math.max(this.ceiling, body.home.y + 1), body.home.z + 0.4);
        body.v.set(0, 0, 0);
        this.launch(body, { hop: 0, delay: 0.25, bulge: 1.5 });
        continue;
      }
      const [far, turned] = body.off();
      const alone = body.touched < 0;
      if (alone && !body.asleep && far < 0.4 && turned < 0.5) {
        // nobody has touched it since it landed: it straightens up while it settles
        body.straighten(dt, 26, 0.35);
        body.v.x += (body.home.x - body.p.x) * 9 * dt;
        body.v.z += (body.home.z - body.p.z) * 9 * dt;
      }
      const moving = body.v.lengthSq() + body.w.lengthSq() * 0.3;
      body.quiet = moving < 0.03 ? body.quiet + dt : 0;
      if (body.quiet > 0.3 && !body.asleep) {
        body.asleep = true;
        body.v.set(0, 0, 0);
        body.w.set(0, 0, 0);
        if (Math.hypot(far, body.home.y - body.p.y) < 0.06 && turned < 0.05) {
          body.p.set(body.home.x, body.home.y, body.home.z);
          body.q.copy(body.homeQ);
        }
      }
      if ((far > 0.3 || turned > 0.3) && this.time - body.touched > PATIENCE && (body.asleep || moving < 0.6)) this.launch(body, { hop: 0.9, bulge: Math.abs(body.home.y - body.p.y) > 0.8 ? 1.7 : 0.4 });
    }
  }

  /** The nearest product under a ray (dir is a unit vector), and where the ray enters it. */
  pick(origin: Vector3, dir: Vector3): { body: Body; index: number; point: Vector3 } | null {
    let best: { body: Body; index: number; point: Vector3 } | null = null;
    let nearest = Infinity;
    this.bodies.forEach((body, index) => {
      if (body.scale < 0.05) return;
      const far = body.reach * body.scale;
      a.copy(body.p).sub(origin);
      const along = a.dot(dir);
      if (along < 0 || a.lengthSq() - along * along > far * far) return;
      // walk along the ray as far as the shape is away, until it is reached; a little generous: fingers are wide
      let t = along - far;
      for (let i = 0; i < 40 && t < along + far; i++) {
        const gap = body.distance(origin.x + dir.x * t, origin.y + dir.y * t, origin.z + dir.z * t) - 0.03;
        if (gap < 0.004) {
          if (t < nearest) {
            nearest = t;
            best = { body, index, point: origin.clone().addScaledVector(dir, t) };
          }
          return;
        }
        t += gap;
      }
    });
    return best;
  }
}
