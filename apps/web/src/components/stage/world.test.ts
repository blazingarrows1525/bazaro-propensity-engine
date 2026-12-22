/** The soft-body world: springs, bumps, pokes and grabs, checked as plain numbers (no WebGL). */
import { describe, expect, it } from "vitest";
import { Body, World, type Home } from "./world";

const home = (x = 0, y = 0, scale = 1): Home => ({ x, y, z: 0, rx: 0, ry: 0, rz: 0, scale });
const at = (x: number, y = 0) => {
  const b = new Body([[0, 0, 0, 0.8]], 1);
  b.setHome(home(x, y));
  b.p.set(x, y, 0);
  b.scale = 1;
  return b;
};
const still = { pull: 60, calm: 0.7, float: 0, bump: true, shy: 0 };
const run = (w: World, seconds: number, each?: () => void) => {
  for (let i = 0; i < seconds * 60; i++) {
    w.step(1 / 60);
    each?.();
  }
};

describe("soft-body world", () => {
  it("a thrown product comes back to its place", () => {
    const b = at(2, 1);
    const w = new World([b]);
    w.mood = still;
    b.v.set(30, 12, -4);
    let far = 0;
    run(w, 4, () => (far = Math.max(far, b.p.distanceTo({ x: 2, y: 1, z: 0 } as never))));
    expect(far).toBeGreaterThan(1);
    expect(Math.hypot(b.p.x - 2, b.p.y - 1, b.p.z)).toBeLessThan(0.02);
  });

  it("a poke wobbles, then dies away", () => {
    const b = at(0);
    const w = new World([b]);
    w.mood = still;
    b.pokeFrom(b.p.clone().setZ(1), b.p.clone().set(0, 0, -1), 1);
    let most = 0;
    let turns = 0;
    let last = 0;
    run(w, 0.8, () => {
      most = Math.max(most, Math.abs(b.squash) + Math.hypot(b.bend.x, b.bend.z) + Math.abs(b.poke));
      if (Math.sign(b.poke) !== Math.sign(last) && last !== 0) turns++;
      last = b.poke;
    });
    expect(most).toBeGreaterThan(0.08); // it can be seen
    expect(turns).toBeGreaterThan(2); // it swings past its rest shape and back
    run(w, 4);
    expect(Math.abs(b.squash) + Math.hypot(b.bend.x, b.bend.z) + Math.abs(b.poke)).toBeLessThan(0.004);
  });

  it("the ends trail behind when it is pulled sideways", () => {
    const b = at(0);
    const w = new World([b]);
    w.mood = { ...still, pull: 200 };
    b.setHome(home(6));
    run(w, 0.1);
    expect(b.v.x).toBeGreaterThan(1);
    expect(b.bend.x).toBeLessThan(-0.02);
  });

  it("two products never stay inside each other, and the bump shows", () => {
    const [a, b] = [at(-0.3), at(0.3)];
    a.setHome(home(-0.3));
    b.setHome(home(0.3));
    const w = new World([a, b]);
    w.mood = still;
    run(w, 3);
    expect(b.p.x - a.p.x).toBeGreaterThan(1.3); // both want to be 0.6 apart; their sides are 1.6 apart
    a.p.x = -5;
    a.v.x = 24;
    let wobble = 0;
    run(w, 0.6, () => (wobble = Math.max(wobble, Math.abs(b.bend.x))));
    expect(wobble).toBeGreaterThan(0.05); // the one that was hit
  });

  it("products leaning on each other come to rest straight", () => {
    const bodies = [-0.5, 0, 0.5].map((x) => at(x));
    bodies.forEach((b, i) => b.setHome(home((i - 1) * 0.5)));
    const w = new World(bodies);
    w.mood = still;
    run(w, 6);
    for (const b of bodies) expect(Math.hypot(b.bend.x, b.bend.z) + Math.abs(b.squash)).toBeLessThan(0.05); // too little to see
  });

  it("follows the hand while held, and flies on when let go", () => {
    const b = at(0);
    const w = new World([b]);
    w.mood = still;
    b.held = b.p.clone();
    let t = 0;
    run(w, 0.5, () => {
      t += 1 / 60;
      b.held!.set(t * 8, 0, 0);
    });
    expect(b.p.x).toBeGreaterThan(2.4);
    b.release();
    const released = b.p.x;
    run(w, 0.25);
    expect(b.p.x).toBeGreaterThan(released + 0.5);
  });

  it("bounces off the headline instead of covering it", () => {
    const b = at(5);
    const w = new World([b]);
    w.mood = still;
    w.solids = [{ x0: -3, y0: -1, x1: 2, y1: 1 }];
    b.v.set(-40, 0, 0);
    let nearest = Infinity;
    run(w, 1.5, () => (nearest = Math.min(nearest, b.p.x)));
    expect(nearest).toBeGreaterThan(2.3);
    expect(nearest).toBeLessThan(4);
  });

  it("keeps time when frames are slow: a throw goes as far at five frames a second as at sixty", () => {
    const after = (frames: number) => {
      const b = at(2, 1);
      const w = new World([b]);
      w.mood = still;
      b.v.set(30, 12, -4);
      const path: number[] = [];
      for (let i = 1; i <= frames; i++) {
        w.step(1 / frames);
        if (i % (frames / 5) === 0) path.push(b.p.x);
      }
      return path; // where it is at 0.2, 0.4, 0.6, 0.8 and 1 second
    };
    after(5).forEach((x, i) => expect(x, `after ${(i + 1) / 5} s`).toBeCloseTo(after(60)[i]!, 1));
  });

  it("survives a long pause and wild input", () => {
    const bodies = Array.from({ length: 12 }, (_, i) => at((i % 4) * 0.4, Math.floor(i / 4) * 0.4));
    const w = new World(bodies);
    w.mood = { ...still, float: 0.1, shy: 1 };
    w.pointer = { x: 0.4, y: 0.4, vx: 400, vy: -300, near: true };
    w.step(8);
    bodies[0]!.v.set(1e5, -1e5, 1e5);
    run(w, 5);
    for (const b of bodies) {
      expect(Number.isFinite(b.p.x + b.p.y + b.p.z + b.squash + b.bend.x + b.q.w)).toBe(true);
      expect(b.p.length()).toBeLessThan(12);
      expect(Math.abs(b.squash)).toBeLessThanOrEqual(0.42);
    }
  });

  it("finds the product under a ray, nearest first", () => {
    const [a, b] = [at(0), at(0)];
    b.p.z = -3;
    const w = new World([b, a]);
    expect(w.pick(a.p.clone().setZ(20), a.p.clone().set(0, 0, -1))?.body).toBe(a);
    expect(w.pick(a.p.clone().set(9, 9, 20), a.p.clone().set(0, 0, -1))).toBeNull();
  });
});
