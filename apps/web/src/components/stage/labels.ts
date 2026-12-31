import { PRODUCTS, type ProductId } from "./cast";
import type { Region } from "./soft-geometry";

/**
 * The label sheet: every pack design on one canvas, drawn in code. The designs follow supermarket own-label
 * packaging: one flat colour, one picture, the name, and the small print a real pack carries (weight, storage,
 * nutrition, bar code). They are original drawings; no real brand's pack is copied, and nothing printed on them is
 * a result.
 */
export const PACK = {
  ink: "#161d4f",
  white: "#ffffff",
  paper: "#fbf3e2",
  leaf: "#00694a",
  green: "#2fae66",
  tomato: "#d93325",
  gold: "#f3a81c",
  butter: "#f7cb5e",
  sky: "#8fc7ff",
  blue: "#1a5fd0",
  plum: "#7d2273",
  pink: "#f6a3b8",
  orange: "#f57a17",
  crust: "#a8672f",
  crumb: "#f6dcae",
  foil: "#dfe5ee",
  shell: "#d9a173",
  pulp: "#b9b1a3",
  kraft: "#c49763",
  tuber: "#c3935a",
} as const;

const SHEET = 2048;
const COLS = 4;
const ROWS = 4;
const [TW, TH] = [SHEET / COLS, SHEET / ROWS];

/** Pixels kept clear round every tile, so neighbouring labels never bleed into each other when shrunk. */
const GUTTER = 6;
type Part = readonly [number, number, number, number];

function region(col: number, row: number, part: Part = [0, 0, 1, 1]): Region {
  const x = (f: number) => (col * TW + GUTTER + f * (TW - 2 * GUTTER)) / SHEET;
  const y = (f: number) => 1 - (row * TH + GUTTER + f * (TH - 2 * GUTTER)) / SHEET;
  return [x(part[0]), y(part[3]), x(part[2]), y(part[1])];
}

type Ctx = CanvasRenderingContext2D;
type Look = { weight?: number; stretch?: CanvasFontStretch; align?: CanvasTextAlign };
type Word = (text: string, x: number, y: number, size: number, color: string, look?: Look) => void;
type Art = {
  size: readonly [number, number];
  draw: (c: Ctx, w: number, h: number, word: Word) => void;
  /** heights on the same tile: mid grey is flat, lighter stands out, darker is a hollow */ relief?: (c: Ctx, w: number, h: number) => void;
};
const LEFT: Look = { align: "left" };
/** small print */ const FINE: Look = { align: "left", weight: 500, stretch: "normal" };
const FINE_RIGHT: Look = { align: "right", weight: 500, stretch: "normal" };

/** A round bump, or a round hollow, fading into the flat. */
const bump = (c: Ctx, x: number, y: number, r: number, up: number, edge = 0.55) => {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  const v = Math.round(128 + 127 * up);
  g.addColorStop(0, `rgb(${v},${v},${v})`);
  g.addColorStop(edge, `rgba(${v},${v},${v},0.85)`);
  g.addColorStop(1, `rgba(${v},${v},${v},0)`);
  c.fillStyle = g;
  c.fillRect(x - r, y - r, 2 * r, 2 * r);
};
const crease = (c: Ctx, x0: number, y0: number, x1: number, y1: number, width: number, up: number) => {
  for (const [w, a] of [[width, 0.35], [width * 0.45, 0.7]] as const) {
    const v = Math.round(128 + 127 * up);
    c.strokeStyle = `rgba(${v},${v},${v},${a})`;
    c.lineWidth = w;
    c.beginPath();
    c.moveTo(x0, y0);
    c.lineTo(x1, y1);
    c.stroke();
  }
};

