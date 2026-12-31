/** The groceries' physics: weight, corners, friction, falls and the way home, checked as plain numbers (no WebGL). */
import { Quaternion, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { Body, G, World, type Box, type Home, type Solid } from "./world";

const CARTON: Solid = { kind: "box", w: 1.15, h: 2.3, d: 1.15, soft: 0.3 };
const CAN: Solid = { kind: "drum", w: 1.28, h: 2.09, d: 1.28, soft: 0 };
/** A shelf whose top is at y = 0. */
const SHELF: Box = { x: 0, y: -0.1, z: 0, w: 12, h: 0.2, d: 3 };
const home = (x = 0, y = 0, scale = 1, turn: Partial<Home> = {}): Home => ({ x, y, z: 0, rx: 0, ry: 0, rz: 0, scale, ...turn });
const UP = new Vector3(0, 1, 0);
/** How far a body leans, in radians. */
const lean = (b: Body) => UP.clone().applyQuaternion(b.q).angleTo(UP);

function standing(solid: Solid, x = 0, lift = 0) {
  const b = new Body(solid, 1);
  b.setHome(home(x, solid.h / 2));
  b.settle();
  b.p.y += lift;
  b.state = "loose";
  return b;
}
const world = (bodies: Body[], boxes: Box[] = [SHELF]) => {
  const w = new World(bodies);
  w.mood = { stands: true, pull: 60, calm: 0.7 };
  w.boxes = boxes;
  w.floor = -6;
  return w;
};
const run = (w: World, seconds: number, each?: () => void) => {
  for (let i = 0; i < seconds * 60; i++) {
    w.step(1 / 60);
    each?.();
  }
};

describe("weight and support", () => {
  it.each([["a carton", CARTON], ["a can", CAN]] as const)("%s dropped on a shelf lands on its foot, bounces a little and stands still", (_, solid) => {
    const b = standing(solid, 0, 1.2);
    const w = world([b]);
    let [lowest, bounced, down] = [Infinity, 0, false];
    run(w, 3, () => {
      lowest = Math.min(lowest, b.p.y);
      if (b.p.y < solid.h / 2 + 0.03) down = true;
      else if (down) bounced = Math.max(bounced, b.p.y - solid.h / 2);
    });
    expect(lowest, "it never sinks into the board").toBeGreaterThan(solid.h / 2 - 0.05);
    expect(bounced, "it bounces").toBeGreaterThan(0.02);
    expect(bounced, "like a grocery, not like a ball").toBeLessThan(0.4);
    expect(b.p.y).toBeCloseTo(solid.h / 2, 1);
    expect(lean(b)).toBeLessThan(0.01);
    expect(b.v.length() + b.w.length()).toBe(0); // asleep: nothing left to work out
  });

  it("falls as fast as things fall", () => {
    const b = standing(CARTON, 0, 6);
    run(world([b], []), 0.5);
    expect(6 + 1.15 - b.p.y).toBeCloseTo(0.5 * G * 0.25, 0);
  });

  it("a small push only rocks a carton; a hard one near the top tips it over, and it ends up lying on its side", () => {
    const push = (strength: number) => {
      const b = standing(CARTON);
      const w = world([b]);
      run(w, 0.3);
      b.pokeFrom(new Vector3(-0.57, 1.9, 0), new Vector3(1, 0, 0), strength);
      let most = 0;
      run(w, 2.5, () => (most = Math.max(most, lean(b))));
      return { b, most };
    };
    const soft = push(0.2);
    expect(soft.most).toBeGreaterThan(0.01);
    expect(lean(soft.b)).toBeLessThan(0.02);
    const hard = push(2);
    expect(lean(hard.b)).toBeCloseTo(Math.PI / 2, 1);
    expect(hard.b.p.y).toBeCloseTo(CARTON.w / 2, 1); // on its side it is half as high
  });

  it("a can on its side rolls along the shelf, and further than a box slides", () => {
    const far = (solid: Solid) => {
      const b = standing(solid);
      b.q.setFromAxisAngle(new Vector3(1, 0, 0), Math.PI / 2); // lying, its axis towards the viewer
      b.p.y = solid.w / 2;
      const w = world([b], [{ ...SHELF, w: 60 }]);
      b.v.x = 4;
      b.touched = 0;
      let turned = 0;
      run(w, 1.2, () => (turned = Math.max(turned, Math.abs(b.w.z))));
      return { x: b.p.x, turned };
    };
    const [can, carton] = [far(CAN), far(CARTON)];
    expect(can.turned).toBeGreaterThan(2);
    expect(can.x).toBeGreaterThan(carton.x * 1.8);
  });

  it("pushed over the edge it tips off the shelf instead of standing on air", () => {
    const b = standing(CARTON);
    b.p.z = 1.5 + 0.2; // its middle is past the board's front edge
    b.touched = 0;
    const w = world([b]);
    run(w, 0.8);
    expect(b.p.y).toBeLessThan(-0.5);
  });

  it("a board overhead stops what jumps up under it", () => {
    const b = standing(CARTON);
    const w = world([b], [SHELF, { ...SHELF, y: 3.1 }]);
    b.v.y = 30;
    let highest = 0;
    run(w, 1, () => (highest = Math.max(highest, b.p.y)));
    expect(highest, "not through it, even at this speed").toBeLessThan(3 - 1.15 + 0.2);
    expect(b.p.y).toBeLessThan(1.9);
  });

  it("rides up with the bar it stands on", () => {
    const b = standing(CARTON);
    const bar: Box = { x: 0, y: -0.1, z: 0, w: 1.3, h: 0.2, d: 1.3 };
    const w = world([b], [bar]);
    run(w, 0.2);
    for (let i = 0; i < 60; i++) {
      bar.y += 2 / 60;
      bar.vy = 2;
      w.step(1 / 60);
    }
    bar.vy = 0;
    run(w, 1.5);
    expect(b.p.y).toBeCloseTo(2 + CARTON.h / 2, 1);
    expect(lean(b)).toBeLessThan(0.03);
  });
});

describe("bumping into each other", () => {
  it("one that is thrown into a row pushes the others, and none ends up inside another", () => {
    const bodies = [-3, 0, 1.3].map((x) => standing(CARTON, x));
    const w = world(bodies, [{ ...SHELF, w: 40 }]);
    run(w, 0.3);
    bodies[0]!.v.set(16, 1, 0);
    bodies[0]!.touched = w.time;
    const before = bodies[1]!.p.x;
    let closest = Infinity;
    run(w, 3, () => (closest = Math.min(closest, bodies[1]!.p.distanceTo(bodies[2]!.p))));
    expect(bodies[1]!.p.x).toBeGreaterThan(before + 0.2);
    expect(closest).toBeGreaterThan(0.9);
    for (const b of bodies) expect(b.p.y, "still on or above the shelf").toBeGreaterThan(CARTON.w / 2 - 0.08);
  });

  it("twelve that land in a heap come to rest: nothing keeps shaking", () => {
    const bodies = Array.from({ length: 12 }, (_, i) => {
      const b = standing(i % 3 ? CARTON : CAN, ((i % 4) - 1.5) * 1.1, 0.5 + Math.floor(i / 4) * 2.6);
      b.touched = 1e9; // nobody tidies up
      return b;
    });
    const w = world(bodies, [{ ...SHELF, w: 40, d: 40 }]);
    run(w, 7);
    for (const b of bodies) {
      expect(b.v.length()).toBeLessThan(0.35);
      expect(b.p.y).toBeGreaterThan(0.4);
    }
  });
});

describe("the way home", () => {
  it("jumps from one shelf down to the next in one arc and lands on its place", () => {
    const b = standing(CARTON, 1);
    b.p.set(-3, 9, 0.4);
    const w = world([b]);
    w.launch(b);
    let highest = 0;
    run(w, 2.6, () => (highest = Math.max(highest, b.p.y)));
    expect(highest).toBeGreaterThan(9.2); // it hops off first
    expect(Math.hypot(b.p.x - 1, b.p.y - 1.15, b.p.z)).toBeLessThan(0.2);
    expect(lean(b)).toBeLessThan(0.03);
  });

  it("jumps up as well, when its place is higher", () => {
    const b = standing(CARTON, 1);
    b.p.set(0, -5, 0);
    const w = world([b]);
    w.launch(b);
    run(w, 2.6);
    expect(Math.hypot(b.p.x - 1, b.p.y - 1.15, b.p.z)).toBeLessThan(0.2);
  });

  it("what was knocked over lies there for a while, then is put back; what fell off comes in again from above", () => {
    for (const fall of [false, true]) {
      const b = standing(CARTON);
      const w = world([b], fall ? [] : [SHELF]);
      b.touched = 0;
      b.q.setFromAxisAngle(new Vector3(0, 0, 1), 1.4);
      run(w, 1);
      if (fall) {
        w.boxes = [SHELF];
        run(w, 4);
      } else {
        expect(lean(b), "still lying").toBeGreaterThan(1);
        run(w, 10);
      }
      expect(lean(b)).toBeLessThan(0.03);
      expect(b.p.distanceTo(new Vector3(0, 1.15, 0))).toBeLessThan(0.2);
    }
  });

  it("follows the hand while held, and flies on when let go", () => {
    const b = standing(CARTON);
    const w = world([b], []);
    b.held = b.p.clone();
    let t = 0;
    run(w, 0.5, () => {
      t += 1 / 60;
      b.held!.set(t * 8, 1.15, 0);
    });
    expect(b.p.x).toBeGreaterThan(2.4);
    w.release(b);
    const released = b.p.x;
    run(w, 0.2);
    expect(b.p.x).toBeGreaterThan(released + 0.5);
  });

  it("where nothing is there to stand on, springs hold it at its place", () => {
    const b = standing(CARTON, 2);
    const w = world([b], []);
    w.mood = { stands: false, pull: 60, calm: 0.7 };
    b.state = "held up";
    b.v.set(20, 12, -4);
    run(w, 3);
    expect(b.p.distanceTo(new Vector3(2, 1.15, 0))).toBeLessThan(0.02);
  });
});

describe("softness and safety", () => {
  it("a soft pack gives under a finger and wobbles; a can does not", () => {
    const most = (solid: Solid) => {
      const b = standing(solid);
      const w = world([b]);
      b.pokeFrom(new Vector3(0, 0.7, solid.d / 2), new Vector3(0, 0, -1), 0.5);
      let m = 0;
      run(w, 0.8, () => (m = Math.max(m, Math.abs(b.squash) + Math.hypot(b.bend.x, b.bend.z) + Math.abs(b.poke))));
      run(w, 3);
      expect(Math.abs(b.squash) + Math.hypot(b.bend.x, b.bend.z) + Math.abs(b.poke)).toBeLessThan(0.005);
      return m;
    };
    expect(most({ ...CARTON, soft: 1 })).toBeGreaterThan(0.04);
    expect(most(CAN)).toBeLessThan(0.002);
  });

  it("keeps time when frames are slow: a fall is as long at eight frames a second as at sixty", () => {
    const after = (frames: number) => {
      const b = standing(CARTON, 0, 8);
      const w = world([b]);
      for (let i = 0; i < frames / 2; i++) w.step(1 / frames);
      return b.p.y;
    };
    expect(after(8)).toBeCloseTo(after(60), 1);
  });

  it("survives a long pause and wild input", () => {
    const bodies = Array.from({ length: 12 }, (_, i) => standing(i % 2 ? CARTON : CAN, (i % 4) * 0.4, Math.floor(i / 4) * 0.4));
    const w = world(bodies);
    w.step(8);
    bodies[0]!.v.set(1e5, -1e5, 1e5);
    bodies[1]!.w.set(1e6, 0, 0);
    run(w, 14);
    for (const b of bodies) {
      expect(Number.isFinite(b.p.x + b.p.y + b.p.z + b.squash + b.bend.x + b.q.w)).toBe(true);
      expect(b.p.length()).toBeLessThan(16);
    }
  });

  it("finds the product under a ray, nearest first, by its real shape", () => {
    const [a, b] = [standing(CARTON), standing(CARTON)];
    b.p.z = -3;
    const w = world([b, a]);
    const look = (x: number, y: number) => w.pick(new Vector3(x, y, 20), new Vector3(0, 0, -1));
    expect(look(0, 1.15)?.body).toBe(a);
    expect(look(0, 1.15)?.point.z).toBeCloseTo(CARTON.d / 2, 1);
    expect(look(0.5, 2.2)?.body, "a corner counts").toBe(a);
    expect(look(0.9, 1.15)).toBeNull();
    a.q.copy(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), Math.PI / 2));
    expect(look(1.0, 1.15)?.body, "lying down it is wider").toBe(a);
  });
});
