import { Euler, Quaternion, Vector3 } from "three";
import type { Bumper } from "./products";

/**
 * A small soft-body world. Every product is a stiff body for moving, turning and bumping, plus a few springs
 * for its softness: a sideways lean, a squash and one dent under a finger. That is enough to look like jelly,
 * costs almost nothing, and cannot tear itself apart the way a full mesh of springs can.
 *
 * Units: 1 = 100 CSS pixels, seconds.
 */
export type Home = { x: number; y: number; z: number; rx: number; ry: number; rz: number; scale: number };
export type Mood = {
  /** how hard a product is pulled home (1/s²) */ pull: number;
  /** damping ratio: below 1 it overshoots */ calm: number;
  /** how far it drifts when left alone */ float: number;
  /** products collide */ bump: boolean;
  /** how much a passing pointer pushes them away */ shy: number;
};
export type Rect = { x0: number; y0: number; x1: number; y1: number };

/** natural frequency (rad/s) and damping ratio of each kind of softness */
const LEAN = { w: 16.5, z: 0.13, gain: 4.4, max: 0.5 };
const SQUASH = { w: 20, z: 0.14, gain: 4.2, max: 0.4 };
const DENT = { w: 27, z: 0.15 };
const TURN = { k: 34, z: 0.36 };
const POP = { w: 15, z: 0.42 };
const HAND = { k: 300, z: 0.6 };
const TOP_SPEED = 55;
const STEP = 1 / 100;
const FLIGHT = 0.9;
const KNOCK = 0.9;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const [a, b, n, local] = [new Vector3(), new Vector3(), new Vector3(), new Vector3()];
const [inverse, error] = [new Quaternion(), new Quaternion()];
const euler = new Euler();

export class Body {
  readonly p = new Vector3();
  readonly v = new Vector3();
  readonly q = new Quaternion();
  readonly w = new Vector3();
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
  private readonly homeQ = new Quaternion();
  /** the point the hand is holding it at, while held */
  held: Vector3 | null = null;
  /** seconds of free flight left after a throw, before the pull home is back at full strength */
  private flight = 0;
  /** world positions of the bumpers, refreshed every step */
  readonly balls: { c: Vector3; r: number }[];
  private readonly before = new Vector3();

  constructor(
    readonly bumpers: readonly Bumper[],
    readonly seed: number,
  ) {
    this.balls = bumpers.map(() => ({ c: new Vector3(), r: 0 }));
  }

  setHome(h: Home) {
    this.home = h;
    this.homeQ.setFromEuler(euler.set(h.rx, h.ry, h.rz));
  }

  /** Appears at its home with no motion left over. */
  settle() {
    this.p.set(this.home.x, this.home.y, this.home.z);
    this.q.copy(this.homeQ);
    this.v.set(0, 0, 0);
    this.w.set(0, 0, 0);
    this.scale = this.home.scale;
    this.scaleV = this.squash = this.squashV = this.poke = this.pokeV = 0;
    this.bend.set(0, 0, 0);
    this.bendV.set(0, 0, 0);
    this.dim = this.dimTo;
    this.ghost = this.ghostTo;
  }

  /** Lets go of a held product: it keeps the hand's speed and flies for a moment. */
  release() {
    this.held = null;
    this.flight = FLIGHT;
  }

  /** A finger lands at `point`, pushing along `dir`: a dent, a shove and a spin. */
  pokeFrom(point: Vector3, dir: Vector3, strength: number) {
    inverse.copy(this.q).invert();
    this.pokeAt.copy(point).sub(this.p).applyQuaternion(inverse).divideScalar(this.scale || 1);
    this.pokeV += 7.5 * strength;
    this.v.addScaledVector(dir, 4.2 * strength);
    this.w.add(a.copy(point).sub(this.p).cross(dir).multiplyScalar(3.4 * strength));
    local.copy(dir).applyQuaternion(inverse);
    this.bendV.x += local.x * 5 * strength;
    this.bendV.z += local.z * 5 * strength;
    this.squashV -= 2.6 * strength;
  }

  /** A knock from outside: along `dir` (unit, world space), `power` in units per second. */
  knock(dir: Vector3, power: number) {
    inverse.copy(this.q).invert();
    local.copy(dir).applyQuaternion(inverse);
    const hit = clamp(power, 0, 14);
    this.squashV -= Math.abs(local.y) * hit * 0.32;
    this.bendV.x += local.x * hit * 0.3;
    this.bendV.z += local.z * hit * 0.3;
  }

  place() {
    this.bumpers.forEach(([x, y, z, r], i) => {
      const ball = this.balls[i]!;
      ball.c.set(x, y, z).multiplyScalar(this.scale).applyQuaternion(this.q).add(this.p);
      ball.r = r * this.scale;
    });
  }

