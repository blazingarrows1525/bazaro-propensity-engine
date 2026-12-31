import { Euler, Matrix4, Quaternion, Vector3, type BufferGeometry } from "three";
import type { ProductId } from "./cast";
import { CRUMB, front, PACK, sideOf, swatch } from "./labels";
import type { Solid } from "./world";
import { ball, joined, moved, ring, rounded, softBox, turned, type Shape } from "./soft-geometry";

/** `kind`: what it is to the physics. `soft`: how much it gives, from 0 (a can) to 1. */
type Model = Pick<Solid, "kind" | "soft"> & { geometry: () => BufferGeometry };

const lerp = (a: number, b: number, t: number) => a + (b - a) * Math.min(1, Math.max(0, t));

/** Where the eyes of the potato sit, as directions from its middle. */
const EYES = ([[0.55, 0.45, 0.7], [-0.35, 0.62, 0.7], [-0.72, -0.12, 0.68], [0.12, -0.42, 0.9], [0.8, -0.35, 0.5], [-0.2, 0.2, -0.95], [0.5, 0.1, -0.85]] as const).map((v) => new Vector3(...v).normalize());
const lumpy = (p: Vector3) => {
  const n = 1 + 0.05 * Math.sin(p.x * 2.6 + 1) + 0.045 * Math.cos(p.y * 3.4 - p.z * 1.6) + 0.04 * Math.sin(p.z * 3.1 + p.x * 1.4);
  const along = p.x / 0.8;
  const eye = Math.max(...EYES.map((e) => Math.exp(-(p.length() * p.length() + 0.64 - 1.6 * p.dot(e)) * 34)));
  p.multiplyScalar(n - 0.085 * eye);
  p.x = 1.12 * Math.sign(along) * Math.abs(along) ** 0.82; // long, with blunt ends
  p.y *= 0.96;
};
/** Ridges round a screw cap. */
const ribbed = (count: number, depth: number) => (p: Vector3) => {
  const r = Math.hypot(p.x, p.z);
  const k = 1 + (depth * Math.cos(Math.atan2(p.x, p.z) * count)) / Math.max(r, 0.05);
  if (r > 0.1) {
    p.x *= k;
    p.z *= k;
  }
};
const onto = (g: BufferGeometry, at: Vector3, up: Vector3, spin = 0) =>
  g.applyMatrix4(new Matrix4().compose(at, new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), up).multiply(new Quaternion().setFromEuler(new Euler(0, spin, 0))), new Vector3(1, 1, 1)));

/** An egg box: cups pressed into pulp, so its walls and floor swell between the eggs. */
const [EGG_X, EGG_Z] = [0.68, 0.66];
const cups = (x: number, z: number) => Math.cos((x / EGG_X) * Math.PI * 2) * Math.cos(((z - EGG_Z / 2) / EGG_Z) * Math.PI * 2);
const tray: Shape = (p) => {
  const wall = lerp(0, 1, (Math.abs(p.z) - 0.55) / 0.12);
  const end = lerp(0, 1, (Math.abs(p.x) - 0.9) / 0.12);
  const low = lerp(1, 0, (p.y + 0.27) / 0.5); // narrower at the foot
  p.x *= 1 - 0.07 * low;
  p.z *= 1 - 0.1 * low;
  p.z += Math.sign(p.z) * wall * 0.035 * Math.cos((p.x / EGG_X) * Math.PI * 2) * low;
  p.x += Math.sign(p.x) * end * 0.03 * Math.cos(((p.z - EGG_Z / 2) / EGG_Z) * Math.PI * 2) * low;
  if (p.y > 0.2) p.y -= 0.16 * (1 - wall) * (1 - end) * (0.5 + 0.5 * cups(p.x, p.z)); // a hollow for each egg
};
const lid: Shape = (p) => {
  const inside = (1 - Math.min(1, Math.abs(p.x) / 1.05) ** 6) * (1 - Math.min(1, Math.abs(p.z) / 0.68) ** 6);
  p.y += 0.17 * inside; // a shallow tray, seen from its hollow side
};
const egg = () =>
  ball(0.29, swatch(PACK.shell), {
    skin: "shell", around: 22, rows: 11,
    shape: (p) => {
      const t = p.y / 0.29;
      p.x *= 1 - 0.12 * t;
      p.z *= 1 - 0.12 * t;
      p.y *= 1.27;
    },
  });