const fill = (c: Ctx, color: string, x: number, y: number, w: number, h: number) => {
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
};
const fade = (c: Ctx, from: string, to: string, x: number, y: number, w: number, h: number) => {
  const g = c.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, from);
  g.addColorStop(1, to);
  c.fillStyle = g;
  c.fillRect(x, y, w, h);
};
const oval = (c: Ctx, color: string, x: number, y: number, rx: number, ry = rx, turn = 0) => {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2);
  c.fill();
};
/** Something round, lit from the upper left. */
const bead = (c: Ctx, x: number, y: number, rx: number, ry: number, [light, body, dark]: readonly [string, string, string], turn = 0) => {
  const r = Math.max(rx, ry);
  const g = c.createRadialGradient(x - rx * 0.32, y - ry * 0.38, r * 0.08, x, y, r);
  g.addColorStop(0, light);
  g.addColorStop(0.5, body);
  g.addColorStop(1, dark);
  c.fillStyle = g;
  c.beginPath();
  c.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2);
  c.fill();
};
const curve = (c: Ctx, color: string, y: number, rise: number, w: number, h: number, waves: number, shift = 0) => {
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(0, h);
  for (let x = 0; x <= w; x += w / 48) c.lineTo(x, y + Math.sin((x / w) * Math.PI * 2 * waves + shift) * rise);
  c.lineTo(w, h);
  c.fill();
};
/** Numbers that look random and are the same on every visit. */
const dice = (i: number) => {
  const v = Math.sin(i * 127.1 + 11.7) * 43758.5453;
  return v - Math.floor(v);
};
const barcode = (c: Ctx, x: number, y: number, w: number, h: number, seed: number, word: Word) => {
  fill(c, PACK.white, x - w * 0.07, y - h * 0.08, w * 1.14, h * 1.24);
  for (let at = 0, i = 0; at < w; i++) {
    const bar = (1 + Math.floor(dice(seed + i) * 3)) * (w / 95);
    if (i % 2 === 0) fill(c, "#101010", x + at, y, Math.min(bar, w - at), h * 0.86);
    at += bar;
  }
  word("0 071204 85" + (1000 + seed), x + w / 2, y + h * 1.08, h * 0.2, "#101010", { weight: 500, stretch: "normal" });
};
const facts = (c: Ctx, x: number, y: number, w: number, rows: readonly (readonly [string, string])[], size: number, ink: string, word: Word) => {
  rows.forEach(([name, value], i) => {
    const base = y + i * size * 1.5;
    word(name, x, base, size, ink, i ? FINE : { ...FINE, weight: 750 });
    word(value, x + w, base, size, ink, i ? FINE_RIGHT : { ...FINE_RIGHT, weight: 750 });
    fill(c, ink, x, base + size * 0.34, w, size * (i ? 0.05 : 0.12));
  });
};
/** The own-brand mark: the shop's awning and its name. */
const brand = (c: Ctx, x: number, y: number, size: number, color: string, word: Word) => {
  const w = size * 0.92;
  fill(c, color, x, y - size * 0.72, w, size * 0.3);
  for (let i = 0; i < 3; i++) oval(c, color, x + (i + 0.5) * (w / 3), y - size * 0.42, w / 6);
  fill(c, color, x + w * 0.1, y - size * 0.24, w * 0.8, size * 0.26);
  word("bazaro", x + w * 1.24, y, size, color, { align: "left", weight: 750 });
};

/** Peas packed at random, the same ones in the picture and in the relief. */
const PEAS = Array.from({ length: 150 }, (_, i) => {
  const [col, row] = [i % 12, Math.floor(i / 12)];
  return [(col + (row % 2) / 2 + (dice(i) - 0.5) * 0.4) * 13.6 - 3, 101 + row * 9.4 + (dice(i + 50) - 0.5) * 4, 7.4 + dice(i + 90) * 1.7] as const;
});
const HOLES = [[34, 30, 12, 10], [78, 66, 17, 14], [122, 28, 9, 8], [146, 64, 13, 11], [172, 26, 6, 5], [20, 74, 6, 6], [104, 84, 5, 4]] as const;