  integrate(h: number, mood: Mood, time: number, pushX: number, pushY: number) {
    const { home, p, v, w } = this;
    this.before.copy(v);
    if (this.held) {
      const c = 2 * HAND.z * Math.sqrt(HAND.k);
      v.x += (HAND.k * (this.held.x - p.x) - c * v.x) * h;
      v.y += (HAND.k * (this.held.y - p.y) - c * v.y) * h;
      v.z += (HAND.k * (this.held.z - p.z) - c * v.z) * h;
    } else {
      this.flight = Math.max(0, this.flight - h);
      const away = Math.hypot(home.x - p.x, home.y - p.y, home.z - p.z);
      const pull = (mood.pull * (1 - 0.94 * (this.flight / FLIGHT))) / (1 + away / 7); // a long way home is a steady trip, not a whip crack
      const c = 2 * mood.calm * Math.sqrt(pull);
      const f = mood.float;
      const s = this.seed;
      v.x += (pull * (home.x + f * 0.7 * Math.sin(time * 0.55 + s * 2.1) - p.x) - c * v.x + pushX) * h;
      v.y += (pull * (home.y + f * Math.sin(time * 0.8 + s * 1.3) - p.y) - c * v.y + pushY) * h;
      v.z += (pull * (home.z - p.z) - c * v.z) * h;
    }
    const speed = v.length();
    if (speed > TOP_SPEED) v.multiplyScalar(TOP_SPEED / speed);
    p.addScaledVector(v, h);

    // turn: a spring towards the home angle, with a slow sway while floating
    error.copy(this.homeQ).multiply(inverse.copy(this.q).invert());
    if (error.w < 0) error.set(-error.x, -error.y, -error.z, -error.w);
    const angle = 2 * Math.acos(clamp(error.w, -1, 1));
    a.set(error.x, error.y, error.z);
    if (angle > 1e-5) a.normalize().multiplyScalar(angle);
    a.x += mood.float * 0.5 * Math.sin(time * 0.7 + this.seed);
    a.y += mood.float * 0.9 * Math.sin(time * 0.45 + this.seed * 1.7);
    const loose = this.held ? 0.35 : 1;
    w.addScaledVector(a, TURN.k * loose * h).multiplyScalar(Math.exp(-2 * TURN.z * Math.sqrt(TURN.k * loose) * h));
    if (w.length() > 24) w.setLength(24);
    const spin = w.length() * h;
    if (spin > 1e-6) this.q.premultiply(error.setFromAxisAngle(a.copy(w).normalize(), spin)).normalize();
  }

  /**
   * Softness: what the inside feels when the outside changes speed. It runs after the bumps, so a product
   * held still between its neighbours feels nothing and stands straight.
   */
  soften(h: number) {
    const { home, p, v } = this;
    a.copy(v).sub(this.before).divideScalar(h).clampLength(0, 90).applyQuaternion(inverse.copy(this.q).invert());
    this.bendV.x += (-LEAN.w * LEAN.w * this.bend.x - 2 * LEAN.z * LEAN.w * this.bendV.x - LEAN.gain * a.x) * h;
    this.bendV.z += (-LEAN.w * LEAN.w * this.bend.z - 2 * LEAN.z * LEAN.w * this.bendV.z - LEAN.gain * a.z) * h;
    this.squashV += (-SQUASH.w * SQUASH.w * this.squash - 2 * SQUASH.z * SQUASH.w * this.squashV - SQUASH.gain * a.y) * h;
    this.pokeV += (-DENT.w * DENT.w * this.poke - 2 * DENT.z * DENT.w * this.pokeV) * h;
    this.bend.addScaledVector(this.bendV, h).clampLength(0, LEAN.max);
    this.squash = clamp(this.squash + this.squashV * h, -SQUASH.max, SQUASH.max);
    this.poke = clamp(this.poke + this.pokeV * h, -0.4, 0.4);

    this.scaleV += (POP.w * POP.w * (home.scale - this.scale) - 2 * POP.z * POP.w * this.scaleV) * h;
    this.scale = Math.max(0, this.scale + this.scaleV * h);
    const ease = 1 - Math.exp(-7 * h);
    this.dim += (this.dimTo - this.dim) * ease;
    this.ghost += (this.ghostTo - this.ghost) * ease;

    if (!Number.isFinite(p.x + p.y + p.z + this.q.w + this.squash + this.bend.x + this.scale)) this.settle();
  }
}

export class World {
  mood: Mood = { pull: 40, calm: 0.5, float: 0.1, bump: true, shy: 1 };
  pointer = { x: 0, y: 0, vx: 0, vy: 0, near: false };
  /** text the products may not cover */
  solids: Rect[] = [];
  time = 0;

  constructor(readonly bodies: Body[]) {}

  step(dt: number) {
    const total = clamp(dt, 0, 1 / 4); // slow frames take bigger steps, so the scene never plays in slow motion
    const steps = Math.max(1, Math.ceil(total / STEP));
    for (let i = 0; i < steps; i++) this.substep(total / steps);
  }