/** A paper sack: full below, crumpled, its mouth rolled down round the potatoes. */
const sack: Shape = (p) => {
  const up = (p.y + 0.72) / 1.44;
  const full = 1 + 0.07 * Math.sin(Math.min(1, up * 1.15) * Math.PI);
  p.x *= full;
  p.z *= full * (1 + 0.05 * Math.sin(p.x * 3 + 1));
  const rim = lerp(0, 1, (up - 0.84) / 0.05) * lerp(1, 0, (up - 0.99) / 0.02);
  p.x += Math.sign(p.x) * 0.045 * rim * lerp(0, 1, (Math.abs(p.x) - 0.45) / 0.2);
  p.z += Math.sign(p.z) * 0.045 * rim * lerp(0, 1, (Math.abs(p.z) - 0.2) / 0.2);
  p.y += up * (0.03 * Math.sin(p.x * 5 + p.z * 4) + 0.02 * Math.cos(p.x * 9));
  p.z += 0.022 * Math.sign(p.z) * Math.sin(p.x * 7 + p.y * 5) * Math.cos(p.y * 8 - p.x * 3);
  if (up > 0.97) p.y -= 0.34 * (1 - Math.min(1, Math.max(Math.abs(p.x) / 0.72, Math.abs(p.z) / 0.42)) ** 8); // open
};
const spud = (r: number, x: number, y: number, z: number, turn: number) =>
  ball(0.8, swatch(PACK.tuber), { skin: "tuber", around: 20, rows: 10, shape: lumpy }).scale(r, r, r).rotateY(turn).rotateZ(turn * 0.6).translate(x, y, z);

/** The loaf's round top, shared by the paper band that goes round it. */
const risen = (p: Vector3) => {
  const top = lerp(0, 1, (p.y + 0.02) / 0.42);
  p.z *= 1 + 0.13 * top;
  p.y += 0.1 * top * Math.cos((p.x / 1.03) * 1.2) * Math.cos((p.z / 0.65) * 1.2);
};
/** The band is open at both ends: its end walls tuck in under the crust. */
const band = (p: Vector3) => {
  const end = Math.max(0, Math.abs(p.x) - 0.5) / 0.09;
  p.x = Math.sign(p.x) * Math.min(Math.abs(p.x), 0.56);
  const k = 1 - 0.1 * Math.min(1, Math.max(0, end - 0.8) * 5);
  p.y *= k;
  p.z *= k;
  risen(p);
};