/** One design per product, in the units of its real face, so nothing is stretched. */
const FRONTS = {
  milk: {
    size: [115, 210],
    draw(c, w, h, word) {
      fill(c, "#fdfefe", 0, 0, w, h);
      fill(c, PACK.blue, 0, 0, w, 28); // the folded fin
      fill(c, "#d5e7fb", 0, 28, w, 38); // the roof, down to the fold
      brand(c, 11, 82, 11, PACK.blue, word);
      word("Milk", 10, 113, 35, PACK.blue, LEFT);
      word("Semi-skimmed", 11, 125.5, 9.6, PACK.ink, { ...LEFT, weight: 650, stretch: "normal" });
      word("Pasteurised. Keep below 5 °C.", 11, 133.5, 5.4, PACK.ink, FINE);
      curve(c, "#8fc0f5", 148, 5, w, h, 1, 0.4);
      curve(c, PACK.blue, 158, 5, w, h, 1, 1.5);
      // a drop, and the rings it makes
      for (const [r, a] of [[30, 0.16], [20, 0.26], [10, 0.9]] as const) oval(c, `rgba(255,255,255,${a})`, w * 0.66, 184, r, r * 0.27);
      c.fillStyle = "#ffffff";
      c.beginPath();
      c.moveTo(w * 0.66, 150);
      c.bezierCurveTo(w * 0.7, 160, w * 0.73, 163, w * 0.73, 168);
      c.arc(w * 0.66, 168, w * 0.07, 0, Math.PI);
      c.bezierCurveTo(w * 0.59, 163, w * 0.62, 160, w * 0.66, 150);
      c.fill();
      word("1 L e", 10, 201, 12, PACK.white, LEFT);
      word("1.7 % fat", 10, 189, 6.4, PACK.white, { ...FINE, weight: 650 });
    },
    relief(c, w) {
      crease(c, 0, 28, w, 28, 5, -0.8);
      crease(c, 0, 66, w, 66, 5, -0.8);
      crease(c, 0, 4, w, 4, 3, 0.5);
    },
  },
  cheese: {
    size: [190, 200], // the cut face, and under it the top with its sticker
    draw(c, w, h, word) {
      fade(c, "#fad67a", "#f2bd4e", 0, 0, w, 100);
      for (const [x, y, rx, ry] of HOLES) {
        const g = c.createRadialGradient(x + rx * 0.2, y + ry * 0.35, 0, x, y, Math.max(rx, ry));
        g.addColorStop(0, "#f0bb4c");
        g.addColorStop(0.75, "#d99c2c");
        g.addColorStop(1, "#c5851c");
        c.fillStyle = g;
        c.beginPath();
        c.ellipse(x, y, rx, ry, 0.2, 0, Math.PI * 2);
        c.fill();
      }
      fill(c, "#f6cb62", 0, 100, w, h);
      const [x, y] = [132, 150];
      oval(c, PACK.white, x, y, 41, 45);
      c.strokeStyle = PACK.leaf;
      c.lineWidth = 3;
      c.beginPath();
      c.ellipse(x, y, 37, 41, 0, 0, Math.PI * 2);
      c.stroke();
      word("bazaro", x, y - 17, 10, PACK.leaf, { weight: 750 });
      word("Cheese", x, y + 5, 18, PACK.ink);
      word("mild and nutty", x, y + 15, 7.4, PACK.ink, { weight: 550, stretch: "normal" });
      word("300 g e", x, y + 28, 8.4, PACK.leaf, { weight: 750 });
    },
    relief(c) {
      for (const [x, y, rx, ry] of HOLES) bump(c, x, y, ((rx + ry) / 2) * 1.12, -1, 0.72);
      for (let i = 0; i < 16; i++) bump(c, (i * 73.3) % 190, (i * 41.7) % 96, 1.2 + (i % 3) * 0.7, -0.6, 0.4);
    },
  },
  bread: {
    size: [118, 118], // the paper band
    draw(c, w, h, word) {
      fill(c, PACK.paper, 0, 0, w, h);
      fill(c, PACK.tomato, 0, 0, w, 7);
      brand(c, w / 2 - 25, 29, 11, PACK.tomato, word);
      word("Bread", w / 2, 60, 29, PACK.ink);
      word("White farmhouse loaf", w / 2, 71.5, 8, PACK.ink, { weight: 600, stretch: "normal" });
      // two ears of wheat
      for (const side of [-1, 1]) {
        c.save();
        c.translate(w / 2 + side * 38, 91);
        c.rotate(side * 0.5);
        fill(c, "#b07a2c", -0.7, -16, 1.4, 26);
        for (let i = 0; i < 5; i++) for (const s of [-1, 1]) oval(c, "#d79a3f", s * 2.7, -15 + i * 4.2, 1.9, 3.9, s * 0.5);
        c.restore();
      }
      word("800 g e", w / 2, 90, 11.5, PACK.tomato, { weight: 750 });
      fill(c, PACK.tomato, 0, h - 15, w, 15);
      word("Best within three days of opening", w / 2, h - 5.4, 5.6, PACK.paper, { weight: 550, stretch: "normal" });
    },
  },
  eggs: {
    size: [220, 130], // the printed inside of the lid, and the band on the tray
    draw(c, w, h, word) {
      fill(c, PACK.pulp, 0, 0, w, h);
      c.save();
      c.beginPath();
      c.roundRect(26, 14, 168, 52, 7);
      c.fillStyle = "#f8e9b0";
      c.fill();
      brand(c, 38, 33, 10.5, PACK.tomato, word);
      word("6 large eggs", 38, 53, 19, PACK.ink, LEFT);
      word("free range", 184, 32, 8.6, PACK.leaf, { align: "right", weight: 700 });
      c.restore();
      fill(c, "#f8e9b0", 0, 96, w, 21);
      word("6 large eggs", 16, 111, 12, PACK.ink, LEFT);
      word("Store in a cool place", 204, 110, 6.6, PACK.ink, FINE_RIGHT);
    },
  },
  cream: {
    size: [200, 110],
    draw(c, w, h, word) {
      fade(c, "#f9b9c8", "#f497b0", 0, 0, w, h);
      curve(c, "#fffaf6", 82, 5, w, h, 2, 0.6);
      brand(c, w / 2 - 27, 24, 12, PACK.tomato, word);
      word("Cream", w / 2, 55, 31, PACK.ink);
      word("Fresh, 30 % fat", w / 2, 67, 8.6, PACK.ink, { weight: 600, stretch: "normal" });
      word("200 ml e", w / 2, 100, 9.4, PACK.tomato, { weight: 750 });
      for (const [x, y, r] of [[28, 96, 6.5], [44, 101, 4.6], [172, 96, 6.5], [157, 101, 4.6]] as const) bead(c, x, y, r, r, ["#ff9d8e", "#dd3a30", "#9e1c18"]);
    },
  },
  juice: {
    size: [170, 190], // the juice itself, then the paper label
    draw(c, w, h, word) {
      fade(c, "#ff9a33", "#ee6d12", 0, 0, w, h * 0.29);
      const top = h * 0.3;
      fill(c, PACK.paper, 0, h * 0.29, w, h * 0.53);
      // half a slice of orange, cut by the label's edge
      const [x, y, r] = [w * 0.66, top + 95, 40];
      oval(c, "#f0801c", x, y, r);
      oval(c, "#ffe3b8", x, y, r * 0.9);
      for (let i = 0; i < 10; i++) {
        c.fillStyle = i % 2 ? "#ff9a33" : "#fb8c22";
        c.beginPath();
        c.moveTo(x + Math.cos((i + 0.5) * 0.628) * 3, y + Math.sin((i + 0.5) * 0.628) * 3);
        c.arc(x, y, r * 0.83, (i + 0.08) * 0.628, (i + 0.92) * 0.628);
        c.fill();
      }
      fill(c, PACK.leaf, 0, h * 0.8, w, h);
      brand(c, 48, top + 17, 9.6, PACK.leaf, word);
      word("Orange juice", w / 2, top + 37, 18.5, PACK.ink);
      word("Not from concentrate", w / 2, top + 46, 6.8, PACK.ink, { weight: 550, stretch: "normal" });
      word("1 L e", 48, top + 74, 11, PACK.ink, LEFT);
      word("Shake well.", 48, top + 83, 5.6, PACK.ink, FINE);
    },
  },
  potatoes: {
    size: [162, 150],
    draw(c, w, h, word) {
      fill(c, PACK.kraft, 0, 0, w, h);
      fill(c, PACK.leaf, 0, 34, w, 5);
      brand(c, 17, 58, 12, PACK.leaf, word);
      word("Potatoes", 16, 84, 25, PACK.ink, LEFT);
      word("Washed, for every dish", 17, 95, 8, PACK.ink, { ...FINE, weight: 600 });
      word("2.5 kg e", 17, 138, 12, PACK.ink, LEFT);
      word("Keep dark, cool and dry.", w - 14, 137, 5.6, PACK.ink, FINE_RIGHT);
      for (const [x, y, rx, ry, turn] of [[112, 116, 21, 13, -0.2], [79, 119, 15, 11, 0.4]] as const) {
        oval(c, "#a3753f", x, y, rx, ry, turn);
        for (let i = 0; i < 6; i++) oval(c, "#7f5829", x + (dice(i + x) - 0.5) * rx * 1.3, y + (dice(i + y) - 0.5) * ry * 1.2, 1.2, 0.8);
      }
    },
  },
  "ice-cream": {
    size: [240, 128],
    draw(c, w, h, word) {
      fade(c, "#fff3ec", "#fbdfe2", 0, 0, w, h);
      // strawberry sauce runs down from the rim
      c.fillStyle = "#e0506d";
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(0, 14);
      for (let i = 0; i < 12; i++) c.bezierCurveTo((i + 0.2) * 20, 14 + dice(i) * 24, (i + 0.8) * 20, 14 + dice(i) * 24, (i + 1) * 20, 12 + dice(i + 30) * 6);
      c.lineTo(w, 0);
      c.fill();
      brand(c, w / 2 - 32, 52, 13, PACK.plum, word);
      word("Ice cream", w / 2, 78, 27, PACK.ink);
      word("Strawberry and vanilla", w / 2, 90, 9, PACK.ink, { weight: 600, stretch: "normal" });
      word("900 ml e", w / 2, 118, 10.5, PACK.plum, { weight: 750 });
      for (const [x, y, r, k] of [[52, 112, 16, 0], [32, 118, 14, 1], [190, 112, 16, 1], [211, 118, 14, 0]] as const) bead(c, x, y, r, r * 0.94, k ? ["#fffdf4", "#f7e6c2", "#d9bd8a"] : ["#ffd3db", "#f093a5", "#c55f78"]);
    },
  },
  soda: {
    size: [180, 190],
    draw(c, w, h, word) {
      fade(c, "#df3427", "#bd1f17", 0, 0, w, h);
      for (const [y, color, width] of [[128, PACK.white, 17], [141, PACK.gold, 7], [151, PACK.white, 4]] as const) {
        c.strokeStyle = color;
        c.lineWidth = width;
        c.beginPath();
        for (let x = 0; x <= w; x += 3) c.lineTo(x, y + Math.sin((x / w) * Math.PI * 2 - 0.9) * 15);
        c.stroke();
      }
      brand(c, w / 2 - 25, 45, 11.5, PACK.white, word);
      word("Soda", w / 2, 88, 45, PACK.white);
      word("Cola, no sugar", w / 2, 101, 9.4, PACK.white, { weight: 600, stretch: "normal" });
      word("330 ml e", w / 2, 178, 9.4, PACK.white, { weight: 700 });
    },
  },
  peas: {
    size: [150, 190],
    draw(c, w, h, word) {
      fade(c, "#0b7a4b", "#065a38", 0, 0, w, h);
      fill(c, "#07492d", 0, 96, w, h);
      PEAS.forEach(([x, y, r], i) => bead(c, x, y, r, r * 0.96, i % 5 ? ["#d3f5a6", "#66b93a", "#2c7a24"] : ["#e2fbc0", "#8ccd4f", "#3f8b2b"]));
      fade(c, "rgba(6,90,56,1)", "rgba(6,90,56,0)", 0, 94, w, 12);
      fade(c, "rgba(6,90,56,0)", "rgba(6,90,56,1)", 0, 174, w, 16);
      c.fillStyle = PACK.white;
      c.beginPath();
      c.roundRect(14, 30, w - 28, 58, 8);
      c.fill();
      brand(c, 24, 47, 10.5, PACK.leaf, word);
      word("Garden peas", 23, 66, 17.5, PACK.ink, LEFT);
      word("Frozen. Keep at −18 °C.", 24, 77, 6.6, PACK.ink, FINE);
      word("1 kg e", w - 23, 46, 9.4, PACK.leaf, { align: "right", weight: 750 });
    },
    relief(c) {
      PEAS.forEach(([x, y, r]) => bump(c, x, y, r * 1.15, 0.9, 0.3));
    },
  },
  wrap: {
    size: [230, 58],
    draw(c, w, h, word) {
      fill(c, "#f5f9ff", 0, 0, w, h);
      fill(c, PACK.blue, 0, 0, 52, h);
      c.save();
      c.beginPath();
      c.rect(52, 0, 16, h);
      c.clip();
      for (let i = -2; i < 10; i++) {
        c.fillStyle = i % 2 ? "#8fc0f5" : PACK.blue;
        c.beginPath();
        c.moveTo(52, i * 9);
        c.lineTo(68, i * 9 - 16);
        c.lineTo(68, i * 9 - 7);
        c.lineTo(52, i * 9 + 9);
        c.fill();
      }
      c.restore();
      brand(c, 8, 27, 8, PACK.white, word);
      word("food care", 8.4, 37, 5.8, PACK.white, FINE);
      word("Cling film", 78, 35, 22, PACK.ink, LEFT);
      word("Keeps food fresh. Easy to tear.", 79, 46, 6, PACK.ink, FINE);
      word("50 m", w - 10, 30, 12.5, PACK.blue, { align: "right" });
      word("× 30 cm", w - 10, 41, 7.4, PACK.blue, FINE_RIGHT);
    },
  },
  cereal: {
    size: [140, 200],
    draw(c, w, h, word) {
      fill(c, PACK.plum, 0, 0, w, h);
      for (let i = 0; i < 18; i++) {
        c.fillStyle = "rgba(255,255,255,0.05)";
        c.beginPath();
        c.moveTo(w / 2, 158);
        c.arc(w / 2, 158, 190, i * 0.349, i * 0.349 + 0.17);
        c.fill();
      }
      brand(c, 13, 27, 12.5, PACK.gold, word);
      word("Cereal", 12, 60, 31, PACK.white, LEFT);
      word("Toasted flakes with honey", 13, 72, 8.4, "#ffe2a6", { ...FINE, weight: 600 });
      // the bowl
      oval(c, "rgba(30,5,30,0.35)", w / 2, 190, 52, 7);
      c.fillStyle = "#f4f6fb";
      c.beginPath();
      c.moveTo(16, 130);
      c.bezierCurveTo(20, 174, 44, 190, 70, 190);
      c.bezierCurveTo(96, 190, 120, 174, 124, 130);
      c.fill();
      oval(c, "#ffffff", w / 2, 130, 54, 15);
      oval(c, "#f3ead9", w / 2, 131, 49, 12);
      for (let i = 0; i < 64; i++) {
        const a = dice(i) * Math.PI * 2;
        const d = Math.sqrt(dice(i + 200));
        const [x, y] = [w / 2 + Math.cos(a) * d * 42, 127 + Math.sin(a) * d * 9 - (1 - d) * 13];
        bead(c, x, y, 5.6 + dice(i + 70) * 2.4, 3.2 + dice(i + 40) * 1.6, i % 3 ? ["#ffd98a", "#e2982f", "#9c5a14"] : ["#ffe6ab", "#edb04c", "#b0701f"], dice(i + 9) * 3);
      }
      word("500 g e", w - 12, 27, 10.5, PACK.white, { align: "right", weight: 700 });
    },
    relief(c, w, h) {
      crease(c, 0, h * 0.035, w, h * 0.035, 3, -0.6);
    },
  },
} satisfies Record<ProductId, Art>;