  private substep(h: number) {
    if (h <= 0) return;
    this.time += h;
    const { mood, pointer } = this;
    const hand = Math.min(26, Math.hypot(pointer.vx, pointer.vy));
    for (const body of this.bodies) {
      let [px, py] = [0, 0];
      if (pointer.near && mood.shy > 0 && !body.held) {
        const [dx, dy] = [body.p.x - pointer.x, body.p.y - pointer.y];
        const d = Math.hypot(dx, dy) || 1e-3;
        const reach = 1.1 + body.scale * 0.7;
        if (d < reach) {
          const force = mood.shy * (1 - d / reach) * (14 + 9 * hand);
          px = (dx / d) * force;
          py = (dy / d) * force;
        }
      }
      body.integrate(h, mood, this.time, px, py);
      body.place();
    }
    if (mood.bump) this.bump();
    if (this.solids.length) this.keepOffText();
    for (const body of this.bodies) body.soften(h);
  }

  private bump() {
    const { bodies } = this;
    for (let i = 0; i < bodies.length; i++) {
      for (let j = i + 1; j < bodies.length; j++) {
        const [A, B] = [bodies[i]!, bodies[j]!];
        if (A.scale < 0.05 || B.scale < 0.05) continue;
        if (A.p.distanceToSquared(B.p) > (2.6 * (A.scale + B.scale)) ** 2 / 2) continue;
        for (const x of A.balls) {
          for (const y of B.balls) {
            n.copy(y.c).sub(x.c);
            const d = n.length() || 1e-4;
            const depth = x.r + y.r - d;
            if (depth <= 0) continue;
            n.divideScalar(d);
            const [ma, mb] = [A.held ? 0 : B.held ? 1 : 0.5, B.held ? 0 : A.held ? 1 : 0.5];
            A.p.addScaledVector(n, -depth * 0.35 * ma);
            B.p.addScaledVector(n, depth * 0.35 * mb);
            const closing = a.copy(B.v).sub(A.v).dot(n);
            if (closing >= 0) continue;
            const hit = closing < -KNOCK; // slower than this it is leaning, not bumping: no bounce, no wobble
            const j2 = (hit ? -1.3 : -1) * closing;
            A.v.addScaledVector(n, -j2 * ma);
            B.v.addScaledVector(n, j2 * mb);
            if (!hit) continue;
            // off-centre knocks set them turning
            A.w.add(b.copy(x.c).sub(A.p).cross(a.copy(n).multiplyScalar(-j2 * ma * 0.8)));
            B.w.add(b.copy(y.c).sub(B.p).cross(a.copy(n).multiplyScalar(j2 * mb * 0.8)));
            A.knock(n, j2);
            B.knock(a.copy(n).negate(), j2);
          }
        }
      }
    }
  }

  private keepOffText() {
    for (const body of this.bodies) {
      if (body.held || body.scale < 0.05) continue;
      for (const r of this.solids) {
        for (const ball of body.balls) {
          const [cx, cy] = [clamp(ball.c.x, r.x0, r.x1), clamp(ball.c.y, r.y0, r.y1)];
          n.set(ball.c.x - cx, ball.c.y - cy, 0);
          let d = n.length();
          if (d >= ball.r) continue;
          if (d < 1e-4) {
            // inside the text box: leave by the nearest side
            const exits = [ball.c.x - r.x0, r.x1 - ball.c.x, ball.c.y - r.y0, r.y1 - ball.c.y];
            const side = exits.indexOf(Math.min(...exits));
            n.set(side === 0 ? -1 : side === 1 ? 1 : 0, side === 2 ? -1 : side === 3 ? 1 : 0, 0);
            d = -exits[side]!;
          } else n.divideScalar(d);
          body.p.addScaledVector(n, (ball.r - d) * 0.5);
          const into = body.v.dot(n);
          if (into < 0) {
            body.v.addScaledVector(n, (into < -KNOCK ? -1.45 : -1) * into);
            if (into < -KNOCK) body.knock(a.copy(n).negate(), -into);
          }
        }
      }
    }
  }

  /** The nearest product under a ray (dir is a unit vector), and where the ray enters it. */
  pick(origin: Vector3, dir: Vector3): { body: Body; index: number; point: Vector3 } | null {
    let best: { body: Body; index: number; point: Vector3 } | null = null;
    let nearest = Infinity;
    this.bodies.forEach((body, index) => {
      if (body.scale < 0.05) return;
      body.place();
      for (const { c, r } of body.balls) {
        a.copy(c).sub(origin);
        const along = a.dot(dir);
        const miss = a.lengthSq() - along * along;
        const reach = r * 1.12; // a little generous: fingers are wide
        if (along < 0 || miss > reach * reach) continue;
        const t = along - Math.sqrt(reach * reach - miss);
        if (t < nearest) {
          nearest = t;
          best = { body, index, point: origin.clone().addScaledVector(dir, t) };
        }
      }
    });
    return best;
  }
}