/** The shape of every product in cast.ts. Built around the sizes in formations.ts. */
export const MODELS: Record<ProductId, Model> = {
  milk: {
    kind: "box", soft: 0.3,
    geometry: () =>
      joined([
        softBox([1.15, 2.3, 1.15], 0.045, { front: front("milk"), side: sideOf("milk") }, {
          skin: "card", middle: [2, 14, 6],
          shape: (p) => {
            const t = (p.y - 0.424) / 0.424; // the gable: the front and back lean in until they meet in a fin
            if (t <= 0) return;
            const side = Math.max(0, 1 - Math.abs(p.z) / 0.5); // the sides fold in behind them
            p.x *= 1 - 0.34 * side * lerp(0, 1, t) * lerp(0, 1, (Math.abs(p.x) - 0.3) / 0.2);
            p.z *= lerp(1, 0.13, t);
          },
        }),
        onto(turned([[0.001, 0], ...rounded([[0.2, 0], [0.2, 0.03]], 0.005, 1), ...rounded([[0.165, 0.03], [0.165, 0.15], [0.05, 0.16]], 0.025, 3), [0.001, 0.16]], swatch(PACK.blue), { around: 72, shape: ribbed(22, 0.007) }), new Vector3(0, 0.62, 0.35), new Vector3(0, 0.763, 0.647)),
      ]),
  },
  cheese: {
    kind: "box", soft: 0.15,
    geometry: () =>
      joined([
        softBox([1.95, 1.02, 1.8], 0.1, { front: front("cheese", [0, 0, 1, 0.5]), side: swatch(PACK.gold), top: front("cheese", [0, 0.5, 1, 1]), bottom: swatch(PACK.butter) }, {
          skin: "cheese", middle: [8, 5, 6],
          shape: (p) => {
            p.z *= lerp(0.09, 1, (p.x + 0.975) / 1.95);
            p.x += 0.1 * (1 - (p.z / 0.9) ** 2) * Math.max(0, p.x); // the rind is a curve, not a flat wall
          },
        }),
      ]),
  },
  bread: {
    kind: "box", soft: 0.7,
    geometry: () =>
      joined([
        softBox([2.05, 1.2, 1.14], 0.24, { front: swatch(PACK.crust), side: CRUMB, top: swatch(PACK.crust), bottom: swatch(PACK.crust) }, { skin: "crust", corner: 4, middle: [12, 8, 6], shape: risen }),
        softBox([1.18, 1.225, 1.165], 0.245, { front: front("bread"), side: swatch(PACK.paper), top: swatch(PACK.paper), bottom: swatch(PACK.paper) }, { skin: "card", corner: 5, middle: [8, 8, 6], shape: band }),
      ]),
  },
  eggs: {
    kind: "box", soft: 0.2,
    geometry: () =>
      joined([
        softBox([2.12, 0.54, 1.42], 0.07, { front: front("eggs", [0, 0.73, 1, 0.91]), side: swatch(PACK.pulp), top: swatch(PACK.pulp) }, { skin: "pulp", corner: 2, middle: [22, 3, 14], shape: tray }),
        ...[-1, 0, 1].flatMap((x) => [-0.5, 0.5].map((z) => moved(egg(), x * EGG_X, 0.24, z * EGG_Z))),
        // the lid stands open behind them
        softBox([2.12, 0.07, 1.42], 0.03, { front: swatch(PACK.pulp), top: swatch(PACK.pulp), bottom: front("eggs", [0, 0, 1, 0.62]) }, { skin: "pulp", corner: 2, middle: [12, 1, 8], shape: lid })
          .translate(0, 0, 0.71).rotateX(-1.32).translate(0, 0.27, -0.72),
      ]),
  },
  cream: {
    kind: "drum", soft: 0.15,
    geometry: () =>
      joined([
        turned([[0.001, -0.6], ...rounded([[0.4, -0.6], [0.64, -0.6], [0.82, 0.48], [0.82, 0.5]], 0.09)], front("cream")),
        turned([[0.8, 0.44], ...rounded([[0.9, 0.44], [0.93, 0.56], [0.86, 0.62], [0.74, 0.63], [0.7, 0.605], [0.4, 0.605]], 0.02, 3), [0.001, 0.61]], swatch(PACK.foil), { skin: "foil", around: 64 }),
        onto(softBox([0.26, 0.018, 0.24], 0.008, { front: swatch(PACK.foil) }, { skin: "foil", middle: [4, 1, 4], shape: (p) => void (p.x *= 1 - 0.35 * Math.max(0, p.z / 0.12) ** 3) }), new Vector3(0.3, 0.525, 0.945), new Vector3(0.12, 0.92, 0.36).normalize(), 0.3), // the tab to peel it by
      ]),
  },
  juice: {
    kind: "drum", soft: 0.2,
    geometry: () =>
      joined([
        turned([[0.001, -1.08], ...rounded([[0.36, -1.12], [0.62, -1.12], [0.66, -0.96], [0.66, -0.78], [0.61, -0.72], [0.66, -0.66], [0.66, 0.2], [0.58, 0.55], [0.3, 0.82], [0.27, 1.02]], 0.05, 5)], front("juice", [0, 0, 1, 0.28]), { skin: "bottle", around: 56 }),
        // the paper label goes round the outside, so its edge stands proud of the bottle
        turned(rounded([[0.655, -0.62], [0.682, -0.615], [0.682, 0.245], [0.64, 0.25]], 0.006, 2), front("juice", [0, 0.3, 1, 0.8]), { skin: "card", around: 56 }),
        turned([[0.33, 0.86], ...rounded([[0.345, 0.86], [0.345, 0.93], [0.3, 0.94]], 0.012, 2)], swatch(PACK.leaf), { around: 48 }),
        turned([...rounded([[0.31, 0.95], [0.335, 0.96], [0.335, 1.24], [0.29, 1.29], [0.1, 1.29]], 0.03, 3), [0.001, 1.29]], swatch(PACK.leaf), { around: 72, shape: ribbed(24, 0.008) }),
      ]),
  },
  potatoes: {
    kind: "box", soft: 0.5,
    geometry: () =>
      joined([
        softBox([1.55, 1.44, 0.98], 0.13, { front: front("potatoes"), side: swatch(PACK.kraft), top: swatch(PACK.kraft) }, { skin: "kraft", corner: 2, middle: [16, 18, 10], shape: sack }),
        spud(0.34, -0.36, 0.72, 0.06, 0.5), spud(0.31, 0.34, 0.74, 0.12, -0.7), spud(0.33, 0.02, 0.86, -0.1, 1.9), spud(0.27, 0.05, 0.66, 0.27, 0.2),
      ]),
  },
  "ice-cream": {
    kind: "drum", soft: 0.15,
    geometry: () =>
      joined([
        turned([[0.001, -0.7], ...rounded([[0.55, -0.7], [0.58, -0.74], [0.655, -0.74], [0.78, 0.5], [0.78, 0.52]], 0.025, 3)], front("ice-cream"), { skin: "card", around: 52 }),
        turned([[0.76, 0.44], ...rounded([[0.835, 0.44], [0.845, 0.7], [0.8, 0.735], [0.74, 0.735], [0.72, 0.7], [0.5, 0.7]], 0.022, 3), [0.001, 0.7]], swatch(PACK.pink), { around: 52 }),
      ]),
  },
  soda: {
    kind: "drum", soft: 0,
    geometry: () =>
      joined([
        turned([[0.5, -0.98], ...rounded([[0.52, -0.96], [0.64, -0.8], [0.64, 0.8], [0.54, 0.96]], 0.1), [0.53, 0.97]], front("soda"), { skin: "can", around: 64 }),
        turned([[0.54, 0.94], ...rounded([[0.57, 0.97], [0.56, 1.05], [0.49, 1.05], [0.47, 0.94], [0.42, 0.96], [0.2, 0.96]], 0.02, 3), [0.001, 0.96]], swatch(PACK.foil), { skin: "metal", around: 64 }),
        turned([[0.001, -0.94], ...rounded([[0.42, -0.95], [0.46, -1.04], [0.52, -1.04], [0.54, -0.94]], 0.02, 3)], swatch(PACK.foil), { skin: "metal", around: 64 }),
        // the tab, its rivet, and the scored opening in front of it
        moved(ring(0.13, 0.1, 0.022, swatch(PACK.foil), { skin: "metal" }), 0, 0.99, -0.14),
        moved(turned([[0.06, 0], ...rounded([[0.06, 0.035], [0.03, 0.045]], 0.01, 2), [0.001, 0.045]], swatch(PACK.foil), { skin: "metal", around: 16 }), 0, 0.95, 0),
        moved(ring(0.16, 0.13, 0.008, swatch(PACK.foil), { skin: "metal" }), 0, 0.963, 0.2),
      ]),
  },
  peas: {
    kind: "box", soft: 0.8,
    geometry: () =>
      joined([
        softBox([1.55, 2.0, 0.78], 0.22, { front: front("peas"), side: swatch(PACK.leaf) }, {
          skin: "film", corner: 4, middle: [12, 18, 2],
          shape: (p) => {
            const t = Math.abs(p.y);
            const pinch = lerp(0, 1, (t - 0.45) / 0.5) ** 1.5;
            p.z *= 1 - 0.93 * pinch;
            p.x *= 1 + 0.05 * pinch;
            p.z += 0.02 * Math.sin(p.x * 26) * pinch; // the crimped seam
            p.z += 0.03 * Math.sign(p.z) * Math.sin(p.x * 7 + p.y * 3) * Math.cos(p.y * 6 - p.x * 4) * (1 - pinch); // filled, not flat
          },
        }),
      ]),
  },
  wrap: {
    kind: "box", soft: 0.1,
    geometry: () =>
      joined([
        softBox([2.35, 0.6, 0.6], 0.035, { front: front("wrap"), side: swatch(PACK.blue), top: front("wrap"), bottom: front("wrap") }, { skin: "card", middle: [12, 2, 2] }),
        // the lid goes over the front, and the toothed cutter runs along its edge
        moved(softBox([2.36, 0.52, 0.02], 0.008, { front: front("wrap", [0, 0, 1, 0.86]) }, { skin: "card", middle: [12, 2, 1] }), 0, 0.04, 0.306),
        moved(
          softBox([2.28, 0.05, 0.012], 0.004, { front: swatch(PACK.foil) }, { skin: "metal", corner: 1, middle: [64, 1, 1], shape: (p) => { if (p.y < 0) p.y -= 0.022 * Math.abs(((p.x * 27) % 2) - Math.sign(p.x)); } }),
          0, -0.232, 0.312,
        ),
      ]),
  },
  cereal: {
    kind: "box", soft: 0.25,
    geometry: () =>
      joined([
        softBox([1.45, 2.05, 0.54], 0.025, { front: front("cereal"), side: sideOf("cereal"), top: swatch(PACK.plum), bottom: swatch(PACK.plum) }, {
          skin: "card", middle: [8, 10, 2],
          shape: (p) => void (p.z += 0.022 * Math.sign(p.z) * Math.cos((p.x / 1.45) * Math.PI) * Math.cos((p.y / 2.05) * Math.PI)), // a full box bulges
        }),
        // the closing flap lies on top, with its tongue tucked in
        moved(softBox([1.4, 0.016, 0.34], 0.006, { front: swatch(PACK.plum) }, { skin: "card", middle: [4, 1, 2] }), 0, 1.03, 0.08),
      ]),
  },
};