/** The narrow sides of the boxes: what a real pack prints there. Four to a tile. */
const SIDES = {
  milk: {
    size: [115, 210],
    draw(c, w, h, word) {
      fill(c, "#fdfefe", 0, 0, w, h);
      fill(c, PACK.blue, 0, 0, w, 28);
      fill(c, "#d5e7fb", 0, 28, w, 38);
      word("Nutrition per 100 ml", 11, 82, 7.4, PACK.ink, { ...LEFT, weight: 700, stretch: "normal" });
      facts(c, 11, 93, 92, [["Energy", "195 kJ"], ["Fat", "1.7 g"], ["Carbohydrate", "4.8 g"], ["Protein", "3.5 g"], ["Salt", "0.1 g"]], 6.2, PACK.ink, word);
      curve(c, "#8fc0f5", 152, 5, w, h, 1, 0.4 + Math.PI * 2);
      curve(c, PACK.blue, 162, 5, w, h, 1, 1.5);
      barcode(c, 34, 174, 48, 22, 311, word);
    },
  },
  cereal: {
    size: [54, 200],
    draw(c, w, h, word) {
      fill(c, PACK.plum, 0, 0, w, h);
      word("Cereal", w / 2, 24, 13, PACK.white);
      fill(c, PACK.paper, 5, 36, w - 10, 92);
      word("Per 100 g", 8, 47, 6, PACK.ink, { ...LEFT, weight: 700, stretch: "normal" });
      facts(c, 8, 57, w - 16, [["Energy", "1,590 kJ"], ["Fat", "2.4 g"], ["Sugars", "9 g"], ["Fibre", "7.5 g"], ["Protein", "8 g"], ["Salt", "0.9 g"]], 4.7, PACK.ink, word);
      word("Oats, wheat, honey.", 8, 108, 4, PACK.ink, FINE);
      word("Contains gluten.", 8, 114, 4, PACK.ink, FINE);
      barcode(c, 10, 158, 34, 20, 742, word);
    },
  },
} satisfies Record<string, Art>;
export type SideId = keyof typeof SIDES;

const place = (id: ProductId) => {
  const i = PRODUCTS.findIndex((p) => p.id === id);
  return [i % COLS, Math.floor(i / COLS)] as const;
};
export const front = (id: ProductId, part?: Part) => region(...place(id), part);
const quarter = (id: SideId): Part => (id === "milk" ? [0, 0, 0.5, 1] : [0.5, 0, 1, 1]);
export const sideOf = (id: SideId) => {
  const [x0, y0, x1, y1] = quarter(id);
  return region(1, 3, [x0 + 0.01, y0, x1 - 0.01, y1]);
};

// the last row holds plain colours, the narrow sides, the cut loaf and the shelf's price tags
const SWATCHES = [PACK.ink, PACK.white, PACK.leaf, PACK.gold, PACK.foil, PACK.crust, PACK.shell, PACK.blue, PACK.tomato, PACK.butter, PACK.plum, PACK.pink, PACK.pulp, PACK.kraft, PACK.paper, PACK.tuber] as const;
export function swatch(color: string): Region {
  const i = SWATCHES.indexOf(color as (typeof SWATCHES)[number]);
  if (i < 0) throw new Error(`no swatch for ${color}`);
  const [c, r] = [i % 4, Math.floor(i / 4)];
  return region(0, 3, [(c + 0.3) / 4, (r + 0.3) / 4, (c + 0.7) / 4, (r + 0.7) / 4]);
}
/** The two cut faces of the loaf. */
export const CRUMB = region(2, 3);
/** The tag on the shelf's edge under each product: its name and a bar code, never a price. */
export const tag = (i: number): Region => region(3, 3, [(i % 3) / 3 + 0.006, Math.floor(i / 3) / 4 + 0.006, ((i % 3) + 1) / 3 - 0.006, (Math.floor(i / 3) + 1) / 4 - 0.006]);
const TAGS = ["Milk, 1 L", "Cheese, 300 g", "Bread, 800 g", "Eggs, 6", "Cream, 200 ml", "Juice, 1 L", "Potatoes, 2.5 kg", "Ice cream, 900 ml", "Soda, 330 ml", "Peas, 1 kg", "Cling film, 50 m", "Cereal, 500 g"];

// drawn twice: once over the whole tile, so the gutter holds the label's own colours, then in its place
const tileOn = (c: Ctx) => (col: number, row: number, [w, h]: readonly [number, number], draw: () => void, [x0, y0, x1, y1]: Part = [0, 0, 1, 1]) => {
  for (const inset of [0, GUTTER]) {
    const [left, top] = [col * TW + inset + x0 * (TW - 2 * inset), row * TH + inset + y0 * (TH - 2 * inset)];
    const [wide, high] = [(x1 - x0) * (TW - 2 * inset), (y1 - y0) * (TH - 2 * inset)];
    c.save();
    c.beginPath();
    c.rect(left, top, wide, high);
    c.clip();
    c.translate(left, top);
    c.scale(wide / w, high / h);
    draw();
    c.restore();
  }
};
const PORES = Array.from({ length: 90 }, (_, i) => [12 + dice(i) * 76, 12 + dice(i + 300) * 76, 0.8 + dice(i + 600) ** 3 * 3.4] as const);

/** The heights that go with the label sheet, tile for tile: folds, holes, peas under film. */
export function paintRelief(size: number = SHEET / 2): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const c = canvas.getContext("2d")!;
  c.scale(size / SHEET, size / SHEET);
  fill(c, "rgb(128,128,128)", 0, 0, SHEET, SHEET);
  const tile = tileOn(c);
  for (const { id } of PRODUCTS) {
    const art: Art = FRONTS[id];
    if (art.relief) tile(...place(id), art.size, () => art.relief!(c, ...art.size));
  }
  tile(2, 3, [100, 100], () => PORES.forEach(([x, y, r]) => bump(c, x, y, r * 1.5, -0.5, 0.4)));
  return canvas;
}

/** Draws the sheet. `family` is the page's own font, so packs and headlines share one voice. */
export function paintLabels(family: string, size: number = SHEET): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const c = canvas.getContext("2d")!;
  c.scale(size / SHEET, size / SHEET);
  fill(c, PACK.white, 0, 0, SHEET, SHEET);
  const word: Word = (text, x, y, px, color, { weight = 800, stretch = "expanded", align = "center" } = {}) => {
    if ("fontStretch" in c) c.fontStretch = stretch;
    c.textAlign = align;
    c.font = `${weight} ${px}px ${family}, sans-serif`;
    c.fillStyle = color;
    c.fillText(text, x, y);
  };
  const tile = tileOn(c);
  for (const { id } of PRODUCTS) {
    const art: Art = FRONTS[id];
    tile(...place(id), art.size, () => art.draw(c, ...art.size, word));
  }
  tile(0, 3, [4, 4], () => SWATCHES.forEach((color, i) => fill(c, color, i % 4, Math.floor(i / 4), 1.02, 1.02)));
  for (const id of ["milk", "cereal"] as const) {
    const art: Art = SIDES[id];
    tile(1, 3, art.size, () => art.draw(c, ...art.size, word), quarter(id));
  }
  tile(2, 3, [100, 100], () => {
    fill(c, PACK.crust, 0, 0, 100, 100);
    c.fillStyle = PACK.crumb;
    c.beginPath();
    c.roundRect(7, 7, 86, 86, 26);
    c.fill();
    PORES.forEach(([x, y, r]) => oval(c, r > 1.6 ? "#e2bd86" : "#edcc98", x, y, r, r * 0.8, x));
  });
  TAGS.forEach((name, i) =>
    tile(3, 3, [100, 60], () => {
      fill(c, "#fffdf6", 0, 0, 100, 60);
      fill(c, PACK.gold, 0, 0, 100, 9);
      word(name, 6, 30, name.length > 14 ? 11 : 13, PACK.ink, { align: "left", weight: 700, stretch: "condensed" });
      word("own brand", 6, 42, 8, PACK.ink, FINE);
      barcode(c, 62, 34, 31, 15, 100 + i * 7, word);
    }, [(i % 3) / 3, Math.floor(i / 3) / 4, ((i % 3) + 1) / 3, (Math.floor(i / 3) + 1) / 4]),
  );
  return canvas;
}
